// Sheets for #69. Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium}=require('playwright-core')
const path=require('node:path')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const views={
  closed:async p=>{await p.evaluate(()=>scrollTo(0,0))},
  scrolled:async p=>{await p.evaluate(()=>scrollTo(0,420))},
  menu:async p=>{await p.locator('#site-bar .bar-menu').click()},
  search:async p=>{await p.locator('#site-bar .bar-search').click();await p.keyboard.type('rydex')},
  // Headless Chrome has no on-screen keyboard. Shrink the visual viewport as one would, then shade that area.
  keyboard:async p=>{
    await views.search(p)
    await p.evaluate(()=>{
      const height=Math.round(innerHeight*.55)
      Object.defineProperty(visualViewport,'height',{configurable:true,get:()=>height})
      visualViewport.dispatchEvent(new Event('resize'))
    })
  },
}
const shots=[['/','closed'],['/work/','closed'],['/work/','menu'],['/work/','search'],['/work/','keyboard'],['/home/','menu'],['/lab/rydex/','scrolled'],['/system-design.html','closed']]
const sizes=[['320',320,568],['390',390,844],['tablet',768,1024],['landscape',844,390]]
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try{
    for(const [name,width,height] of sizes){
      const cells=[]
      for(const scheme of ['light','dark']) for(const [route,view] of shots){
        const context=await browser.newContext({viewport:{width,height},isMobile:width<900,hasTouch:true,colorScheme:scheme,reducedMotion:'reduce'})
        const page=await context.newPage()
        await page.goto(new URL(route.slice(1),base).href,{waitUntil:'networkidle'})
        if(route==='/home/') await page.waitForSelector('body.live')
        await views[view](page)
        await page.waitForTimeout(250)
        cells.push({keyboard:view==='keyboard',label:route+' · '+view+(view==='keyboard'?' (simulated)':'')+' · '+scheme,data:(await page.screenshot()).toString('base64')})
        await context.close()
      }
      const shown=Math.min(width,420)
      const sheet=await browser.newPage({viewport:{width:shots.length*(shown+12)+12,height:600}})
      await sheet.setContent('<body style="margin:0;padding:12px 0 0 12px;background:#888;display:grid;grid-template-columns:repeat('+shots.length+','+shown+'px);gap:12px;font:12px Arial">'+
        cells.map(c=>'<figure style="margin:0"><figcaption style="padding:2px 0">'+c.label+'</figcaption><div style="position:relative"><img style="width:100%;display:block" src="data:image/png;base64,'+c.data+'">'+
        (c.keyboard?'<div style="position:absolute;left:0;right:0;bottom:0;height:45%;background:#c9ccd3;display:grid;place-items:center;color:#222">keyboard area (simulated)</div>':'')+'</div></figure>').join(''))
      await sheet.screenshot({path:path.join(__dirname,name+'.jpg'),quality:80,fullPage:true})
      await sheet.close()
      console.log(name)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
