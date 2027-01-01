const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    for(const width of [1440,390,320]){
      const page=await browser.newPage({viewport:{width,height:950},javaScriptEnabled:false,isMobile:width<600})
      page.setDefaultTimeout(7000)
      await page.goto(base+'home/')
      for(const id of ['about','experience']){
        const link=page.locator('#'+id+' a[href="/resume/"]')
        assert.ok(await link.isVisible())
      }
      await page.locator('#about a[href="/resume/"]').click()
      assert.equal(page.url(),base+'resume/')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      assert.equal(await page.locator('main a').count(),9)
      if(process.env.CAPTURE) await page.screenshot({path:'/tmp/resume'+width+'.png',fullPage:true})
      const [download]=await Promise.all([page.waitForEvent('download'),page.click('.download')])
      const filename='Vairag-Akbari-Resume.pdf'
      assert.equal(download.suggestedFilename(),filename)
      assert.ok(fs.readFileSync(await download.path()).equals(fs.readFileSync('portfolio/resume/'+filename)))
      await page.emulateMedia({media:'print'})
      assert.ok(await page.locator('header').isHidden())
      if(process.env.PDF_CHECK){
        const lines=fs.readFileSync(process.env.PDF_CHECK,'utf8').trim().split('\n')
        assert.equal(lines.shift(),'1')
        assert.deepEqual(JSON.parse(lines.pop()),await page.locator('main a').evaluateAll(links=>links.map(a=>a.href)))
        const normalize=s=>s.replace(/\s/g,'').toLowerCase()
        assert.equal(normalize(lines.join('')),normalize(await page.innerText('main')))
      }
      await page.goto(base+'experience/')
      assert.ok(await page.locator('main a[href="/resume/"]').isVisible())
      console.log(width,'passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
