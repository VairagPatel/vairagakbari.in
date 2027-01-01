// Loaded in <head>. The class stacks the deck before the first paint, so nothing moves when the
// rest runs. If this file never arrives, the milestones stay one after another.
document.documentElement.classList.add('stacked')
document.addEventListener('DOMContentLoaded',()=>{
  const deck=document.querySelector('#deck')
  const figures=[...deck.querySelectorAll('figure')]
  const controls=document.querySelector('.controls')
  const dialog=document.querySelector('dialog')
  const large=document.querySelector('#large')
  const back=document.querySelector('#back')
  const forward=document.querySelector('#forward')
  let current=0, opener, shown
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
      // Keep the description, so the missing picture is still explained.
      const about=document.createElement('span')
      about.textContent=image.alt
      note.append(about)
      link.replaceWith(note)
    }
    image.onerror=unavailable
    if(image.complete&&!image.naturalWidth) unavailable()
    link.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!dialog.showModal) return
      e.preventDefault()
      opener=link
      back.hidden=forward.hidden=photos().length<2
      enlarge(link)
      dialog.showModal()
    }
  }
  // Photos that failed to load have no link, so the lightbox steps over them.
  function photos(){ return [...deck.querySelectorAll('.photo')] }
  function enlarge(link){
    shown=link
    const image=link.querySelector('img')
    const title=document.createElement('b')
    title.textContent=link.closest('figure').querySelector('h2').textContent
    document.querySelector('#caption').replaceChildren(title,' '+image.alt)
    const full=new Image()
    full.alt=image.alt
    full.onerror=()=>{if(full.isConnected) large.textContent='Full-size photo unavailable.'}
    large.replaceChildren(full)
    full.src=link.href
  }
  function step(delta){
    const list=photos()
    if(list.length>1) enlarge(list[(list.indexOf(shown)+delta+list.length)%list.length])
  }
  back.onclick=()=>step(-1)
  forward.onclick=()=>step(1)
  dialog.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')) return
    e.preventDefault()
    step(e.key==='ArrowLeft'?-1:1)
  })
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
      // Arrow keys keep their usual job inside a text field.
      if(dialog.open||e.metaKey||e.altKey||e.ctrlKey||e.target.closest?.('input,textarea,select')) return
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
})
