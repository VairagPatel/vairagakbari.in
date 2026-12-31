// Stills of all eight scenes plus the footer handoff, in both themes, and the canvas count.
// Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL. OUT sets the folder.
const {chromium}=require('playwright-core')
const fs=require('node:fs')
const path=require('node:path')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8080/'
const out=process.env.OUT||__dirname
const ids=['top','about','experience','work','skills','system-design','life','contact']
const sizes=[[390,844],[1440,900]]

async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  fs.mkdirSync(out,{recursive:true})
  try{
    for(const [width,height] of sizes){
      const sheet=[]
      for(const scheme of ['light','dark']){
        const page=await browser.newPage({viewport:{width,height},colorScheme:scheme,hasTouch:width<740,isMobile:width<740})
        const errors=[]
        page.on('pageerror',e=>errors.push(e.message))
        page.on('console',m=>m.type()==='error'&&errors.push(m.text()))
        await page.goto(new URL('home/',base).href,{waitUntil:'networkidle'})
        await page.waitForSelector('body.live')
        const row=[]
        for(const id of [...ids,'footer']){
          await page.evaluate(id=>{
            if(id==='footer') scrollTo({top:document.querySelector('#contact').offsetTop+innerHeight*.55,behavior:'instant'})
            else document.getElementById(id).scrollIntoView({behavior:'instant'})
          },id)
          await page.waitForTimeout(1800)
          row.push((await page.screenshot({type:'jpeg',quality:80})).toString('base64'))
        }
        sheet.push([scheme,row])
        console.log(width,scheme,'canvases',await page.locator('canvas').count(),errors.length?errors:'no errors')
        await page.close()
      }
      // One sheet per width: a column per theme, a row per scene.
      const scale=width<740?.6:.45
      const page=await browser.newPage({viewport:{width:Math.round(width*scale*2)+24,height:600}})
      await page.setContent('<body style="margin:0;padding:8px;background:#777;display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
        sheet[0][1].map((_,i)=>sheet.map(([,row])=>'<img style="width:100%;display:block" src="data:image/jpeg;base64,'+row[i]+'">').join('')).join(''))
      await page.screenshot({path:path.join(out,'scenes-'+width+'.jpg'),type:'jpeg',quality:78,fullPage:true})
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
