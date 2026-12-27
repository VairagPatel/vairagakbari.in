const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    for(const width of [1440,390,320]){
      const page=await browser.newPage({viewport:{width,height:900},hasTouch:true,isMobile:width<600,reducedMotion:width===320?'reduce':'no-preference'})
      page.setDefaultTimeout(7000)
      const full=[]
      page.on('request',r=>{if(/\/(profile.webp|convocation.jpg)$/.test(r.url()))full.push(r.url())})
      await page.goto(base+'life/')
      const current=()=>page.locator('.active').getAttribute('id')
      assert.equal(await current(),'degree')
      assert.equal(full.length,0)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.waitForTimeout(600)
      if(process.env.CAPTURE) await page.screenshot({path:'/tmp/life'+width+'.png',fullPage:true})
      await page.locator('.active .photo').press('Enter')
      await page.waitForSelector('dialog[open] img')
      await page.locator('dialog img').evaluate(img=>img.decode())
      assert.equal(full.length,1)
      await page.keyboard.press('Escape')
      await page.waitForSelector('.photo:focus')
      await page.keyboard.press('ArrowRight')
      assert.equal(await current(),'garba')
      await page.click('#next')
      assert.equal(await current(),'club')
      await page.locator('.active .photo').press('Enter')
      await page.waitForSelector('dialog[open] img')
      await page.locator('dialog img').evaluate(img=>img.decode())
      assert.equal(full.length,2)
      await page.click('#close')
      await page.waitForSelector('.photo:focus')
      await page.click('#prev')
      assert.equal(await current(),'garba')
      const cdp=await page.context().newCDPSession(page)
      const box=await page.locator('#deck').boundingBox()
      for(const [type,x] of [['touchStart',.75],['touchMove',.25],['touchEnd',0]]){
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x:width*x,y:box.y+90}]:[]})
      }
      await page.waitForSelector('#club.active')
      if(width===320) assert.equal(await page.locator('.active .photo').evaluate(el=>getComputedStyle(el).animationName),'none')
      console.log(width,'passed')
      await page.close()
    }
    for(const mode of ['single','multiple','missing','static']){
      const page=await browser.newPage({javaScriptEnabled:mode!=='static'})
      page.setDefaultTimeout(5000)
      if(mode==='missing')await page.route(url=>{
        const image=url.searchParams.get('url')||url.pathname
        return /\/convocation-\d+\.(jpg|webp)$/.test(image)
      },r=>r.abort())
      if(['single','multiple'].includes(mode)) await page.route('**/life/',async route=>{
        const response=await route.fetch()
        const html=await response.text()
        const photo=html.match(/<figure id="degree">[\s\S]*?<\/figure>/)[0]
        await route.fulfill({response,body:html.replace(/<figure id="degree">[\s\S]*?<\/figure>\s*<\/div>/,photo+(mode==='multiple'?photo.replace('id="degree"','id="copy"'):'')+'</div>')})
      })
      await page.goto(base+'life/')
      if(mode==='single')assert.ok(await page.locator('.controls').isHidden())
      if(mode==='multiple'){
        await page.click('#next')
        assert.equal(await page.locator('.active').getAttribute('id'),'copy')
      }
      if(mode==='missing'){
        await page.waitForSelector('.missing')
        await page.click('#next')
        assert.ok(await page.locator('#garba.active').isVisible())
      }
      if(mode==='static')assert.equal(await page.locator('figcaption:visible').count(),3)
      console.log(mode,'passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
