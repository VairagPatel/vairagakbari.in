// Add the wide header's parts to every built page. They are in the HTML so nothing shifts on load.
const fs = require('node:fs')
const path = require('node:path')

const sections = [['Home','/home/'],['Work','/work/'],['Experience','/experience/'],['Lab','/lab/'],['Writing','/writing/']]
// Header links that still matter beside the site links.
const keep = /<a\b(?=[^>]*(?:class="download"|href="\/writing\/feed\.xml"|href="\/home\/#work">Skip to work))[^>]*>/g
// These headers are in the page flow. The others already float over it.
const inFlow = file => /^(lab|resume|life|writing)\/|^system-design/.test(file)

const addClass = (tag, names) => /\sclass="/.test(tag)
  ? tag.replace(/\sclass="/, ' class="' + names + ' ')
  : tag.replace(/^<\w+/, '$& class="' + names + '"')

function transform(html, file) {
  return html.replace(/<header>([\s\S]*?)<\/header>/, (_, inner) => {
    const current = href => file.startsWith(href.slice(1)) ? ' aria-current="page"' : ''
    const links = '<nav class="site-links wide-only" aria-label="Site">' +
      sections.map(([label, href]) => `<a href="${href}"${current(href)}>${label}</a>`).join('') + '</nav>'
    const search = inner.includes('nav-search') ? ''
      : '<button type="button" class="site-search wide-only at-end" aria-keyshortcuts="Control+k Meta+k"><span>Search</span> <kbd></kbd></button>'
    // The 3D home already has an Ask link.
    const ask = inner.includes('ask-link') ? '' : `<a class="site-ask wide-only at-end" href="/ask/"${current('/ask/')}>Ask Vairag ↗</a>`
    inner = inner
      // The logo is the first link or strong element.
      .replace(/<(a|strong)\b[^>]*>/, tag => addClass(tag, 'site-brand').replace('aria-label="VA. ', 'aria-label="Vairag Akbari · VA. '))
      .replace(keep, tag => addClass(tag, 'keep at-end'))
      .replace('class="nav-search"', 'class="nav-search at-end"')
      .replace('class="theme-toggle"', 'class="theme-toggle at-end"')
      .replace('class="ask-link"', 'class="ask-link at-end"')
      .replace('<details class="menu"', '<details class="menu at-end"')
      .replace('<summary>Menu</summary>', '<summary><span class="narrow-only">Menu</span><span class="wide-only">Sections</span></summary>')
    // Insert so that keyboard order matches the pill: links, page action, search, theme, Ask.
    // Narrow screens hide the new parts, so their order there does not change.
    const before = (text, pattern, part) => {
      const at = text.search(pattern)
      return at < 0 ? text + part : text.slice(0, at) + part + text.slice(at)
    }
    inner = before(inner, /<a class="keep|<label class="nav-search|<button type="button" class="theme-toggle/, links)
    inner = before(inner, /<button type="button" class="theme-toggle/, search)
    // The system design header keeps the toggle inside a wrapper. Ask goes after it.
    return `<header class="site-header${inFlow(file) ? ' in-flow' : ''}">${inner}${ask}</header>`
  })
}

// The site links put the content up to eleven Tab presses away, so each page gets a way past them.
function skip(html) {
  const main = html.match(/<main\b[^>]*>/)?.[0]
  if (!main || html.includes('class="skip"')) return html
  let id = main.match(/\sid="([^"]+)"/)?.[1]
  if (!id) {
    id = 'content'
    html = html.replace(main, main.replace('<main', '<main id="content"'))
  }
  return html.replace(/<body[^>]*>/, tag => tag + '<a class="skip" href="#' + id + '">Skip to content</a>')
}

module.exports = function install(output) {
  const css = fs.readFileSync(path.join(output, 'desktop-header.css'), 'utf8')
  for (const file of fs.readdirSync(output, {recursive:true}).filter(f => f.endsWith('.html'))) {
    const target = path.join(output, file)
    const html = fs.readFileSync(target, 'utf8')
    const header = transform(html, file.split(path.sep).join('/'))
    if (header === html) continue
    fs.writeFileSync(target, skip(header)
      .replace('</head>', () => '<style>' + css + '</style></head>')
      .replace('</body>', '<script type="module" src="/desktop-header.js"></script></body>'))
  }
}
module.exports.transform = transform
