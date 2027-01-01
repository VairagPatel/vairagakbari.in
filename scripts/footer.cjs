// Add the shared footer to every built page. It is plain HTML, so its links work without scripts.
const fs = require('node:fs')
const path = require('node:path')

// Label and address for the directory. Each page must be in the sitemap.
const links = [
  ['Projects', '/work/'], ['Writing', '/writing/'], ['Engineering Lab', '/lab/'],
  ['Résumé', '/resume/'], ['Experience', '/experience/'], ['System design', '/system-design.html'],
  ['Ask Vairag', '/ask/'], ['Campus gallery', '/life/'], ['3D portfolio', '/home/']
]
// The three landmarks in the drawing: class, name and case study.
const projects = [
  ['rydex', 'Rydex rides', '/work/rydex/'],
  ['snapcart', 'SnapCart delivery', '/work/snapcart/'],
  ['graph', 'SAP Graph Explorer', '/work/graph/']
]
// Screens people operate get the shorter footer without the invitation.
const compact = /^(home|lab|ask)\/|^life\/|^system-design\.html$|^work\/compare\//

function art(theme) {
  return `<picture class="city-${theme}">` +
    `<source media="(max-width:700px)" srcset="/city/city-${theme}-narrow.svg" width="360" height="128">` +
    `<img src="/city/city-${theme}.svg" width="640" height="128" alt="" loading="lazy" decoding="async"></picture>`
}

function footer(contact, small) {
  const words = small ? '' : `<div class="city-words">
<h2>Let’s build something <span class="accent">that arrives.</span></h2>
<p class="city-actions"><a href="mailto:${contact.email}">Get in touch →</a><a href="/resume/">View résumé ↗</a></p>
</div>`
  return `<footer class="city-footer${small ? ' compact' : ''}">
<div class="city-inner">${words}
<div class="city-directory">
<div class="city-id"><strong>Vairag Akbari</strong><span>AI Software Engineer · Bengaluru</span>
<a href="mailto:${contact.email}">${contact.email}</a>
<div class="city-social"><a href="${contact.github}">GitHub ↗</a><a href="${contact.linkedin}">LinkedIn ↗</a></div></div>
<nav aria-label="Footer directory"><ul>${links.map(([label, href]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul></nav>
<a class="city-top" href="#top">Back to top ↑</a>
</div></div>
<div class="city-projects"><span id="city-projects">In the city</span>
<ul aria-labelledby="city-projects">${projects.map(([, name, href]) => `<li><a href="${href}">${name}</a></li>`).join('')}</ul>
<button type="button" class="city-replay" hidden>Replay animation</button></div>
<div class="city-scene">
<div class="city-art" aria-hidden="true">${art('day')}${art('night')}</div>
<div class="city-marks"><div class="city-stage">${projects.map(([id, name, href]) => `<a class="city-mark ${id}" href="${href}" aria-label="${name}"><span aria-hidden="true">${name}</span></a>`).join('')}</div></div>
</div>
</footer>`
}

module.exports = function install(output) {
  const read = file => fs.readFileSync(path.join(output, file), 'utf8')
  const sitemap = read('sitemap.xml')
  for (const [, href] of [...links, ...projects.map(([, name, href]) => [name, href])]) {
    if (!sitemap.includes('<loc>https://vairagakbari.in' + href + '</loc>')) throw Error('Missing footer target ' + href)
  }
  // Addresses come from the contact scene, so there is one place to change them.
  const home = read('home/index.html')
  const find = pattern => {
    const match = home.match(pattern)
    if (!match) throw Error('Missing contact detail ' + pattern)
    return match[1]
  }
  const contact = {
    email:find(/href="mailto:([^"]+)"/),
    github:find(/href="(https:\/\/github\.com\/[\w-]+)"/),
    linkedin:find(/href="(https:\/\/www\.linkedin\.com\/in\/[^"]+)"/)
  }
  const css = read('city/footer.css')
  for (const file of fs.readdirSync(output, {recursive:true}).filter(f => f.endsWith('.html'))) {
    const name = file.split(path.sep).join('/')
    if (name === 'share-preview.html') continue
    // The shared footer replaces the two short link rows these pages had.
    let html = name === 'life/index.html' || name === 'system-design.html'
      ? read(file).replace(/<footer>[\s\S]*?<\/footer>/, '') : read(file)
    if (!html.includes('id="top"')) html = html.replace('<html', '<html id="top"')
    html = html.replace('</head>', () => '<style>' + css + '</style><script type="module" src="/city/footer.js"></script></head>')
    // The first one: the landing page keeps a second main inside its tour template.
    const end = html.indexOf('</main>') + '</main>'.length
    html = html.slice(0, end) + footer(contact, compact.test(name)) + html.slice(end)
    fs.writeFileSync(path.join(output, file), html)
  }
}
