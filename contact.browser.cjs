const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {contact,social}=require('./config/site.json')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[1440,900],[768,1024],[390,844],[320,568]]){
      const mobile=width<740
      const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:width===320?'reduce':'no-preference',timezoneId:'America/New_York'})
      page.setDefaultTimeout(9500)
      // Exercise clipboard success and denial without overwriting anyone's clipboard.
      await page.addInitScript(()=>{
        Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{
          if(window.deny) throw new DOMException('Denied','NotAllowedError')
          window.copied=value
        }}})
      })
      await page.goto(base+(base.includes('127.0.0.1')?'home/#contact':'contact/'))
      await page.waitForSelector('body.live')
      await page.waitForSelector('nav a[aria-current][href="#contact"]',{state:'attached'})
      await page.waitForTimeout(800)
      assert.equal(page.url(),base+'home/#contact')
      assert.equal(await page.locator('.caption b').textContent(),'08')
      assert.equal(await page.locator('.total').textContent(),'08')
      assert.deepEqual(await page.locator('#contact a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),
        ['mailto:'+contact.email,social.linkedin,social.github,'/work/','#top'])
      assert.ok(await page.locator('#local-time').evaluate(el=>el.textContent.includes(new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(el.dateTime)))))
      if(process.env.CAPTURE) await page.screenshot({path:'/tmp/contact'+width+'.png'})
      assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#contact a,#copy-email')].every(el=>{
        const box=el.getBoundingClientRect()
        return box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<=innerHeight&&el.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))
      })),width+' reachable targets')
      const copy=page.locator('#copy-email')
      const activate=el=>mobile?el.tap():el.press('Enter')
      await activate(copy)
      await page.getByText('Email copied',{exact:true}).waitFor()
      assert.equal(await page.evaluate(()=>window.copied),contact.email)
      await page.evaluate(()=>{window.deny=true})
      await activate(copy)
      await page.waitForSelector('#manual-email:focus')
      assert.equal(await page.locator('#manual-email').evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd)),contact.email)
      await activate(page.locator('#contact a[href="/work/"]'))
      await page.waitForURL(base+'work/')
      await page.locator('.talk').waitFor()
      assert.equal(await page.locator('.talk').getAttribute('href'),'/contact/')
      console.log(width,'passed')
      await page.close()
    }
    const plain=await browser.newPage({javaScriptEnabled:false})
    await plain.goto(base+'home/#contact')
    assert.ok(await plain.locator('.mail').isVisible())
    assert.ok(await plain.locator('#copy-email').isHidden())
    console.log('Static email passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
