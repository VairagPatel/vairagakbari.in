// Loaded in <head> so a stored choice applies before first paint.
(() => {
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: light)')
  let chosen = null
  function read() {
    try {
      const value = localStorage.getItem('theme')
      chosen = value === 'light' || value === 'dark' ? value : null
    } catch {} // Storage can be blocked. The choice then lasts for this page.
  }
  const current = () => chosen || (system.matches ? 'light' : 'dark')
  function apply() {
    if (chosen) root.dataset.theme = chosen
    else delete root.dataset.theme
    for (const button of document.querySelectorAll('.theme-toggle')) button.setAttribute('aria-pressed', current() === 'dark')
  }
  read()
  apply()
  // Motion is skipped for deep links, Back, background tabs and keyboard use. Set before first paint.
  const still = () => { root.dataset.still = '' }
  if (location.hash || location.search || document.hidden ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') still()
  addEventListener('hashchange', still)
  addEventListener('keydown', event => { if (event.key === 'Tab') still() })
  document.addEventListener('DOMContentLoaded', apply)
  document.addEventListener('click', event => {
    if (!event.target.closest?.('.theme-toggle')) return
    chosen = current() === 'dark' ? 'light' : 'dark'
    try { localStorage.setItem('theme', chosen) } catch {}
    apply()
  })
  system.addEventListener('change', apply)
  // Other tabs, and pages restored by Back.
  addEventListener('storage', () => { chosen = null; read(); apply() })
  addEventListener('pageshow', event => { if (event.persisted) { read(); apply() } })
})()
