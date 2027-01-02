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
  assert.equal(urls.length,15)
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
test('every label sits on an element that screen readers can name', () => {
  // A label on a role-less div, span, p, pre or code is ignored. Reads the build made just above.
  for(const file of fs.readdirSync('site-output',{recursive:true}).filter(f=>f.endsWith('.html'))){
    const html=fs.readFileSync('site-output/'+file,'utf8')
    for(const [tag] of html.matchAll(/<(?:div|span|p|pre|code)\b[^>]*\saria-label(?:ledby)?="[^>]*>/g))
      assert.match(tag,/\srole="/,file+': '+tag)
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
test('shared command index follows deployed navigation and public project links',()=>{
  const readPage=file=>fs.readFileSync('site-output/'+file,'utf8')
  const actions=require('./scripts/palette/build.cjs').index(readPage)
  const command=name=>actions.find(item=>item.command===name).url
  for(const name of ['skills','contact','about','experience']){
    assert.equal(command(name),'/home/#'+name)
    assert.ok(readPage('home/index.html').includes('id="'+name+'"'))
  }
  assert.equal(command('projects'),'/work/')
  assert.ok(readPage('home/index.html').includes('href="'+command('projects')+'"'))
  assert.equal(command('pdf'),'/resume/Vairag-Akbari-Resume.pdf')
  for(const action of actions){
    if(action.url.startsWith('https://github.com/VairagPatel/')){
      assert.ok(readPage('work/index.html').includes('href="'+action.url+'"'))
    }else{
      const route=new URL(action.url,'https://vairagakbari.in').pathname
      assert.ok(route.startsWith('/')&&!route.startsWith('//'))
      const file='site-output'+route+(route.endsWith('/')?'index.html':'')
      assert.ok(fs.existsSync(file),file)
      if(file.endsWith('.html')) assert.ok(fs.readFileSync(file,'utf8').includes('src="/commands.js"'))
    }
  }
})
test('contact routes use public profile destinations and preserve the final section',()=>{
  const {contact,social}=require('./config/site.json')
  const home=read('home/index.html')
  const section=home.split('<section id="contact"')[1].split('</section>')[0]
  assert.match(read('_redirects'),/^\/contact\/\s+\/home\/#contact\s+301/m)
  for(const href of ['mailto:'+contact.email,social.github,social.linkedin,'/work/','#top']){
    assert.ok(section.includes('href="'+href+'"'))
  }
  assert.ok(!section.includes(contact.phone))
  for(const route of ['work/','work/snapcart/','work/rydex/','work/graph/']){
    assert.ok(read(route+'index.html').includes('href="/contact/"'))
  }
})
test('public metadata matches every published route and excludes preview output',()=>{
  const read=file=>fs.readFileSync('site-output/'+file,'utf8')
  const titles=new Set(),descriptions=new Set(),images=new Set()
  const urls=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
  for(const url of urls){
    const route=new URL(url).pathname.slice(1)
    const html=read(route.endsWith('.html')?route:route+'index.html')
    assert.equal(html.match(/<title>/g).length,1)
    assert.ok(html.includes('rel="canonical" href="'+url+'"'))
    assert.match(html,/name="robots" content="index, follow/)
    titles.add(html.match(/<title>(.*?)<\/title>/)[1])
    descriptions.add(html.match(/name="description" content="([^"]+)"/)[1])
    const data=JSON.parse(html.match(/application\/ld\+json">(.*?)<\/script>/)[1])
    assert.equal(data.url,url)
    assert.equal(data.author.name,'Vairag Akbari')
    if(route.startsWith('work/')&&route!=='work/')assert.match(data.codeRepository,/github.com\/VairagPatel\//)
    if(data['@type']==='Article') assert.ok(Date.parse(data.datePublished))
    assert.ok(html.includes('property="og:image" content="'+data.image+'"'))
    const png=fs.readFileSync('site-output'+new URL(data.image).pathname)
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1200,630])
    images.add(data.image)
  }
  for(const set of [titles,descriptions,images]) assert.equal(set.size,urls.length)
  assert.ok(!fs.existsSync('site-output/share-preview.html'))
  assert.ok(!fs.existsSync('site-output/_headers'))
  assert.doesNotMatch(read('sitemap.xml'),/404|draft|share-preview|\/topic\//)
})

test('published examples share valid search, answer and evidence destinations',()=>{
  const readPage=file=>fs.readFileSync('site-output/'+file,'utf8')
  const actions=require('./scripts/palette/build.cjs').index(readPage).filter(item=>item.prompts)
  const faq=readPage('ask/index.html')
  const seen=new Set()
  for(const {command,url,prompts} of actions){
    const answer=faq.split('id="example-'+command+'"')[1].split('</details>')[0]
    assert.ok(answer.includes('href="'+url.replaceAll('&','&amp;')+'"'))
    for(const prompt of prompts){
      const key=prompt.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
      assert.ok(!seen.has(key),key)
      seen.add(key)
    }
    for(const [,href] of answer.matchAll(/href="([^"]+)"/g)){
      const {pathname,hash}=new URL(href,'https://vairagakbari.in')
      const target=readPage(pathname.slice(1)+'index.html')
      if(hash) assert.ok(target.includes('id="'+hash.slice(1)+'"'),href)
    }
  }
  assert.equal(actions.length,11)
  const withoutExtras=file=>['index.html','work/index.html'].includes(file)?'':readPage(file)
  const filtered=require('./scripts/palette/examples.cjs').examples(withoutExtras,[])
  assert.deepEqual(filtered,[])
})
test('search results and Ask answers share destinations and cite reviewed evidence',()=>{
  const {index,destinations}=require('./scripts/palette/build.cjs')
  const readPage=file=>fs.readFileSync('site-output/'+file,'utf8')
  const actions=index(readPage)
  const names=new Map(destinations)
  for(const action of actions) assert.ok(names.has(action.group),action.label+' has no destination')
  const faq=readPage('ask/index.html')
  const answers=id=>faq.split('<div class="group" id="faq-'+id+'">')[1].split('<div class="group"')[0]
  // Ask lists its groups in the same order as search, under the same names.
  const listed=[...faq.matchAll(/<div class="group" id="faq-([a-z]+)">\s*<div class="group-head"><h3>([^<]+)<\/h3>/g)]
  assert.deepEqual(listed.map(([,id,name])=>[id,name]),destinations.filter(([id])=>listed.some(row=>row[1]===id)))
  for(const {id,caseStudy} of JSON.parse(readPage('work/evidence.json'))){
    const mine=actions.filter(action=>action.group===id)
    assert.ok(mine.some(action=>action.kind==='Evidence'&&action.url===caseStudy),id+' evidence')
    assert.ok(mine.some(action=>action.kind==='Scenario'),id+' live example')
    assert.ok(answers(id).includes('href="'+caseStudy+'"'),id+' answers cite evidence')
  }
  for(const {command,group,prompts} of actions.filter(action=>action.prompts)){
    assert.ok(answers(group).includes('id="example-'+command+'"'),command+' is grouped with '+group)
  }
})
