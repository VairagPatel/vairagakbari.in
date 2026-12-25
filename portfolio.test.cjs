const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const read = file => fs.readFileSync('portfolio/' + file, 'utf8')
test('preview excludes legacy site trees', () => {
  for (const name of ['dist', 'engineering-portfolio-v1'])
    assert.equal(fs.existsSync('portfolio/' + name), false)
})
test('entrance links to a separate home with working anchors', () => {
  const entry = read('index.html'), home = read('home/index.html')
  assert.match(entry, /href="\/home\/"/)
  assert.notEqual(entry, home)
  for (const [,id] of (entry + home).matchAll(/href="[^"]*#([^"]+)"/g))
    assert.ok(home.includes('id="' + id + '"'))
})
test('the homepage includes its local 3D module and static fallback', () => {
  assert.match(read('home/index.html'), /import\('\/scene.js'\)/)
  assert.match(read('scene.js'), /vendor\/three.js/)
  assert.match(read('style.css'), /url\(\/knot.webp\)/)
  assert.ok(fs.statSync('portfolio/knot.webp').size > 10000)
  assert.ok(fs.existsSync('portfolio/vendor/three.js'))
})
test('featured projects link to case studies and their own repositories', () => {
  const home = read('home/index.html')
  for (const [slug,repo] of Object.entries({snapcart:'snapcart',rydex:'Rydex',graph:'context-graph-system'})) {
    assert.ok(home.includes('href="/work/'+slug+'/"'))
    const page = read('work/'+slug+'/index.html')
    assert.ok(page.includes('href="https://github.com/VairagPatel/'+repo+'"'))
    assert.ok(page.includes('href="/home/#work"'))
  }
  assert.ok(home.includes('href="/experience/"'))
  assert.ok(read('experience/index.html').includes('mailto:'+require('./config/site.json').contact.email))
  assert.ok(fs.existsSync('portfolio/profile.webp'))
})
test('production sitemap points to published pages with matching canonical URLs', () => {
  const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)]
  assert.equal(urls.length,7)
  for(const [,url] of urls){
    const path = new URL(url).pathname.slice(1)
    const page = read(path.endsWith('.html') ? path : path+'index.html')
    assert.ok(page.includes('rel="canonical" href="'+url+'"'))
    assert.ok(page.includes('property="og:image" content="https://vairagakbari.in/profile.webp"'))
  }
})
