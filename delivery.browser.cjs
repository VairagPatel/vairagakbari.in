const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const url=base+'lab/snapcart/'
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    for(const width of [390,1440,320,768]){
      const touch=width<800
      const page=await browser.newPage({viewport:{width,height:width===320?568:900},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      page.setDefaultTimeout(9000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('websocket',s=>errors.push(s.url()))
      // Prevent preview-only collaboration UI from obscuring the transcript.
      await page.route('**/.netlify/scripts/cdp*',r=>r.abort())
      await page.goto(base+'lab/')
      await page.locator('a[href="/lab/snapcart/"]').click()
      await page.waitForSelector('#demo:visible')
      const text=id=>page.locator('#'+id).innerText()
      const check=async()=>{
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
        const last=await page.locator('#events li:last-child div').allTextContents()
        assert.deepEqual(last,['Customer — '+await text('customer'),'Admin — '+await text('admin'),'Delivery partner — '+await text('partner')])
      }
      const step=async id=>{
        const button=page.locator('#'+id)
        if(touch)await button.tap()
        else await button.press('Enter')
        await check()
      }
      await step('connection')
      await step('next')
      assert.match(await text('customer'),/Paid · Stale · Bridge/)
      assert.match(await text('partner'),/Park/)
      assert(await page.locator('#stale').isVisible())
      if(process.env.CAPTURE)await page.screenshot({path:process.env.CAPTURE+'/Delivery-'+width+'.png',fullPage:true})
      await step('connection')
      await step('late')
      assert.match(await text('customer'),/Park/)
      assert.match(await text('update'),/ignored/)
      await step('next')
      await step('next')
      await step('duplicate')
      assert.equal(await text('admin'),'Delivered · 1 handoff')
      await step('replay')
      assert.equal(await text('paid'),'Pending')
      assert.equal(await page.locator('#events li').count(),1)
      await page.selectOption('#scenario','busy')
      assert.match(await text('admin'),/No courier/)
      await step('next')
      await step('next')
      assert.match(await text('partner'),/Market/)
      await page.goto(url+'?scenario=offline')
      await page.waitForSelector('#demo:visible')
      assert.match(await text('customer'),/Stale · Bridge/)
      await page.locator('summary').press('Enter')
      assert(await page.locator('#events').isVisible())
      if(width===1440){
        await page.emulateMedia({reducedMotion:'no-preference'})
        await step('next')
        await page.waitForFunction(()=>document.querySelector('#bike').getAttribute('transform')==='translate(596 65)')
        assert.match(await text('customer'),/Stale · Bridge/)
      }
      assert.deepEqual(errors,[])
      console.log(width,'passed')
      await page.close()
    }
    const plain=await browser.newPage({javaScriptEnabled:false})
    await plain.goto(base+'work/snapcart/')
    await plain.locator('a[href="/lab/snapcart/"]').click()
    assert(await plain.locator('#fallback').isVisible())
    console.log('Static example passed')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
