const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    for(const width of [1440,390,320]){
      const page=await browser.newPage({viewport:{width,height:950},isMobile:width<600,javaScriptEnabled:false})
      page.setDefaultTimeout(7000)
      const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
        [...document.querySelectorAll('pre')].every(el=>el.scrollWidth<=el.clientWidth)))
      await page.goto(base+'writing/')
      await fits()
      if(process.env.CAPTURE) await page.screenshot({path:'/tmp/writing'+width+'.png'})
      for(const topic of ['Engineering','Product']){
        await page.locator('main>nav').getByText(topic).click()
        assert.equal(await page.locator('.card').count(),1)
        await page.click('.card')
        await page.waitForLoadState("load")
        await fits()
        if(topic==='Engineering'){
          assert.equal(await page.locator('pre').count(),2)
          if(process.env.CAPTURE) await page.screenshot({path:'/tmp/article'+width+'.png'})
        }
        for(const link of await page.locator('article nav a').all()){
          const hash=await link.getAttribute('href')
          await link.click()
          assert.equal(new URL(page.url()).hash,hash)
          assert.ok(await page.locator(hash+' h2').isVisible())
        }
        await page.click('header a[href="/writing/"]:visible')
      }
      console.log(width,'passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
