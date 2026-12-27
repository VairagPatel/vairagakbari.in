// Diagnostic only. Headless Chrome with software WebGL is not a phone benchmark.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
async function measure() {
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try {
    for(const [width,height] of [[390,844],[1440,900]]) {
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<740,reducedMotion:'no-preference'})
      await page.goto(new URL('home/',process.env.PORTFOLIO_URL).href)
      await page.waitForSelector('body.live:not(.paused)')
      const result=await page.evaluate(async()=>{
        const active=new Set(), frames=[]
        const bottom=document.documentElement.scrollHeight-innerHeight
        const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
        let last=await next()
        for(let i=0;i<=112;i++){
          scrollTo({top:bottom*i/112,behavior:'instant'})
          const now=await next()
          frames.push(now-last)
          last=now
          active.add(document.querySelector('.caption b').textContent)
        }
        frames.sort((a,b)=>a-b)
        return {sections:[...active],medianMs:Math.round(frames[56]),p95Ms:Math.round(frames[107]),
          over100ms:frames.filter(ms=>ms>100).length}
      })
      console.log(width,JSON.stringify(result))
      assert.equal(result.sections.join(','),'01,02,03,04,05,06,07,08')
      await page.close()
    }
  } finally {await browser.close()}
}
measure().catch(e=>{console.error(e);process.exitCode=1})
