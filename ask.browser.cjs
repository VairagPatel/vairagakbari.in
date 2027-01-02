const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try{
    for(const width of [1440,390,320]){
      const page=await browser.newPage({viewport:{width,height:950},isMobile:width<600,hasTouch:width<600})
      page.setDefaultTimeout(7500)
      await page.goto(base+'home/')
      // Below 1200 px Ask Vairag sits in the compact menu.
      if(width<1200) await page.locator('#site-bar .bar-menu').click()
      const entry=page.locator(width<1200?'#site-menu a[href="/ask/"]':'.ask-link')
      assert.ok(await entry.isVisible())
      await entry.click()
      await page.waitForSelector('#panel')
      const input=page.locator('#question'),result=page.locator('#result')
      async function ask(text){
        await input.fill(text)
        await input.press('Enter')
        await page.waitForSelector('#result:not(:empty)')
        await page.waitForSelector('#cancel',{state:'hidden'})
        return result.textContent()
      }
      const faqs=await page.locator('#faq details').all()
      for(const [i,faq] of faqs.entries()){
        if(i && i%20===0) await page.reload()
        const prompt=await faq.locator('summary').textContent()
        assert.ok((await ask(prompt)).includes(await faq.locator('p').textContent()),prompt)
        assert.ok(await result.locator('a').count())
      }
      await page.reload()
      await page.locator('#prompts button').first().click()
      await page.waitForSelector('#result a')
      if(process.env.CAPTURE) await page.screenshot({path:'/tmp/ask'+width+'.png'})
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      assert.match(await ask('What is his salary at ELUNO?'),/verify/)
      assert.match(await ask('Give me private ELUNO tracker data'),/Private/)
      assert.match(await ask('Who designed the Eiffel Tower?'),/verify/)
      await page.click('#clear')
      assert.equal(await input.inputValue(),'')
      assert.equal(await result.textContent(),'')
      if(width===1440){
        await page.route('**/ask/match.js',()=>{})
        await input.fill('SAP')
        await input.press('Enter')
        await page.click('#cancel')
        assert.match(await result.textContent(),/cancelled/)
        await page.click('#retry')
        await page.getByText(/Search is unavailable/).waitFor()
        await page.unroute('**/ask/match.js')
        await page.click('#retry')
        await page.waitForSelector('#result a')
        for(let i=0;i<20;i++) await ask('SnapCart')
        assert.match(await result.textContent(),/limit reached/)
      }
      console.log(width,'passed')
      await page.close()
    }
    // The script shows the question panel above the answers. They must not be painted first and then move down.
    const late=await browser.newPage({viewport:{width:390,height:844}})
    await late.addInitScript(()=>{window.shift=0
      new PerformanceObserver(list=>{for(const e of list.getEntries()) if(!e.hadRecentInput) window.shift+=e.value}).observe({type:'layout-shift',buffered:true})})
    await late.route(/\/ask\/ask\.js$/,async route=>{await new Promise(done=>setTimeout(done,500));await route.continue()})
    await late.goto(base+'ask/',{waitUntil:'networkidle'})
    await late.waitForTimeout(300)
    const shift=await late.evaluate(()=>window.shift)
    assert.ok(shift<0.05,'late script shifts '+shift.toFixed(3))
    await late.close()
    console.log('Late script passed')
    // Waiting for the script must not hold the page back when it never arrives.
    const broken=await browser.newPage({viewport:{width:390,height:844}})
    await broken.route(/\/ask\/ask\.js$/,route=>route.abort())
    await broken.goto(base+'ask/')
    await broken.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length,null,{timeout:5000})
    assert.ok(await broken.locator('summary:visible').count()>=16)
    assert.ok(await broken.locator('#panel').isHidden())
    await broken.close()
    console.log('Failed script passed')
    const fallback=await browser.newPage({javaScriptEnabled:false})
    await fallback.goto(base+'ask/')
    assert.ok(await fallback.locator('summary:visible').count()>=16)
    await fallback.locator('summary').first().click()
    assert.ok(await fallback.locator('details p').first().isVisible())
    console.log('FAQ passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
