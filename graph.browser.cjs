const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const url=base+'lab/graph/'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try {
    for(const width of [390,1440,320,768]){
      const touch=width<800
      const page=await browser.newPage({viewport:{width,height:900},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
      page.setDefaultTimeout(9000)
      const unexpected=[]
      page.on('pageerror',e=>unexpected.push(e.message))
      page.on('request',r=>{
        if(r.frame()===page.mainFrame() && (!r.url().startsWith(base)||r.method()!=='GET')) unexpected.push(r.url())
      })
      // Exclude the preview review widget from the screenshots and network audit.
      await page.route('**/.netlify/scripts/cdp*',r=>r.abort())
      const press=async selector=>{
        const el=page.locator(selector)
        if(touch)await el.tap()
        else await el.press('Enter')
      }
      const verify=async kind=>{
        assert.equal(await page.locator('#verdict').getAttribute('data-kind'),kind)
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
      }
      await page.goto(base+'lab/')
      await press('a[href="/lab/graph/"]')
      await page.waitForSelector('#app:visible')
      await verify('verified')
      await press('#toggle')
      await verify('unknown')
      assert.equal(await page.locator('#citations [data-id="INV-318"]').count(),0)
      await page.waitForURL(url+'?case=missing')
      await page.reload()
      await page.waitForSelector('#app:visible')
      await verify('unknown')
      if(process.env.CAPTURE)await page.screenshot({path:process.env.CAPTURE+'/GraphLab-'+width+'.png',fullPage:true})
      await press('#toggle')
      await verify('verified')
      await page.selectOption('#case','mismatch')
      await verify('conflict')
      await page.selectOption('#question','billed')
      await verify('verified')
      await page.selectOption('#question','totals')
      await verify('conflict')
      await press('#toggle')
      await verify('unknown')
      await press('#toggle')
      await verify('conflict')
      await press('summary')
      for(const scenario of ['complete','missing','mismatch']){
        await page.selectOption('#case',scenario)
        const expected={complete:'verified',missing:'unknown',mismatch:'conflict'}[scenario]
        for(const id of ['SO-104','DL-206','INV-318','JE-421','PM-502']){
          await press('#graph [data-id="'+id+'"]')
          const inspector=await page.locator('#inspector').innerText()
          assert(inspector.includes(id))
          await press('#rows [data-id="'+id+'"]')
          assert.equal(await page.locator('#inspector').innerText(),inspector)
          await verify(expected)
        }
      }
      await press('#reset')
      await verify('verified')
      await press('#citations [data-id="DL-206"]')
      assert.equal(await page.locator('#record').innerText(),'Delivery · DL-206')
      assert.deepEqual(unexpected,[])
      console.log(width,'passed')
      await page.close()
    }
    const plain=await browser.newPage({javaScriptEnabled:false})
    await plain.goto(base+'work/graph/')
    await plain.locator('a[href="/lab/graph/"]').click()
    assert(await plain.locator('#example').isVisible())
    console.log('Static example passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
