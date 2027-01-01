// Three cold runs per page and profile, alternating the shared base and this branch so drift affects
// both alike, then compressed same-origin transfer for each page at 390 px.
// Needs playwright-core, lighthouse 13.9.1 on PATH, CHROME_PATH, the base build served at BASE_URL
// and this branch at PORTFOLIO_URL.
const {chromium} = require('playwright-core')
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const zlib = require('node:zlib')

const builds = [['base',process.env.BASE_URL||'http://127.0.0.1:8091/'],['lab',process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/']]
const routes = ['lab/','lab/rydex/','lab/snapcart/','lab/graph/','system-design.html']
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(),'lh-')),'run.json')
const save = (name,rows) => fs.writeFileSync(path.join(__dirname,name), rows.join('\n')+'\n')

function audit() {
  const rows = ['build,page,profile,run,performance,accessibility,lcp_ms,cls,tbt_ms']
  for (const route of routes) for (const profile of ['mobile','desktop'])
    for (let run=1;run<=3;run++) for (const [build,base] of builds) {
      execFileSync('lighthouse',[base+route,...(profile==='desktop'?['--preset=desktop']:[]),
        '--chrome-flags=--headless=new','--only-categories=performance,accessibility',
        '--output=json','--output-path='+file,'--quiet'])
      const d = JSON.parse(fs.readFileSync(file)), value = id => d.audits[id].numericValue
      if (d.runtimeError) throw Error(route+': '+d.runtimeError.message)
      rows.push([build,'/'+route,profile,run,Math.round(d.categories.performance.score*100),Math.round(d.categories.accessibility.score*100),
        Math.round(value('largest-contentful-paint')),value('cumulative-layout-shift').toFixed(4),
        Math.round(value('total-blocking-time'))].join(','))
      save('lighthouse.csv',rows)
    }
}

// The test server does not compress, so each response is gzipped here.
async function transfer() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
  const rows = ['build,page,requests,gzip_bytes']
  for (const route of routes) for (const [build,base] of builds) {
    const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
    const page = await context.newPage(), bodies = []
    page.on('response',response=>{
      if (response.url().startsWith(base) && response.status()<300) bodies.push(response.body())
    })
    await page.goto(base+route,{waitUntil:'networkidle'})
    await page.waitForTimeout(1000)
    const sizes = (await Promise.all(bodies)).map(body=>zlib.gzipSync(body).length)
    rows.push([build,'/'+route,sizes.length,sizes.reduce((a,b)=>a+b,0)].join(','))
    await context.close()
  }
  await browser.close()
  save('transfer.csv',rows)
}

transfer().then(audit).catch(e=>{console.error(e);process.exitCode=1})
