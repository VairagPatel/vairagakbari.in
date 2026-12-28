const {chromium}=require('playwright-core')
const fs=require('fs')
const base=process.env.PORTFOLIO_URL
const routes=fs.readdirSync('site-output',{recursive:true}).filter(f=>f.endsWith('.html')&&f!=='share-preview.html').map(f=>f.replace(/index.html$/,''))
routes.push('?tour=recruiter&step=4','?tour=engineering&step=3','home/?architecture=snapcart#work')
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
 try{
  for(const javaScriptEnabled of [true,false]){
   const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,reducedMotion:'reduce',javaScriptEnabled})
   page.setDefaultTimeout(18000)
   await page.route('**/.netlify/scripts/cdp*',r=>r.abort())
   page.on('request',r=>{if(!r.url().startsWith(base))console.log('external',r.url().split('?')[0])})
   for(const path of routes){
    try{
     const response=await page.goto(base+path)
     await page.waitForTimeout(500)
     const state=await page.evaluate(()=>[document.documentElement.scrollWidth,document.body.innerText.length,document.querySelectorAll('canvas').length])
     console.log(javaScriptEnabled,'/'+path,response.status(),...state)
    }catch(e){console.error(path,e.message)}
   }
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
