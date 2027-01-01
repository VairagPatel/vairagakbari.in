// Section order in the HTML is the source of truth, including without WebGL.
const sections = [...document.querySelectorAll('main section')]
const menu = document.querySelector('.menu')
// The menu is a dropdown at every width. Wide screens put it before Ask, matching the tab order there.
const wide = matchMedia('(min-width: 1200px)')
const ask = document.querySelector('.ask-link')
const nav = menu.querySelector('nav')
const counter = document.querySelector('.caption b')
const number = value => String(value).padStart(2,'0')
document.querySelector('.total').textContent = number(sections.length)
counter.parentElement.hidden = false
const links = sections.map(section => {
  const link = document.createElement('a')
  link.href = '#'+section.id
  link.textContent = section.dataset.label
  nav.append(link)
  return link
})
const tours = ['Recruiter tour','Engineering tour'].map(label=>{
  const link=document.createElement('a')
  link.textContent=label
  nav.append(link)
  return link
})
function layoutMenu() {
  menu.open = false
  if (wide.matches) ask.before(menu)
  else ask.after(menu)
}
layoutMenu()
menu.hidden = false
wide.addEventListener('change',layoutMenu)
function closeMenu() {
  if (menu.open) {
    menu.open = false
    menu.querySelector('summary').focus({preventScroll:true})
  }
}
document.addEventListener('keydown',event=>{
  if (event.key === 'Escape') closeMenu()
})
document.addEventListener('pointerdown',event=>{
  if (!menu.contains(event.target)) menu.open=false
})
menu.addEventListener('focusout',event=>{
  if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open=false
})
nav.addEventListener('click',event=>{
  const link=event.target.closest('a')
  if (!links.includes(link)) return
  menu.open=false
  document.getElementById(link.hash.slice(1)).focus({preventScroll:true})
})

let current = -1
function syncSection() {
  let next = 0
  for (let i=1;i<sections.length;i++) {
    if (scrollY >= (sections[i-1].offsetTop+sections[i].offsetTop)/2) next=i
  }
  if (next===current) return
  current=next
  const origin = '&from='+sections[next].id
  tours[0].href='/?tour=recruiter'+origin
  tours[1].href='/?tour=engineering'+origin
  links.forEach((link,i)=>i===next?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'))
  // The wide header's site links follow the scene too.
  const page=['work','experience'].includes(sections[next].id) ? '/'+sections[next].id+'/' : '/home/'
  for(const link of document.querySelectorAll('.site-links a')){
    if(link.getAttribute('href')===page) link.setAttribute('aria-current','true')
    else link.removeAttribute('aria-current')
  }
  counter.textContent=number(next+1)
  document.querySelector('.hint').textContent=sections[next].id==='about'
    ? (matchMedia('(pointer:coarse)').matches ? 'Touch to scatter' : 'Move to scatter')
    : sections[next].id==='skills' ? 'Select a star' : 'Drag to turn'
  document.body.style.setProperty('--blue','hsl('+sections[next].dataset.hue+' 92% 74%)')
}
addEventListener('scroll',syncSection,{passive:true})
addEventListener('resize',syncSection)
addEventListener('pageshow',syncSection)
syncSection()
document.body.classList.add('starting')
import('/scene.js').catch(()=>document.body.classList.remove('starting'))

const work=document.querySelector('#work')
const explore=document.querySelector('#explore')
explore.hidden=false
async function openArchitecture(id) {
  if(explore.disabled || work.architecture) return
  explore.disabled=true
  try {
    const module=await import('/architecture.js')
    await module.open(work,explore,id)
  } catch {
    explore.textContent='Retry architecture ↻'
  } finally { explore.disabled=false }
}
explore.onclick=()=>openArchitecture('snapcart')
const project=new URLSearchParams(location.search).get('architecture')
if(project && location.hash==='#work') {
  work.scrollIntoView({behavior:'instant'})
  openArchitecture(project)
}
