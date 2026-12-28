const {chromium}=require('playwright-core')
const fs=require('fs')
const rows=new Map()
for(const line of fs.readFileSync('docs/qa/runs.csv','utf8').trim().split('\n').slice(1)){
 const [path,profile,,,,,,,host]=line.split(',')
 rows.set(path+profile,{path,profile,host})
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
 try{
  console.log('Route,Profile,Baseline,Before bytes,Preview 83 bytes,Change')
  for(const {path,profile,host} of rows.values()){
   const mobile=profile==='mobile',values=[]
   for(const origin of ['https://'+host,new URL(process.env.PORTFOLIO_URL).origin]){
    const page=await browser.newPage({viewport:mobile?{width:412,height:823}:{width:1350,height:940},isMobile:mobile,deviceScaleFactor:mobile?1.75:1,reducedMotion:'reduce'})
    await page.route('**/.netlify/scripts/cdp*',r=>r.abort())
    try{
     const response=await page.goto(origin+path,{timeout:18000})
     if(response.status()!==200)throw Error(response.status())
     await page.waitForTimeout(1300)
     values.push(await page.evaluate(()=>['navigation','resource'].flatMap(type=>performance.getEntriesByType(type)).filter(r=>r.name.startsWith(location.origin+'/')&&!r.name.includes('/.netlify/scripts/')).reduce((n,r)=>n+r.transferSize,0)))
    }catch(e){console.error(origin,path,e.message);values.push('')}
    await page.close()
   }
   console.log([path,profile,host,...values,values.every(Boolean)?values[1]-values[0]:''].join(','))
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
