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
  assert.ok(read('home/index.html').includes('<script src="/start.js"></script>'))
  assert.match(read('start.js'), /import\('\/scene.js'\)/)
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
  assert.equal(urls.length,10)
  for(const [,url] of urls){
    const path = new URL(url).pathname.slice(1)
    const page = read(path.endsWith('.html') ? path : path+'index.html')
    assert.ok(page.includes('rel="canonical" href="'+url+'"'))
    assert.ok(page.includes('property="og:image" content="https://vairagakbari.in/profile.webp"'))
  }
})
test('Netlify output includes styles, portrait variants and unchanged routes', () => {
  require('node:child_process').execFileSync(process.execPath, ['scripts/publish.cjs'])
  const deployed = file => fs.readFileSync('site-output/'+file, 'utf8')
  for (const [,url] of read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)) {
    const path = new URL(url).pathname.slice(1)
    const html = deployed(path.endsWith('.html') ? path : path+'index.html')
    assert.ok(html.includes('<style>'))
    assert.ok(!html.includes('href="/style.css"'))
  }
  assert.ok(deployed('sitemap.xml').startsWith(read('sitemap.xml').split('</urlset>')[0]))
  const bio = deployed('experience/index.html')
  assert.match(bio, /srcset="[^"]*432w/)
  assert.match(bio, /src="\/profile.webp"/)
  assert.match(bio, /fetchpriority="high"/)
  for(const file of ['_redirects','scene.js','world.js','vendor/three.js','robots.txt']){
    assert.equal(deployed(file),read(file))
  }
})
test('About keeps a semantic portrait and links to three sections', () => {
  const about = read('home/index.html').split('<section id="about"')[1].split('</section>')[0]
  assert.match(about, /<img class="portrait" src="\/profile.webp" width="928" height="1152" alt="Vairag Akbari/)
  for (const id of ['experience','work','contact']) assert.ok(about.includes('href="#'+id+'"'))
  assert.match(read('scene.js'), /import .*portrait.js/)
})
test('experience timeline keeps six public milestones readable without scripts', () => {
  const page=read('experience/index.html')
  const milestones=[...page.matchAll(/<article id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)]
  assert.deepEqual(milestones.map(m=>m[1]),['inventory','stations','routing','quality','rollout','search'])
  for(const [,id,story] of milestones){
    assert.match(story,/<time datetime="2026-/,id)
    assert.match(story,/<h2>/,id)
  }
  assert.ok(page.includes('href="/system-design.html"'))
  assert.doesNotMatch(page.split('<body')[1],/ELU-\d+|docs\.google\.com|\b[a-f0-9]{7,40}\b/i)
  assert.ok(read('timeline.js').includes('prefers-reduced-motion'))
})
