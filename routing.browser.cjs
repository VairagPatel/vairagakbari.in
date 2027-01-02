const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const url=(process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/')+'system-design.html'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    for(const width of [1440,390,320]){
      const page=await browser.newPage({viewport:{width,height:950},hasTouch:width<600,isMobile:width<600,reducedMotion:'reduce'})
      page.setDefaultTimeout(6000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(url+'?scenario=retry&step=4#walkthrough')
      const state=()=>page.locator('#player dd').allTextContents()
      assert.deepEqual(await state(),['North Store','Home','Failed'])
      if(process.env.CAPTURE) await page.screenshot({path:'/tmp/routing'+width+'.png'})
      await page.press('#next','ArrowRight')
      assert.equal((await state())[2],'Synced')
      await page.press('#next','ArrowLeft')
      assert.equal((await state())[2],'Failed')
      await page.click('#previous')
      assert.equal((await state())[2],'Pending')
      const scenarios=page.locator('#scenarios button')
      const finals=[['North Store','Home'],['North Store','South Store'],['Home','Home'],['North Store','Home'],['Home','Home']]
      for(const [i,end] of finals.entries()){
        await scenarios.nth(i).press('Enter')
        const steps=await page.locator('#transcript article').nth(i).locator('li').count()
        for(let j=1;j<steps;j++) await page.press('#next','Enter')
        assert.deepEqual(await state(),[...end,'Synced'])
        assert.match(await page.textContent('#position'),/Final state/)
        await page.click('#reset')
        assert.match(await page.textContent('#position'),/1 \//)
      }
      for(const node of await page.locator('#components button').all()){
        if(width<600) await node.tap()
        else await node.press('Space')
        assert.equal(await page.textContent('#inspection strong'),await node.textContent())
      }
      await page.click('#transcript summary')
      assert.ok(await page.locator('#retry').isVisible())
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      for(const anchor of ['hld','sequence','lld','class-diagram']){
        await page.click('a[href="#'+anchor+'"]')
        await page.locator('#'+anchor).evaluate(el=>{if(Math.abs(el.getBoundingClientRect().top)>innerHeight)throw Error(el.id)})
      }
      assert.deepEqual(errors,[])
      console.log(width,'passed')
    }
    // A tall window has room for the transcript, which the script closes. It must not be painted open first.
    const tall=await browser.newPage({viewport:{width:1024,height:1366}})
    await tall.addInitScript(()=>{window.shift=0
      new PerformanceObserver(list=>{for(const e of list.getEntries()) if(!e.hadRecentInput) window.shift+=e.value}).observe({type:'layout-shift',buffered:true})})
    await tall.route(/\/routing\.js$/,async route=>{await new Promise(done=>setTimeout(done,500));await route.continue()})
    await tall.goto(url,{waitUntil:'networkidle'})
    await tall.waitForTimeout(300)
    const shift=await tall.evaluate(()=>window.shift)
    assert.ok(shift<0.05,'tall window shifts '+shift.toFixed(3))
    await tall.close()
    console.log('Tall window passed')
    // Waiting for the script must not hide the page when it never arrives.
    const broken=await browser.newPage({viewport:{width:1024,height:1366}})
    await broken.route(/\/routing\.js$/,route=>route.abort())
    await broken.goto(url)
    assert.equal(await broken.locator('#transcript article:visible').count(),5)
    await broken.close()
    console.log('Failed script passed')
    const fallback=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:700}})
    await fallback.goto(url+'#walkthrough')
    assert.equal(await fallback.locator('#transcript article:visible').count(),5)
    assert.equal(await fallback.locator('.diagram:visible').count(),4)
    console.log('Static fallback passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
