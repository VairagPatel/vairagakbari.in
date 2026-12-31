// /home/#contact has an intermittent slow LCP on main too, so repeat it, alternating builds.
// Needs lighthouse, BASE_URL (dark-only build) and PORTFOLIO_URL.
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const builds={base:process.env.BASE_URL,new:process.env.PORTFOLIO_URL}
const cases=[['base','dark'],['new','dark'],['new','light']]
const rows=[['Build','Theme','Run','LCP ms','TBT ms','LCP element']]
const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'lh-')),'r.json')
for(let run=1;run<=Number(process.env.RUNS||20);run++) for(const [build,theme] of cases){
  execFileSync('lighthouse',[new URL('home/#contact',builds[build]).href,
    '--chrome-flags=--headless=new --enable-unsafe-swiftshader --blink-settings=preferredColorScheme='+(theme==='dark'?0:1),
    '--only-categories=performance','--output=json','--output-path='+file,'--quiet'],{stdio:'inherit'})
  const d=JSON.parse(fs.readFileSync(file))
  const node=JSON.stringify(d.audits['lcp-breakdown-insight']?.details||{}).match(/"selector":"([^"]*)"/)
  rows.push([build,theme,run,Math.round(d.audits['largest-contentful-paint'].numericValue),
    Math.round(d.audits['total-blocking-time'].numericValue),node?'"'+node[1]+'"':''])
  fs.writeFileSync(path.join(__dirname,'lcp-contact.csv'),rows.map(r=>r.join(',')).join('\n')+'\n')
}
