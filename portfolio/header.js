// The compact floating header and menu for phones and tablets. It is built only at those widths,
// so wide pages are unchanged, and menu links exist only while the menu is open.
(() => {
  const header = document.querySelector('body > header')
  if (!header) return // Tour pages replace the body.
  const compact = matchMedia('(max-width: 1199px)')
  const places = [['Home','/home/'],['Work','/work/'],['Experience','/experience/'],['Lab','/lab/'],
    ['Writing','/writing/'],['Ask Vairag','/ask/'],['Résumé','/resume/'],['Contact','/home/#contact']]
  const tours = [['Recruiter tour','/?tour=recruiter&step=1'],['Engineering tour','/?tour=engineering&step=1']]
  const home = document.body.classList.contains('home')
  const entry = document.body.classList.contains('entry')
  let bar, toggle, menu, scrim, watcher, blocked = []

  const element = (tag, props) => Object.assign(document.createElement(tag), props)
  function items(links) {
    return links.map(source => {
      const copy = source.cloneNode(true)
      copy.removeAttribute('class')
      const item = element('li')
      item.append(copy)
      return item
    })
  }
  const anchors = list => list.map(([label, href]) => {
    const a = element('a', {textContent:label})
    a.setAttribute('href', href)
    if (href === '/' + location.pathname.split('/')[1] + '/') a.setAttribute('aria-current', 'page')
    return a
  })
  function group(label, links) {
    const box = element('div')
    const list = element('ul', {className:'chips'})
    list.append(...items(links))
    box.append(element('div', {className:'group-label', textContent:label}), list)
    return box
  }
  // The home lists its sections and tours. Other pages keep their own header links.
  function fill() {
    const search = element('button', {type:'button', className:'menu-search', textContent:'Search portfolio'})
    search.dataset.search = ''
    search.setAttribute('aria-haspopup', 'dialog')
    const list = element('ul', {className:'places'})
    const destinations = anchors(places)
    list.append(...items(destinations))
    const sections = [...document.querySelectorAll('.menu nav a')]
    const listed = new Set(destinations.map(a => a.href))
    // The wide header's own site links and Ask are already in the menu.
    const headerLinks = [...header.querySelectorAll('a')].filter(a => !a.closest('.wide-only'))
    // The first header link is the logo, except on the landing page where the logo is not a link.
    const own = home ? sections.filter(a => a.getAttribute('href').startsWith('#'))
      : (entry ? headerLinks : headerLinks.slice(1)).filter(a => !listed.has(a.href))
    const live = sections.filter(a => a.search.includes('tour='))
    menu.replaceChildren(search, list, ...(own.length ? [group('On this page', own)] : []),
      group('Tours', live.length ? live : anchors(tours)))
  }
  function open() {
    if (document.querySelector('dialog[open]')) return
    fill()
    menu.hidden = scrim.hidden = false
    menu.scrollTop = 0
    document.documentElement.classList.add('menu-open')
    toggle.textContent = 'Close'
    toggle.setAttribute('aria-expanded', 'true')
    blocked = [...document.body.children].filter(el => el !== bar && !el.inert)
    for (const el of blocked) el.inert = true
    // Android's Back gesture closes the menu where CloseWatcher exists.
    if ('CloseWatcher' in window) {
      watcher = new CloseWatcher()
      watcher.onclose = () => close()
    }
  }
  function close(restore = true) {
    if (!bar || menu.hidden) return
    const inside = bar.contains(document.activeElement)
    menu.hidden = scrim.hidden = true
    menu.replaceChildren()
    document.documentElement.classList.remove('menu-open')
    toggle.textContent = 'Menu'
    toggle.setAttribute('aria-expanded', 'false')
    for (const el of blocked) el.inert = false
    blocked = []
    watcher?.destroy()
    watcher = null
    if (restore && (inside || document.activeElement === document.body)) toggle.focus({preventScroll:true})
  }

  function build() {
    bar = element('div', {id:'site-bar'})
    // A landmark, so the logo and buttons are not loose page content.
    bar.setAttribute('role', 'navigation')
    bar.setAttribute('aria-label', 'Site')
    const logo = home || entry ? ['/', 'VA. Portfolio entrance'] : ['/home/', 'VA. Portfolio home']
    bar.innerHTML = '<div class="scrim" hidden></div><div class="bar-pill">' +
      `<a class="bar-logo" href="${logo[0]}" aria-label="${logo[1]}">VA<span>.</span></a>` +
      '<button type="button" class="bar-search" data-search aria-label="Search portfolio" aria-haspopup="dialog">' +
      '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button>' +
      '<button type="button" class="theme-toggle" aria-label="Dark theme"></button>' +
      '<button type="button" class="bar-menu" aria-expanded="false" aria-controls="site-menu">Menu</button></div>' +
      '<div id="site-menu" role="navigation" aria-label="Site menu" hidden></div>'
    header.before(bar)
    toggle = bar.querySelector('.bar-menu')
    menu = bar.querySelector('#site-menu')
    scrim = bar.querySelector('.scrim')
    bar.querySelector('.theme-toggle').setAttribute('aria-pressed',
      (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')) === 'dark')
    toggle.addEventListener('click', () => menu.hidden ? open() : close())
    scrim.addEventListener('click', () => close())
    // The search panel listens for these buttons too. Close first so only one overlay is open.
    bar.addEventListener('click', event => {
      if (event.target.closest('[data-search]')) close()
    })
    menu.addEventListener('click', event => {
      const chosen = event.target.closest('a')
      if (!chosen) return
      const {pathname, search, hash} = chosen
      close(false)
      if (hash && pathname === location.pathname && search === location.search)
        document.getElementById(hash.slice(1))?.focus({preventScroll:true})
    })
  }

  if (compact.matches) build()
  compact.addEventListener('change', () => {
    if (compact.matches && !bar) build()
    else close(false)
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu && !menu.hidden) { event.preventDefault(); close() }
  })
  document.addEventListener('site:overlay', () => close())
  addEventListener('popstate', () => close(false))
  addEventListener('pageshow', () => close(false))
})()
