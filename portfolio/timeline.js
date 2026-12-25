const entries = [...document.querySelectorAll('.entries article')]
const rack = document.querySelector('.rack')
const stops = document.querySelector('.stops')
const number = n => String(n).padStart(2,'0')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const levels = entries.map((entry,i)=>{
  const slab = document.createElement('div')
  slab.className = 'slab'
  slab.style.setProperty('--level', (entries.length-1)/2-i)
  slab.style.zIndex = entries.length-i
  rack.append(slab)
  const link = document.createElement('a')
  link.href = '#'+entry.id
  link.textContent = number(i+1)
  link.setAttribute('aria-label',number(i+1)+' '+entry.dataset.title)
  stops.append(link)
  return {slab,link}
})
let current = -1
function render(){
  const bounds = entries.map(entry=>entry.getBoundingClientRect())
  const anchor = innerHeight * (innerWidth<=740 ? .43 : .40)
  const index = Math.max(0,bounds.filter(rect=>rect.top<=anchor).length-1)
  const progress = Math.min(1,Math.max(0,(anchor-bounds[0].top)/(bounds.at(-1).top-bounds[0].top)))
  rack.style.setProperty('--turn',reduced.matches?'0deg':(progress*75-35)+'deg')
  if(index===current) return
  current=index
  document.querySelector('.readout span').textContent=number(index+1)+' / '+number(entries.length)
  document.querySelector('.readout b').textContent=entries[index].dataset.title
  levels.forEach(({slab,link},i)=>{
    const active=i===index
    slab.classList.toggle('lit',active)
    entries[i].classList.toggle('selected',active)
    if(active) link.setAttribute('aria-current','step')
    else link.removeAttribute('aria-current')
  })
}
let pending=false
function schedule(){
  if(pending) return
  pending=true
  requestAnimationFrame(()=>{pending=false;render()})
}
document.body.classList.add('enhanced')
addEventListener('scroll',schedule,{passive:true})
addEventListener('resize',schedule)
addEventListener('pageshow',schedule)
reduced.addEventListener('change',schedule)
render()
