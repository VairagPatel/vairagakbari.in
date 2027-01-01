const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try{
    for(const width of [1440,1200,390,320]){
      const mobile=width<600
      const page=await browser.newPage({viewport:{width,height:820},hasTouch:mobile,isMobile:mobile,reducedMotion:width===320?'reduce':'no-preference'})
      page.setDefaultTimeout(9000)
      await page.goto(base+'home/')
      await page.waitForSelector('.live')
      const compact=width<1200
      await page.waitForSelector(compact?'#site-bar':'header input[type=search]')
      assert.ok(await page.evaluate(compact=>{
        const header=compact?'#site-bar .bar-pill > *':'header > *:not(.wide-only)'
        const boxes=[...document.querySelectorAll(header+', .caption > *')].map(el=>el.getBoundingClientRect())
        return boxes.every(r=>r.left>=0&&r.right<=innerWidth&&r.width>0&&r.bottom<=innerHeight)&&
          (compact||document.querySelector('.ask-link').offsetHeight===44)&&document.querySelector('.hint').textContent==='Drag to turn'
      },compact),String(width))
      if(process.env.CAPTURE) await page.screenshot({path:'/tmp/nav'+width+'.png'})
      if(compact) await page.locator('#site-bar .bar-search').tap()
      else await page.focus('header input')
      await page.keyboard.type('snapcart')
      await page.waitForSelector('#results [role=option]')
      await page.keyboard.press('Enter')
      await page.waitForURL(base+'work/snapcart/')
      await page.goBack()
      await page.waitForSelector('header input',{state:'attached'})
      // The search returns with its words (#76). Close it before moving on.
      await page.getByRole('combobox',{name:'Search portfolio destinations'}).press('Escape')
      await page.goto(base+'home/#skills')
      await page.reload()
      await page.waitForSelector('nav [aria-current][href="#skills"]',{state:'attached'})
      const remote=!base.includes('127.0.0.1')
      const response=await page.goto(base+(remote?'missing/portfolio-page/':'404.html'))
      assert.equal(response.status(),remote?404:200)
      await page.waitForSelector('.scene')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(width===320) assert.equal(await page.locator('.orbit').evaluate(el=>getComputedStyle(el).animationName),'none')
      if(process.env.CAPTURE)await page.screenshot({path:'/tmp/error'+width+'.png'})
      assert.equal(await page.locator('main nav a').first().getAttribute('href'),'/home/')
      const projects=page.locator('main nav a').last()
      if(mobile) await projects.tap()
      else await projects.press('Enter')
      await page.waitForURL(base+'work/')
      await page.close()
      console.log(width,'passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
