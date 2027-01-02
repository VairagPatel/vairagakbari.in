// Layout shift across routes and window sizes with scripts and data arriving late, as on a slow network.
// Args: origin. Prints routes whose shift total is over 0.02, with the largest source.
const {chromium}=require('playwright-core')
const routes=['/','/?tour=recruiter&step=1','/?tour=engineering&step=1','/home/','/home/#contact','/home/?architecture=snapcart#work',
  '/work/','/work/snapcart/','/work/rydex/','/work/graph/','/work/compare/?left=rydex&right=snapcart',
  '/lab/','/lab/rydex/','/lab/snapcart/','/lab/graph/','/system-design.html','/ask/','/experience/','/resume/','/life/',
  '/writing/','/writing/topic/engineering/','/writing/topic/product/','/writing/jobs-to-be-done/','/writing/rydex-nearby-search/','/404.html']
const sizes=[[1440,900],[1920,1080],[1024,1366],[820,1180],[390,844],[360,800]]
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  const origin=process.argv[2];let loads=0
  for(const [width,height] of sizes) for(const route of routes){
    const context=await browser.newContext({viewport:{width,height}})
    const page=await context.newPage()
    await page.route(/\.(js|json)(\?.*)?$/,async r=>{await new Promise(s=>setTimeout(s,400));r.continue().catch(()=>{})})
    await page.addInitScript(()=>{window.__cls=0;window.__worst=[0,'']
      new PerformanceObserver(list=>{for(const e of list.getEntries()) if(!e.hadRecentInput){window.__cls+=e.value
        const n=e.sources[0]?.node,el=n&&(n.nodeType===1?n:n.parentElement)
        if(e.value>window.__worst[0]) window.__worst=[e.value,el?el.tagName.toLowerCase()+'.'+String(el.className.baseVal??el.className).split(' ')[0]:'?']}}).observe({type:'layout-shift',buffered:true})})
    await page.goto(origin+route,{waitUntil:'networkidle'});await page.waitForTimeout(700)
    const [cls,worst]=await page.evaluate(()=>[window.__cls,window.__worst[1]])
    loads++
    if(cls>.02) console.log(width+'x'+height,route,cls.toFixed(4),worst)
    await context.close()
  }
  console.log('loads',loads)
  await browser.close()
})()
