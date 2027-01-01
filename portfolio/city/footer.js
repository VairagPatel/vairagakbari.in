// Animates the footer city: a Rydex ride, a SnapCart delivery and the Graph Explorer office.
// The picture stays a still image until it is on screen. Then an inline copy of the same drawing
// plays once, and again only from the Replay button. There are no timers or frame loops.
const footer = document.querySelector('footer.city-footer')
if (footer) animate(footer)

function animate(footer) {
  const root = document.documentElement
  const scene = footer.querySelector('.city-scene'), art = scene.querySelector('.city-art')
  const replay = footer.querySelector('.city-replay')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const narrow = matchMedia('(max-width:700px)')
  const LENGTH = 6000
  let svg = null, drawn = '', loading = '', visible = false, animations = []

  // The picture the current theme shows, and the file it uses at this width.
  function wanted() {
    const picture = [...art.querySelectorAll('picture')].find(p => getComputedStyle(p).display !== 'none')
    if (!picture) return {}
    const img = picture.querySelector('img')
    return {img, url:narrow.matches ? picture.querySelector('source').getAttribute('srcset') : img.getAttribute('src')}
  }

  function update() {
    replay.hidden = reduced.matches
    if (reduced.matches) return still()
    const {img, url} = wanted()
    // A copy in the wrong palette or width gives way to the picture until the right one arrives.
    scene.classList.toggle('live', !!svg && drawn === url)
    const active = visible && !document.hidden
    for (const animation of animations) {
      if (!active && animation.playState === 'running') animation.pause()
      if (active && animation.playState === 'paused') animation.play()
    }
    if (active && url && url !== drawn && url !== loading) load(img, url)
  }

  async function load(img, url) {
    loading = url
    try {
      // The picture loads first, so the copy comes from the cache it has just filled.
      await img.decode()
      const response = await fetch(url, {cache:'force-cache'})
      if (!response.ok) return
      const next = new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement
      if (loading === url && !reduced.matches) draw(document.importNode(next, true), url)
    } catch {
      return // The still picture remains. The next visit to the footer tries again.
    } finally {
      if (loading === url) loading = ''
    }
    update()
  }

  function draw(next, url) {
    for (const group of next.querySelectorAll('g[id]')) {
      group.dataset.part = group.id
      group.removeAttribute('id')
    }
    drawn = url
    if (!svg) {
      svg = next
      art.append(svg)
      animations = choreograph()
      return
    }
    // Swap the pixels inside the same groups, so a running sequence carries on in the new palette.
    const resized = svg.getAttribute('viewBox') !== next.getAttribute('viewBox')
    for (const group of svg.querySelectorAll('g[data-part]')) {
      group.replaceChildren(...next.querySelector(`[data-part="${group.dataset.part}"]`).childNodes)
    }
    if (!resized) return
    // Distances differ between the wide and phone drawings.
    svg.setAttribute('viewBox', next.getAttribute('viewBox'))
    const times = animations.map(a => [a.currentTime, a.playState])
    animations.forEach(a => a.cancel())
    animations = choreograph()
    animations.forEach((animation, i) => {
      const [time, state] = times[i]
      animation.currentTime = state === 'finished' ? LENGTH : time
      if (state === 'paused') animation.pause()
    })
  }

  // Every part ends where it starts, so a finished scene matches the still picture.
  function choreograph() {
    const width = svg.viewBox.baseVal.width
    const phone = width === 360
    const part = name => svg.querySelector(`[data-part="${name}"]`)
    const run = (name, frames) => part(name).animate(frames, {duration:LENGTH})
    // From beside the shop to the office door, matching the positions in scripts/skyline.cjs.
    const trip = phone ? 96 : 274
    const at = (offset, x, way = 1, easing = 'linear') => ({offset, transform:`translateX(${x}px) scaleX(${way})`, easing})
    const courier = run('scooter', [
      at(0, 0), at(.05, 0, 1, 'ease-in-out'), at(.42, trip), at(.5, trip), at(.5, trip, -1, 'ease-in-out'),
      at(.92, 0, -1), at(.92, 0), at(1, 0)
    ])
    // The car leaves to the right and comes back to its pickup from the left.
    const car = run('ride', [
      at(0, 0), at(.12, 0, 1, 'ease-in'), at(.5, width), at(.5, -width, 1, 'ease-out'), at(.9, 0), at(1, 0)
    ])
    const lights = ['node-1', 'link-1', 'node-2', 'link-2', 'node-3', 'link-3', 'node-4'].map((name, i) => {
      const on = .12 + i * .11
      return run(name, [{offset:0, opacity:0}, {offset:on, opacity:0}, {offset:on, opacity:1}, {offset:1, opacity:1}])
    })
    return [courier, car, ...lights]
  }

  // Reduced motion: the plain picture, with nothing fetched or running.
  function still() {
    animations.forEach(a => a.cancel())
    animations = []
    svg?.remove()
    svg = null
    drawn = loading = ''
    scene.classList.remove('live')
  }

  replay.addEventListener('click', () => {
    for (const animation of animations) {
      animation.currentTime = 0
      animation.pause()
    }
    // If the drawing is off screen, bringing it into view starts it.
    art.scrollIntoView({block:'nearest'})
    update()
  })
  new IntersectionObserver(entries => {
    visible = entries.at(-1).intersectionRatio >= .5
    update()
  }, {threshold:[0, .5]}).observe(art)
  new MutationObserver(update).observe(root, {attributes:true, attributeFilter:['data-theme']})
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', update)
  narrow.addEventListener('change', update)
  reduced.addEventListener('change', update)
  document.addEventListener('visibilitychange', update)
  update()
}
