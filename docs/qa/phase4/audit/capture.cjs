// Before and after sheets: each route's first screen in two builds, at desktop and phone size.
// Needs playwright-core, CHROME_PATH and BUILDS as two name=url pairs. Writes sheet-<theme>-<n>.jpg here.
const {chromium}=require('playwright-core')
const path=require('node:path')
const builds=process.env.BUILDS.split(' ').map(b=>b.split(/=(.*)/).slice(0,2))
const groups=[
  ['/','/?tour=recruiter&step=1','/home/','/home/#contact','/work/','/work/snapcart/','/work/compare/?left=rydex&right=snapcart'],
  ['/lab/','/lab/rydex/','/lab/snapcart/','/lab/graph/','/system-design.html','/ask/'],
  ['/experience/','/resume/','/life/','/writing/','/writing/rydex-nearby-search/','/404.html']]
const sizes=[{viewport:{width:1440,height:900}},{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try{
    for(const theme of ['light','dark']) for(const [n,routes] of groups.entries()){
      const rows=[]
      for(const route of routes){
        const cells=[]
        for(const size of sizes) for(const [name,origin] of builds){
          const context=await browser.newContext({...size,colorScheme:theme,reducedMotion:'reduce'})
          const page=await context.newPage()
          await page.route('**/.netlify/scripts/cdp*',r=>r.abort())
          await page.goto(new URL(route,origin).href,{waitUntil:'networkidle'})
          await page.waitForTimeout(1500)
          const shot=await page.screenshot({type:'jpeg',quality:70,scale:'css'})
          cells.push(`<figure class="w${size.viewport.width}"><img src="data:image/jpeg;base64,${shot.toString('base64')}"><figcaption>${name} · ${size.viewport.width}</figcaption></figure>`)
          await context.close()
        }
        rows.push(`<h2>${route.replaceAll('&','&amp;')}</h2><div class="row">${cells.join('')}</div>`)
      }
      const sheet=await browser.newPage({viewport:{width:1200,height:800}})
      await sheet.setContent(`<style>body{margin:12px;background:#888;font:13px system-ui;color:#fff}h2{font-size:14px;margin:12px 0 4px}
        .row{display:flex;gap:10px;align-items:flex-start}figure{margin:0}img{display:block;width:100%}.w1440{width:440px}.w390{width:132px}</style>${rows.join('')}`)
      await sheet.screenshot({path:path.join(__dirname,`sheet-${theme}-${n+1}.jpg`),type:'jpeg',quality:72,fullPage:true})
      await sheet.close()
      console.log(theme,n+1,'done')
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
