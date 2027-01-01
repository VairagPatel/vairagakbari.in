// Contact sheets for #75. Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium}=require('playwright-core')
const fs=require('node:fs')
const path=require('node:path')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'

const pages={lab:'lab/',rydex:'lab/rydex/',snapcart:'lab/snapcart/?scenario=route',graph:'lab/graph/',
  'system-design':'system-design.html'}
// Each case is [address, element to frame, columns].
const cases={
  'rydex-boundary':[['lab/rydex/?x=9','.bench'],['lab/rydex/?x=10','.bench'],['lab/rydex/?x=11','.bench']],
  'snapcart-disconnect':[['lab/snapcart/?scenario=route','#demo'],['lab/snapcart/?scenario=offline','#demo']],
  'graph-evidence':[['lab/graph/','#app'],['lab/graph/?case=missing','#app'],['lab/graph/?case=mismatch&ask=totals','#app']]
}

async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  const open=async(viewport,colorScheme)=>{
    const page=await browser.newPage({viewport,colorScheme,reducedMotion:'reduce',isMobile:viewport.width<800,hasTouch:viewport.width<800})
    return page
  }
  const shot=async(page,route,element)=>{
    await page.goto(base+route,{waitUntil:'networkidle'})
    await page.waitForTimeout(250)
    return element ? page.locator(element).screenshot() : page.screenshot()
  }
  // Rows of images at a fixed width each.
  const sheet=async(name,rows,width)=>{
    const page=await browser.newPage({viewport:{width:600,height:600}})
    await page.setContent('<body style="margin:0;padding:8px;background:#8a8a93;width:max-content">'+rows.map(row=>
      '<div style="display:flex;gap:8px;margin-bottom:8px;align-items:flex-start">'+row.map(image=>
        '<img style="width:'+width+'px" src="data:image/png;base64,'+image.toString('base64')+'">').join('')+'</div>').join('')+'</body>')
    await page.waitForFunction(()=>[...document.images].every(image=>image.complete))
    await page.screenshot({path:path.join(__dirname,name+'.jpg'),fullPage:true,type:'jpeg',quality:72})
    await page.close()
    console.log(name+'.jpg',Math.round(fs.statSync(path.join(__dirname,name+'.jpg')).size/1024)+' KB')
  }

  // First screen on a desktop: light on the left, dark on the right.
  for(const [name,route] of Object.entries(pages)){
    const row=[]
    for(const scheme of ['light','dark']){
      const page=await open({width:1440,height:900},scheme)
      row.push(await shot(page,route))
      await page.close()
    }
    await sheet(name+'-1440',[row],720)
  }

  // Phones, scrolled to the simulation: light on top, dark below.
  const phones=[]
  for(const scheme of ['light','dark']){
    const page=await open({width:390,height:844},scheme)
    const row=[]
    for(const [name,route] of Object.entries(pages)){
      await page.goto(base+route,{waitUntil:'networkidle'})
      await page.evaluate(selector=>{
        const top=document.querySelector(selector).getBoundingClientRect().top+scrollY
        scrollTo({top:top-80,behavior:'instant'})
      },{lab:'.bench',rydex:'.bench',snapcart:'#demo',graph:'#app','system-design':'#walkthrough'}[name])
      await page.waitForTimeout(500)
      row.push(await page.screenshot())
    }
    phones.push(row)
    await page.close()
  }
  await sheet('phones',phones,300)

  // The three acceptance cases: one row for each theme.
  for(const [name,list] of Object.entries(cases)){
    const rows=[]
    for(const scheme of ['light','dark']){
      const page=await open({width:1280,height:900},scheme)
      const row=[]
      for(const [route,element] of list) row.push(await shot(page,route,element))
      rows.push(row)
      await page.close()
    }
    await sheet(name,rows,600)
  }
  await browser.close()
}
run().catch(e=>{console.error(e);process.exitCode=1})
