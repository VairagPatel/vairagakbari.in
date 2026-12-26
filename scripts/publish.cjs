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
