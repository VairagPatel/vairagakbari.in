// Run with playwright-core and CHROME_PATH set before committing résumé edits.
const {chromium}=require('playwright-core')
const path=require('node:path')
const fs=require('node:fs')
const root=path.join(__dirname,'../portfolio')
async function render(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    const page=await browser.newPage({javaScriptEnabled:false})
    await page.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.origin!=='https://vairagakbari.in') return route.abort()
      return route.fulfill({path:path.join(root,url.pathname)})
    })
    await page.goto('https://vairagakbari.in/resume/index.html')
    await page.emulateMedia({media:'print'})
    const pdf=await page.pdf({preferCSSPageSize:true,tagged:true,printBackground:true})
    fs.writeFileSync(path.join(root,'resume/Vairag-Akbari-Resume.pdf'),pdf)
  }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
