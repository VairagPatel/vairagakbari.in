const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try {
    for(const width of [1440,390,1200,320]){
      const mobile=width<600
      const page=await browser.newPage({viewport:{width,height:820},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
      page.setDefaultTimeout(12000)
      const use=async selector=>{
        const link=page.locator(selector)
        const target=await link.evaluate(el=>el.href)
        if(mobile) await link.tap()
        else await link.press('Enter')
        if(target)await page.waitForURL(target)
      }
      for(const [tour,total] of [['recruiter',5],['engineering',4]]){
        const start=base+'?tour='+tour
        await page.goto(start+'&step=99&from=unknown')
        assert.equal(await page.locator('#exit').getAttribute('href'),'/')
        await page.waitForSelector('#next')
        assert.match(page.url(),/step=1$/)
        await page.goto(base)
        await use('.tour-links a[href*="'+tour+'"]')
        let words=0
        const timed=process.env.TIMED && width===1440 && total===5
        const before=Date.now()
        for(let i=1;i<=total;i++){
          await page.waitForSelector('#next')
          assert.match(await page.locator('small').innerText(),new RegExp(i+' / '+total))
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
          const count=(await page.locator('article p').innerText()).split(/\s+/).length
          words+=count
          if(timed) await page.waitForTimeout(count*60000/140)
          if(process.env.CAPTURE && [1440,390].includes(width))
            await page.screenshot({path:'/tmp/'+tour+width+'-'+i+'.png',fullPage:true})
          const href=await page.locator('#evidence').getAttribute('href')
          if(href.startsWith('/'))assert.equal((await page.request.get(new URL(href,base).href)).status(),200)
          else if(total===5)assert.equal(href,'mailto:vairag.techwork@gmail.com')
          else assert.match(href,/^https:\/\/github.com\/VairagPatel\/Rydex\/blob\//)
          await use('#next')
        }
        await page.waitForURL(base)
        console.log(width,tour,words,Date.now()-before)
        if(total===5)assert(words>=120&&words<=150)
        await page.goto(base+'home/#skills')
        await page.waitForSelector('nav [aria-current][href="#skills"]',{state:'attached'})
        await use(width<1200?'#site-bar .bar-menu':'.menu summary')
        await use((width<1200?'#site-menu':'nav')+' a[href*="'+tour+'"]')
        await use('#next')
        await page.reload()
        assert.match(await page.locator('small').innerText(),/2 \//)
        await use('#back')
        await use('#exit')
        await page.waitForURL(base+'home/#skills')
        await page.waitForSelector('nav [aria-current][href="#skills"]',{state:'attached'})
        if(process.env.CAPTURE && [1440,390].includes(width))
          await page.screenshot({path:'/tmp/exit'+width+'.png'})
      }
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
