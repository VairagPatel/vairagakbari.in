// Phase 3 baseline for #65: screenshots, asset sizes and three cold Lighthouse runs per device.
// Needs playwright-core, lighthouse 13.9.1 on PATH and CHROME_PATH.
const {chromium} = require('playwright-core')
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const origin = (process.env.PORTFOLIO_URL || 'https://deploy-preview-85--vairagakbari.netlify.app').replace(/\/$/,'')
const out = __dirname
const pages = [['landing','/'],['work','/work/'],['lab-rydex','/lab/rydex/'],['contact','/home/#contact']]
const csv = (name,rows) => fs.writeFileSync(path.join(out,name), rows.map(r=>r.join(',')).join('\n')+'\n')

async function capture() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  const sizes = [['Page','Width','Kind','Requests','Transfer bytes','Decoded bytes']]
  try {
    for (const [name,route] of pages) for (const [width,height] of [[390,844],[1440,900]]) {
      const context = await browser.newContext({viewport:{width,height},hasTouch:width<740,isMobile:width<740})
      const page = await context.newPage()
      // The preview review toolbar is not part of the site.
      await page.route('**/.netlify/scripts/cdp*',r=>r.abort())
      await page.goto(origin+route,{waitUntil:'networkidle'})
      await page.waitForTimeout(2500)
      await page.screenshot({path:path.join(out,name+'-'+width+'.jpg'),quality:80,type:'jpeg'})
      const entries = await page.evaluate(()=>['navigation','resource'].flatMap(t=>performance.getEntriesByType(t))
        .filter(e=>e.name.startsWith(location.origin+'/'))
        .map(e=>({name:new URL(e.name).pathname,type:e.entryType==='navigation'?'html':e.name.split('?')[0].split('.').pop(),
          transfer:e.transferSize,decoded:e.decodedBodySize})))
      const kinds = {}
      for (const e of entries) {
        const kind = e.type==='html'?'html':e.type==='js'?'js':e.type==='css'?'css':/^(webp|jpg|png|svg)$/.test(e.type)?'image':'other'
        const k = kinds[kind] ??= [0,0,0]
        k[0]++; k[1]+=e.transfer; k[2]+=e.decoded
      }
      for (const [kind,v] of Object.entries(kinds).sort()) sizes.push([name,width,kind,...v])
      await context.close()
    }
  } finally { await browser.close() }
  csv('sizes.csv',sizes)
}

function audit() {
  const rows = [['Page','Profile','Run','Performance','Accessibility','LCP (ms)','CLS','TBT (ms)','Total bytes','UTC','Lighthouse']]
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'lh-'))
  for (const [name,route] of pages) for (const profile of ['mobile','desktop']) for (let run=1;run<=3;run++) {
    const file = path.join(tmp,name+profile+run+'.json')
    // Each invocation starts a fresh Chrome profile, so every run is cold.
    execFileSync('lighthouse',[origin+route,...(profile==='desktop'?['--preset=desktop']:[]),
      '--chrome-flags=--headless=new --enable-unsafe-swiftshader','--only-categories=performance,accessibility',
      '--output=json','--output-path='+file,'--quiet'],{stdio:'inherit'})
    const d = JSON.parse(fs.readFileSync(file))
    if (d.runtimeError) throw Error(route+': '+d.runtimeError.message)
    const value = id => d.audits[id].numericValue
    rows.push([route,profile,run,Math.round(d.categories.performance.score*100),Math.round(d.categories.accessibility.score*100),
      Math.round(value('largest-contentful-paint')),value('cumulative-layout-shift').toFixed(4),
      Math.round(value('total-blocking-time')),value('total-byte-weight'),d.fetchTime,d.lighthouseVersion])
    csv('runs.csv',rows)
    console.log(route,profile,run)
  }
}

capture().then(audit).catch(e=>{console.error(e);process.exitCode=1})
