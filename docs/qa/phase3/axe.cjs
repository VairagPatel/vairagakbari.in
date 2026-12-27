const {chromium}=require('playwright-core')
const fs=require('fs')
const base=process.env.PORTFOLIO_URL
const routes=fs.readdirSync('site-output',{recursive:true}).filter(f=>f.endsWith('.html')&&f!=='share-preview.html').map(f=>f.replace(/index.html$/,''))
routes.push('?tour=recruiter&step=4','?tour=engineering&step=3','home/?architecture=snapcart#work','lab/graph/?case=missing','lab/snapcart/?scenario=offline','lab/rydex/?x=9')
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',bypassCSP:true})
   page.setDefaultTimeout(15000)
   await page.route('**/.netlify/scripts/cdp*',r=>r.abort())
   for(const path of routes){
    try{
     const response=await page.goto(base+path)
     if(response.status()!==200)throw Error(response.status())
     if(path.includes('architecture'))await page.waitForSelector('.flow')
     if(path.includes('compare'))await page.waitForSelector('#answers section')
     await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
     const data=await page.evaluate(async()=>{
      const result=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
      return {version:axe.version,violations:result.violations.map(v=>[v.id,v.impact,v.nodes.map(n=>n.target)]),incomplete:result.incomplete.map(v=>v.id)}
     })
     console.log(JSON.stringify({width,path:'/'+path,...data}))
    }catch(e){console.error(width,path,e.message)}
   }
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
