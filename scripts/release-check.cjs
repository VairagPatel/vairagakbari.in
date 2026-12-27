// Check a production-context artifact without publishing it.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const path = require('node:path')
const root = path.resolve(__dirname, '../site-output')
const origin = 'https://vairagakbari.in'
const read = file => fs.readFileSync(path.join(root,file), 'utf8')
const files = fs.readdirSync(root,{recursive:true}).filter(f => {
  const stat = fs.lstatSync(path.join(root,f))
  assert(!stat.isSymbolicLink(), f)
  return stat.isFile()
})
const routes = new Set()
for (const file of files) {
  assert(!/(^|\/)(\.|distribution\/|drafts\/|node_modules\/)|\.(key|pem|map|log|md|bak|zip)$/i.test(file), file)
  assert(!['_headers','share-preview.html'].includes(file), 'Preview artifact in production: '+file)
  if (/\.(js|html|xml|css|txt)$/.test(file)) {
    assert(!/-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[\w]{36}|github_pat_\w{60}|AKIA[A-Z0-9]{16}|\/Users\/[^/]+\//.test(read(file)),file)
  }
  if (file.endsWith('.html')) routes.add('/'+file.replace(/index\.html$/,''))
}
const sitemap = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>{
  const url = new URL(m[1])
  assert.equal(url.origin, origin)
  return url.pathname
})
assert.equal(new Set(sitemap).size,sitemap.length)
assert.deepEqual(new Set(sitemap),new Set([...routes].filter(r=>r!='/404.html'&&r!='/work/compare/'&&!r.startsWith('/writing/topic/'))))
assert.match(read('work/compare/index.html'), /<meta name="robots" content="noindex, follow">/)
assert(!/^Disallow:\s*\/\s*$/m.test(read('robots.txt')))
const redirects = read('_redirects').trim().split('\n').map(line=>line.trim().split(/\s+/))
const external = new Set()
function check(url,source) {
  if (url.origin!==origin) {
    if (url.href.startsWith("data:image/")) return
    if (url.protocol==='https:') external.add(url.href)
    else assert(['mailto:','tel:'].includes(url.protocol),source+' '+url.protocol)
    return
  }
  const file = url.pathname.slice(1)+(url.pathname.endsWith('/')?'index.html':'')
  assert(files.includes(file)||redirects.some(([from])=>from===url.pathname),source+' → '+url.pathname)
  if(url.hash && file.endsWith('.html') && files.includes(file)) {
    assert(read(file).includes('id="'+decodeURIComponent(url.hash.slice(1))+'"'),source+' → '+url.href)
  }
}
for (const route of routes) {
  const html = read(route+(route.endsWith('/')?'index.html':''))
  if (sitemap.includes(route)) {
    assert(html.includes('rel="canonical" href="'+origin+route+'"'),route)
    assert(!html.includes('noindex'),route)
  }
  for(const [,href] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) check(new URL(href,origin+route),route)
}
for(const [from,to] of redirects) check(new URL(to,origin),from)
console.log(files.length,'files,',routes.size,'HTML pages,',sitemap.length,'sitemap entries,',external.size,'external destinations')
if(process.argv.includes('--external')) console.log([...external].join('\n'))
