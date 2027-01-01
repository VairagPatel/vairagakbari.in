// Turn the wide header into a pill after scrolling. Two thresholds stop jitter around one point.
const header = document.querySelector('.site-header')
let compact = false
function sync() {
  const next = scrollY > (compact ? 16 : 48)
  if (next === compact) return
  compact = next
  header?.classList.toggle('compact', compact)
}
addEventListener('scroll', sync, {passive:true})
addEventListener('pageshow', sync)
sync()
// Apply the first state without animating it.
requestAnimationFrame(() => requestAnimationFrame(() => header?.classList.add('header-ready')))
