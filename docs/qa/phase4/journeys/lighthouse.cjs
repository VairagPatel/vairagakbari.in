// Three cold runs per page, alternating base and this branch so drift affects both alike.
// Needs lighthouse 13.9.1 on PATH, the base served on port 8081 and this branch on port 8080,
// or BASE_PORT and BRANCH_PORT.
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(),'lh-')),'run.json')
const builds = [['base',process.env.BASE_PORT||8081],['journeys',process.env.BRANCH_PORT||8080]]
const pages = [['/','mobile'],['/?tour=recruiter&step=2','mobile'],['/?tour=recruiter&step=2','desktop'],
  ['/ask/','mobile'],['/ask/','desktop'],['/work/','mobile'],['/home/','mobile']]
const rows = ['build,page,profile,run,performance,accessibility,lcp_ms,cls,tbt_ms']
for (const [route,profile] of pages) for (let run=1;run<=3;run++) for (const [build,port] of builds) {
  execFileSync('lighthouse',['http://127.0.0.1:'+port+route,...(profile==='desktop'?['--preset=desktop']:[]),
    '--chrome-flags=--headless=new --enable-unsafe-swiftshader','--only-categories=performance,accessibility',
    '--output=json','--output-path='+file,'--quiet'])
  const d = JSON.parse(fs.readFileSync(file)), value = id => d.audits[id].numericValue
  rows.push([build,route,profile,run,d.categories.performance.score*100,d.categories.accessibility.score*100,
    Math.round(value('largest-contentful-paint')),value('cumulative-layout-shift').toFixed(4),
    Math.round(value('total-blocking-time'))].join(','))
  fs.writeFileSync(path.join(__dirname,'lighthouse.csv'),rows.join('\n')+'\n')
}
