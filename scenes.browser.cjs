// Run against a built preview with Playwright Core. Keep evidence outside the publish directory.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const base = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8092/'
const scenes = ['top','about','experience','work','skills','system-design','life','contact']

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try {
    for (const [width,height] of [[390,844],[1440,900],[320,568],[768,1024]]) {
      const page = await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,reducedMotion:'reduce'})
      page.setDefaultTimeout(12000)
      await page.goto(base+'home/')
      await page.waitForSelector('body.live.paused')
      assert.equal(await page.getByRole('button',{name:/pause animation/i}).count(),0)
      assert.equal(await page.getByText(/powered by netlify/i).count(),0)
      const hint = await page.locator('.caption .hint').boundingBox()
      assert(await page.locator('.caption .hint').isVisible() && hint.x>width/2 && hint.y>height*.75)
      for (const [i,id] of scenes.entries()) {
        if (width<1200) await page.locator('#site-bar .bar-menu').click()
        else await page.locator('.menu summary').click()
        await page.locator((width<1200?'#site-menu':'nav')+' a[href="#'+id+'"]').click()
        await page.waitForSelector('nav a[aria-current][href="#'+id+'"]',{state:'attached'})
        const counter = page.locator('.caption b')
        assert(await counter.isVisible())
        assert.equal(await counter.innerText(),'0'+(i+1))
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
        if (process.env.CAPTURE) {
          await page.waitForTimeout(300)
          await page.screenshot({path:process.env.CAPTURE+'/'+width+'-'+i+'-'+id+'.jpg',quality:85})
        }
      }
      console.log(width,'passed')
      await page.close()
    }
  } finally { await browser.close() }
}
run().catch(error=>{console.error(error); process.exitCode=1})
