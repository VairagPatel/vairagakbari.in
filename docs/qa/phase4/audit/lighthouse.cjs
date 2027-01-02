// Cold Lighthouse runs on mobile and desktop for each representative template, alternating builds
// so a busy machine affects them alike. Needs lighthouse on PATH, CHROME_PATH and BUILDS as
// name=url pairs. Writes OUT (default lighthouse.csv) and prints medians.
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const builds=(process.env.BUILDS||'redesign=http://127.0.0.1:8101/').split(' ').map(b=>b.split(/=(.*)/).slice(0,2))
const out=process.env.OUT||'lighthouse.csv'
const runs=Number(process.env.RUNS||3)
const routes=process.env.ROUTES?process.env.ROUTES.split(' '):['/','/?tour=recruiter&step=1','/home/','/home/#contact',
  '/work/','/work/snapcart/','/work/compare/?left=rydex&right=snapcart','/lab/','/lab/rydex/','/lab/snapcart/','/lab/graph/',
  '/system-design.html','/ask/','/experience/','/resume/','/life/','/writing/','/writing/rydex-nearby-search/']
const profiles=(process.env.PROFILES||'mobile desktop').split(' ')
const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'lh-')),'r.json')
const rows=[['Build','Route','Profile','Run','Performance','Accessibility','Best practices','LCP ms','CLS','TBT ms','Total KB','LCP element','UTC','Lighthouse']]
for(let run=1;run<=runs;run++) for(const profile of profiles) for(const route of routes) for(const [name,origin] of builds){
  execFileSync('lighthouse',[new URL(route,origin).href,...(profile==='desktop'?['--preset=desktop']:[]),
    '--chrome-flags=--headless=new --enable-unsafe-swiftshader','--only-categories=performance,accessibility,best-practices',
    '--blocked-url-patterns=*/.netlify/scripts/cdp*','--output=json','--output-path='+file,'--quiet'],{stdio:'inherit'})
  const d=JSON.parse(fs.readFileSync(file))
  if(d.runtimeError){console.error(route,profile,name,d.runtimeError.message);continue}
  const value=id=>d.audits[id].numericValue,score=id=>Math.round(d.categories[id].score*100)
  const node=JSON.stringify(d.audits['lcp-breakdown-insight']?.details||{}).match(/"selector":"([^"]*)"/)
  rows.push([name,route,profile,run,score('performance'),score('accessibility'),score('best-practices'),
    Math.round(value('largest-contentful-paint')),value('cumulative-layout-shift').toFixed(4),Math.round(value('total-blocking-time')),
    Math.round(value('total-byte-weight')/1024),node?'"'+node[1]+'"':'',d.fetchTime,d.lighthouseVersion])
  fs.writeFileSync(out,rows.map(r=>r.join(',')).join('\n')+'\n')
  console.log(run,profile,route,name)
}
const middle=list=>list.map(Number).sort((a,b)=>a-b)[list.length>>1]
const data=rows.slice(1)
console.log('\nroute | profile | build | perf | a11y min | LCP median (max) | CLS | TBT')
for(const route of routes) for(const profile of profiles) for(const [name] of builds){
  const set=data.filter(r=>r[0]===name&&r[1]===route&&r[2]===profile),col=i=>set.map(r=>r[i])
  if(set.length) console.log([route,profile,name,middle(col(4)),Math.min(...col(5)),middle(col(7))+' ('+Math.max(...col(7))+')',middle(col(8)),middle(col(9))].join(' | '))
}
