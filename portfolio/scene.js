const stage = document.querySelector('.stage')
const button = stage.querySelector('button')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function setPaused(paused) {
  stage.classList.toggle('paused', paused)
  button.textContent = paused ? 'Play motion' : 'Pause motion'
  if (paused) stage.style.removeProperty('--tilt')
}
setPaused(reduced.matches)
button.hidden = false
button.onclick = () => setPaused(!stage.classList.contains('paused'))
reduced.addEventListener('change', () => setPaused(reduced.matches))
stage.onpointermove = event => {
  if (event.pointerType !== 'mouse' || stage.classList.contains('paused')) return
  const box = stage.getBoundingClientRect()
  stage.style.setProperty('--tilt', ((event.clientX - box.left) / box.width - .5) * 60 + 'deg')
}
stage.onpointerleave = () => stage.style.removeProperty('--tilt')
