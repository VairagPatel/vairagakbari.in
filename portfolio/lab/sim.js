// Decorative motion stays out of the way of a simulation (#75).
// <html data-sim> is set while a simulation that has been used is on screen.
// On screen means at least half of it, or of a window it is taller than: a strip left above
// the footer does not count.
const root = document.documentElement
const shown = new Set()
// An address with a preset opens the simulation already in a chosen state.
let used = Boolean(location.search)

function update() {
  const active = used && shown.size > 0
  root.toggleAttribute('data-sim', active)
  // The shared motion layer reads this to skip entrances and scroll reveals.
  if (active) root.dataset.still = ''
}

const observer = new IntersectionObserver(entries => {
  for (const {target, isIntersecting, intersectionRect, boundingClientRect} of entries) {
    const enough = isIntersecting && intersectionRect.height >= Math.min(boundingClientRect.height, innerHeight) / 2
    shown[enough ? 'add' : 'delete'](target)
  }
  update()
}, {threshold: Array.from({length: 41}, (_, i) => i / 40)})
for (const area of document.querySelectorAll('[data-simulation]')) {
  observer.observe(area)
  for (const type of ['click','change','keydown']) {
    area.addEventListener(type, () => { used = true; update() }, true)
  }
}

// The footer's Replay button (#71) is the visitor asking for that motion, so it is released.
document.addEventListener('click', event => {
  if (event.target.closest('.city-replay')) { used = false; update() }
})
