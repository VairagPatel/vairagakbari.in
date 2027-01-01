const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try {
    for(const width of [1440,390,320]){
      const page=await browser.newPage({viewport:{width,height:950},hasTouch:width<600,isMobile:width<600})
      page.setDefaultTimeout(6000)
      const errors=[]
      page.on('pageerror',error=>errors.push(error.message))
      await page.goto(base+'work/')
      const cards=page.locator('article:visible')
      assert.equal(await cards.count(),29)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(process.env.CAPTURE) await page.screenshot({path:'/tmp/gallery'+width+'.png'})
      for(const [q,tech,category,slug] of [['grocery','MongoDB','Commerce','snapcart'],['vehicle','Leaflet','Mobility','rydex'],['SAP','Groq','AI','graph']]){
        const url=base+'work/?'+new URLSearchParams({q,tech,category})
        await page.goto(url)
        assert.equal(await cards.count(),1)
        await cards.locator('.case-link').click()
        assert.equal(new URL(page.url()).search,new URL(url).search)
        assert.equal(new URL(page.url()).pathname,'/work/'+slug+'/')
        if(width<1200) {
          await page.locator('#site-bar .bar-menu').click()
          await page.locator('#site-menu .chips').first().locator('a[href*="/work/"]').click()
        } else await page.locator('header a[href*="/work/"]:visible').click()
        await page.waitForSelector("#filters:visible")
        assert.equal(page.url(),url)
        assert.equal(await cards.count(),1)
      }
      // The theme toggle is the first button on the page and must leave the filters alone.
      const filtered=base+'work/?q=grocery'
      await page.goto(filtered)
      await page.click('.theme-toggle:visible')
      assert.equal(page.url(),filtered)
      assert.equal(await page.inputValue('#filters input'),'grocery')
      await page.fill('#filters input','no-such-project')
      assert.equal(await cards.count(),0)
      await page.click('#filters button')
      assert.equal(await cards.count(),29)
      assert.equal(page.url(),base+'work/')
      assert.equal(await page.inputValue('#filters input'),'')
      await page.selectOption('#tech','MongoDB')
      await page.selectOption('#category','Mobility')
      assert.equal(await cards.count(),1)
      assert.deepEqual(errors,[])
      console.log(width,'passed')
    }
  } finally {await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
