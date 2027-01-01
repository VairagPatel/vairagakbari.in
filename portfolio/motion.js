// Scroll reveals, once on entry. Nothing is hidden in advance, so content stays
// visible if this script fails or never runs.
const root = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const running = new Set()
const finish = () => running.forEach(animation => animation.finish())

// Touch browsers apply :active styles only when something listens for touches.
addEventListener('touchstart', () => {}, {passive:true})

// The 3D home moves its own sections on the scene's tick.
if (!document.body.matches('.home')) {
  const found = [...document.querySelectorAll('.steps>article,#evidence,.entries>article,.background,.study-section,' +
    'body.lab main>article,#gallery>article,a.card,main>article>section,#faq,.bio,.teaser li')]
  const seen = new WeakSet()
  const observer = new IntersectionObserver(entries => {
    let order = 0
    for (const {target, isIntersecting} of entries) {
      // Anything on screen at the first report was there on arrival.
      const arrived = !seen.has(target)
      seen.add(target)
      if (!isIntersecting) continue
      observer.unobserve(target)
      if (!arrived && !reduced.matches && root.dataset.still === undefined &&
          !document.hidden && !target.contains(document.activeElement)) reveal(target, order++)
    }
  })
  for (const element of found) if (!found.some(other => other !== element && other.contains(element))) observer.observe(element)
}

function reveal(element, order) {
  const token = name => getComputedStyle(root).getPropertyValue(name).trim()
  const animation = element.animate([{opacity:.2, translate:'0 20px'}, {opacity:1, translate:'0 0'}], {
    duration:parseFloat(token('--enter')), delay:Math.min(order, 3) * parseFloat(token('--stagger')),
    easing:token('--settle'), fill:'backwards'
  })
  running.add(animation)
  animation.onfinish = animation.oncancel = () => running.delete(animation)
}

addEventListener('focusin', event => {
  for (const animation of running) if (animation.effect.target.contains(event.target)) animation.finish()
})
document.addEventListener('visibilitychange', finish)
reduced.addEventListener('change', finish)
