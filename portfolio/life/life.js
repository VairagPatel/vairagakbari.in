const deck=document.querySelector('#deck')
const figures=[...deck.querySelectorAll('figure')]
const controls=document.querySelector('.controls')
const dialog=document.querySelector('dialog')
const large=document.querySelector('#large')
let current=0, opener
function show(index){
  current=(index+figures.length)%figures.length
  figures.forEach((figure,i)=>{
    figure.inert=i!==current
    figure.className=i===current?'active':i===(current+1)%figures.length?'right':'left'
  })
  const count=controls.querySelector('output')
  count.textContent=(current+1)+' / '+figures.length
  const title=document.createElement('span')
  title.className='sr'
  title.textContent=' · '+figures[current].querySelector('h2').textContent
  count.append(title)
}
function move(delta){
  const fromPhoto=document.activeElement.closest('.photo')
  show(current+delta)
  if(fromPhoto) document.querySelector(delta>0?'#next':'#prev').focus({preventScroll:true})
}
for(const link of deck.querySelectorAll('.photo')){
  const image=link.querySelector('img')
  function unavailable(){
    const note=document.createElement('div')
    note.className='art missing'
    note.textContent='Photo unavailable'
    link.replaceWith(note)
  }
  image.onerror=unavailable
  if(image.complete&&!image.naturalWidth) unavailable()
  link.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!dialog.showModal) return
    e.preventDefault()
    opener=link
    document.querySelector('#caption').textContent=image.alt
    const full=new Image()
    full.alt=image.alt
    full.onerror=()=>{if(full.isConnected) large.textContent='Full-size photo unavailable.'}
    large.replaceChildren(full)
    dialog.showModal()
    full.src=link.href
  }
}
document.querySelector('#close').onclick=()=>dialog.close()
dialog.onclose=()=>{
  large.replaceChildren()
  opener?.focus({preventScroll:true})
}
if(figures.length){
  show(0)
  deck.classList.add('ready')
}
if(figures.length>1){
  controls.hidden=false
  document.querySelector('#prev').onclick=()=>move(-1)
  document.querySelector('#next').onclick=()=>move(1)
  document.addEventListener('keydown',e=>{
    if(dialog.open||e.metaKey||e.altKey||e.ctrlKey) return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      move(e.key==='ArrowLeft'?-1:1)
    }
  })
  let start,swiped=false
  deck.addEventListener('touchstart',e=>{
    start=e.touches.length===1?e.touches[0]:null
    swiped=false
  },{passive:true})
  deck.addEventListener('touchend',e=>{
    if(!start) return
    const dx=e.changedTouches[0].clientX-start.clientX
    const dy=e.changedTouches[0].clientY-start.clientY
    start=null
    if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5){
      swiped=true
      move(dx<0?1:-1)
    }
  },{passive:true})
  deck.addEventListener('click',e=>{
    if(swiped&&e.detail){e.preventDefault();e.stopPropagation();swiped=false}
  },true)
}
