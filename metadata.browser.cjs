const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const remote=base.includes('netlify.app')
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:960},reducedMotion:'reduce'})
    await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort())
    const review=await page.goto(base+'share-preview.html')
    assert.equal(review.status(),200)
    const paths=await page.locator('main a').evaluateAll(links=>links.map(a=>a.pathname))
    assert.ok(paths.length>=16)
    assert.ok(await page.locator('main img').evaluateAll(imgs=>imgs.every(img=>img.naturalWidth===1200&&img.naturalHeight===630)))
    await page.screenshot({path:'/tmp/social-review.png',fullPage:true})
    const cards=new Set()
    for(const route of paths){
      const response=await page.goto(base+route.slice(1))
      assert.equal(response.status(),200)
      if(remote){
        assert.match(response.headers()['content-security-policy'],/script-src 'self'/)
        assert.match(response.headers()['x-robots-tag'],/noindex/)
      }
      const url='https://vairagakbari.in'+route
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),url)
      assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/)
      assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'),await page.title())
      const data=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
      assert.equal(data.url,url)
      assert.equal(data.image,await page.locator('meta[name="twitter:image"]').getAttribute('content'))
      cards.add(data.image)
      assert.equal(await page.locator('[id*="netlify-badge"],a[href*="netlify.com"]').count(),0)
      if(route==='/home/') await page.waitForSelector('body.live',{timeout:10000})
      if(route==='/work/')assert.ok(await page.locator('article').count()>0)
    }
    assert.equal(cards.size,paths.length)
    console.log(cards.size,'pages and cards verified with third-party requests blocked')
    if(remote){
      for(const line of require('fs').readFileSync('portfolio/_redirects','utf8').trim().split('\n')){
        const [src,dest,status]=line.split(/\s+/)
        if(src==='/*')continue
        const response=await page.request.get(base+src.slice(1),{maxRedirects:0})
        assert.equal(response.status(),parseInt(status),src)
        assert.equal(new URL(response.headers().location,base).href,new URL(dest,base).href,src)
      }
      const response=await page.goto(base+'missing/metadata-check/')
      assert.equal(response.status(),404)
      assert.ok(await page.locator('.scene').isVisible())
      console.log('Redirects and HTTP 404 passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
