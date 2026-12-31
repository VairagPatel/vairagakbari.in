// Alternates the base and new builds: scroll cadence, home transfer size and Lighthouse.
// Needs playwright-core, lighthouse, CHROME_PATH, BASE_URL (dark-only build) and PORTFOLIO_URL.
const {chromium}=require('playwright-core')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const builds={base:process.env.BASE_URL,new:process.env.PORTFOLIO_URL}
// Chrome's blink setting: 0 is dark, 1 is light.
const cases=[['base','dark'],['new','dark'],['new','light']]
const csv=(name,rows)=>fs.writeFileSync(path.join(__dirname,name),rows.map(r=>r.join(',')).join('\n')+'\n')

async function scroll(){
  const rows=[['Build','Theme','Width','CPU slowdown','Run','Median ms','p95 ms','Max ms','Canvases']]
  const sizes=[['Build','Theme','Width','Transfer bytes']]
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[390,844],[1440,900]]) for(const slow of [1,4]) for(let run=1;run<=5;run++) for(const [build,theme] of cases){
      const context=await browser.newContext({viewport:{width,height},hasTouch:width<740,colorScheme:theme})
      const page=await context.newPage()
      const cdp=await context.newCDPSession(page)
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:slow})
      await page.goto(new URL('home/',builds[build]).href,{waitUntil:'networkidle'})
      await page.waitForSelector('body.live:not(.paused)')
      const result=await page.evaluate(async()=>{
        const frames=[],bottom=document.querySelector('#contact').offsetTop
        const next=()=>new Promise(requestAnimationFrame)
        let last=await next()
        for(let i=0;i<=224;i++){
          scrollTo({top:bottom*i/224,behavior:'instant'})
          const now=await next()
          frames.push(now-last)
          last=now
        }
        frames.sort((a,b)=>a-b)
        return [frames[112],frames[213],frames[224]].map(ms=>ms.toFixed(1)).concat(document.querySelectorAll('canvas').length)
      })
      rows.push([build,theme,width,slow,run,...result])
      if(run===1&&slow===1) sizes.push([build,theme,width,await page.evaluate(()=>['navigation','resource']
        .flatMap(t=>performance.getEntriesByType(t)).reduce((sum,e)=>sum+e.transferSize,0))])
      await context.close()
    }
  }finally{await browser.close()}
  csv('scroll.csv',rows)
  csv('sizes.csv',sizes)
}

function audit(){
  const rows=[['Build','Theme','Page','Profile','Run','Performance','Accessibility','LCP ms','CLS','TBT ms']]
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lh-'))
  for(const route of ['home/','home/#contact']) for(const profile of ['mobile','desktop']) for(let run=1;run<=5;run++) for(const [build,theme] of cases){
    const file=path.join(tmp,'r.json')
    execFileSync('lighthouse',[new URL(route,builds[build]).href,...(profile==='desktop'?['--preset=desktop']:[]),
      '--chrome-flags=--headless=new --enable-unsafe-swiftshader --blink-settings=preferredColorScheme='+(theme==='dark'?0:1),
      '--only-categories=performance,accessibility','--output=json','--output-path='+file,'--quiet'],{stdio:'inherit'})
    const d=JSON.parse(fs.readFileSync(file))
    const value=id=>d.audits[id].numericValue
    rows.push([build,theme,'/'+route,profile,run,Math.round(d.categories.performance.score*100),
      Math.round(d.categories.accessibility.score*100),Math.round(value('largest-contentful-paint')),
      value('cumulative-layout-shift').toFixed(4),Math.round(value('total-blocking-time'))])
    csv('lighthouse.csv',rows)
  }
}
scroll().then(audit).catch(e=>{console.error(e.message);process.exitCode=1})
