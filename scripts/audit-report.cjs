// Summarize Lighthouse JSON from audit.sh. Fail on missing runs or threshold breaches.
const fs = require('node:fs')
const path = require('node:path')
const directory = process.argv[2]
const median = values => values.sort((a,b)=>a-b)[Math.floor(values.length/2)]
const pages = fs.readdirSync('site-output',{recursive:true})
  .filter(f=>f.endsWith('.html') && f!=='share-preview.html').sort()
console.log('| Route | Profile | Runs | Performance | Accessibility (min) | LCP (s) | CLS | TBT (ms) |')
console.log('|---|---|---:|---:|---:|---:|---:|---:|')
pages.push('home/?architecture=snapcart#work')
for (const page of pages) {
  const route = '/'+page.replace(/index\.html$/,'')
  const name = route.includes("?architecture") ? "architecture" : route.slice(1).replace(/\/$/,'').replaceAll('/','-') || 'landing'
  const count = ['/','/home/','/experience/','/life/'].includes(route)||name==='architecture'||route.startsWith('/lab/')&&route!=='/lab/'?3:1
  for (const mode of ['mobile','desktop']) {
    const runs = Array.from({length:count},(_,i)=>{
      const file = path.join(directory,name+'-'+mode+'-'+(i+1)+'.json')
      const data = JSON.parse(fs.readFileSync(file))
      if (data.runtimeError || new URL(data.finalDisplayedUrl).pathname!==new URL(route,"https://example.org").pathname ||
          (name==="architecture" && !data.finalDisplayedUrl.endsWith(route)) ||
          data.configSettings.formFactor!==mode) throw Error('Invalid run: '+file)
      return data
    })
    const metric = id => median(runs.map(r=>r.audits[id].numericValue))
    const perf = Math.round(100*median(runs.map(r=>r.categories.performance.score)))
    const a11y = Math.round(100*Math.min(...runs.map(r=>r.categories.accessibility.score)))
    const lcp = metric('largest-contentful-paint')/1000
    const cls = metric('cumulative-layout-shift')
    if (lcp>2.5 || cls>0.1 || a11y<100) process.exitCode=1
    console.log('|', [route,mode,count,perf,a11y,lcp.toFixed(2),cls.toFixed(3),Math.round(metric('total-blocking-time'))].join(' | '),'|')
  }
}
