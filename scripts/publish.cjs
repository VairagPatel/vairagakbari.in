// Netlify builds a fresh copy so the local preview needs no build or CDN.
const fs = require('node:fs')
const path = require('node:path')
const source = path.join(__dirname, '../portfolio')
const output = path.join(__dirname, '../site-output')
const css = fs.readFileSync(path.join(source, 'style.css'), 'utf8')

function publish(dir = '') {
  for (const entry of fs.readdirSync(path.join(source, dir), {withFileTypes:true})) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      publish(file)
      continue
    }
    const from = path.join(source, file)
    const to = path.join(output, file)
    fs.mkdirSync(path.dirname(to), {recursive:true})
    if (!file.endsWith('.html')) {
      fs.copyFileSync(from, to)
      continue
    }
    // Avoid a blocking round trip for the small shared stylesheet.
    let html = fs.readFileSync(from, 'utf8').replace(
      '<link rel="stylesheet" href="/style.css">', () => '<style>'+css+'</style>')
    if (file === 'life/index.html') {
      html = html.replace('<link rel="stylesheet" href="life.css">',
        () => '<style>'+fs.readFileSync(path.join(source,'life/life.css'),'utf8')+'</style>')
    }
    if (file === 'life/index.html' && process.env.NETLIFY === 'true') {
      // Use the image CDN only on Netlify. Keep the original JPEG for the lightbox.
      const photo = '/.netlify/images?url=/life/convocation-980.jpg&amp;fm=webp&amp;q=75&amp;w='
      // Avoid an extra high-latency request on phones. If the original changes,
      // use its current CDN version until the matching WebP is refreshed.
      const digest = require('node:crypto').createHash('sha256')
        .update(fs.readFileSync(path.join(source,'life/convocation-480.jpg'))).digest('hex')
      const small = digest === "870aa40301bd77aaeca9765cb3aab1db585449dd0a030a03b191532e6940ed86"
        ? 'data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'../content/convocation-480.webp'),'base64')
        : '/.netlify/images?url=/life/convocation-480.jpg&amp;fm=webp&amp;q=68&amp;w=480'
      html = html.replace('convocation-480.jpg 480w, convocation-980.jpg 980w',
        [540,720,980].map(w=>photo+w+' '+w+'w').join(', '))
        .replace(/<img src="convocation-480.jpg"[^>]+>/, img=>
          '<picture><source media="(max-width: 600px)" srcset="'+small+'">'+
          img.replace('<img ', '<img fetchpriority="high" ')+'</picture>')
        .replace('<img src="portrait-320.jpg"', '<img fetchpriority="low" src="portrait-320.jpg"')
        .replace('portrait-320.jpg 320w, portrait-640.jpg 640w',
          [240,320,540].map(w=>'/.netlify/images?url=/life/portrait-640.jpg&amp;fm=webp&amp;w='+w+' '+w+'w').join(', '))
    }
    if (file === 'experience/index.html') {
      const variants = [240,432,480,720,820].map(width =>
        '/.netlify/images?url=/profile.webp&amp;w='+width+'&amp;fm=webp '+width+'w')
      variants.push('/profile.webp 928w')
      html = html.replace('<img src="/profile.webp"',
        '<img src="/profile.webp" sizes="(max-width:740px) 240px, min(32.31vw, 410px)" srcset="'+variants.join(', ')+'"')
    }
    fs.writeFileSync(to, html)
  }
}
require("./repos.cjs").load().then(repos=>{
  publish()
  require("./writing.cjs")(output)
  const target=path.join(output,"work/index.html")
  fs.writeFileSync(target,fs.readFileSync(target,"utf8").replace("<!--gallery-->",()=>require("./gallery.cjs")(repos)))
  require("./palette/build.cjs").install(output)
  require("./metadata.cjs")(output)
})
