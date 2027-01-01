import {initial,parse,locate,partners} from './geo.mjs'
const get=id=>document.getElementById(id)
const svg=get('city')
let state
const distance=value=>Number(value.toFixed(3))+' km'
const buttons=document.querySelectorAll('[data-km],[data-x]')
function render(next) {
  state=next
  const {x,y,km}=state
  const rows=locate(state)
  const count=rows.filter(p=>p.status==='Match').length
  get('count').textContent=count+' scooter'+(count===1?'':'s')+' available'
  const b=rows.find(p=>p.id==='B')
  const gap=Math.sqrt(b.squared)/10-km
  get('why').textContent=(gap===0?'B is exactly on the boundary and qualifies.':
    'B is '+distance(Math.abs(gap))+(gap>0?' outside':' inside')+' the radius.')+' C is offline.'
  const px=250+x*1.2, py=200+y*1.2
  const ring=get('ring')
  get('measure').setAttribute('d','M'+px+' '+py+'L382 200')
  get('distance').textContent='B · '+distance(Math.sqrt(b.squared)/10)
  get('side').textContent=gap===0?'on the edge':gap>0?'outside':'inside'
  get('reading').classList.toggle('inside',gap<=0)
  // Keep the reading clear of the pickup when it crosses the east bank.
  get('reading').setAttribute('transform',px>295 && py<228?'translate(382 252)':'translate(382 149)')
  ring.setAttribute('cx',px)
  ring.setAttribute('cy',py)
  ring.setAttribute('r',km*12)
  get('range').textContent=km+' km radius'
  get('range').setAttribute('x',Math.max(48,Math.min(452,px)))
  get('range').setAttribute('y',Math.max(14,py-km*12-6))
  const flip=py<50 || partners.some(p=>Math.abs(p.x-x)<25 && y-p.y>=0 && y-p.y<50)
  get('pin').setAttribute('transform','translate('+px+' '+py+')'+(flip?' rotate(180)':''))
  buttons.forEach(button=>{
    const selected=button.dataset.km ? km===Number(button.dataset.km) :
      km===10 && y===0 && x===Number(button.dataset.x)
    button.setAttribute('aria-pressed',selected)
  })
  get('matches').replaceChildren(...rows.map(p=>{
    const dot=get('spots').children[partners.findIndex(item=>item.id===p.id)]
    dot.classList.toggle('eligible',p.status==='Match')
    const li=document.createElement('li')
    li.dataset.status=p.status
    const label=document.createElement('span')
    label.textContent=p.id+' · '+p.name
    const value=document.createElement('b')
    value.textContent=distance(Math.sqrt(p.squared)/10)
    li.append(label,value,p.status)
    return li
  }))
  get('feedback').textContent=''
}
function save(replace=false) {
  const params=new URLSearchParams()
  for(const key of Object.keys(initial)) if(state[key]!==initial[key]) params.set(key,state[key])
  const url=new URL(location.href)
  url.search=params.toString()
  if(url.href!==location.href) history[replace?'replaceState':'pushState'](null,'',url)
}
function restore(){render(parse(location.search));save(true)}
window.addEventListener('popstate',restore)
buttons.forEach(button=>button.onclick=()=>{
  render(button.dataset.km ? {...state,km:Number(button.dataset.km)} :
    {...initial,x:Number(button.dataset.x)})
  save()
})
get('reset').onclick=()=>{render(initial);save()}
get('share').onclick=async()=>{
  try {
    await navigator.clipboard.writeText(location.href)
    get('feedback').textContent='Copied'
  } catch {get('feedback').textContent='Copy the address bar link.'}
}
let drag=null, tapped=null, offsetX=0, offsetY=0
const toMap=event=>new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse())
function move(event) {
  const point=toMap(event)
  const clamp=(n,max)=>Math.max(-max,Math.min(max,Math.round(n/1.2)))
  render({...state,x:clamp(point.x-offsetX-250,190),y:clamp(point.y-offsetY-200,135)})
}
svg.onpointerdown=event=>{
  if(!event.isPrimary || event.button!==0) return
  drag=event.pointerId
  svg.setPointerCapture(drag)
  offsetX=offsetY=0
  if(get('pin').contains(event.target)) {
    const point=toMap(event)
    offsetX=point.x-250-state.x*1.2
    offsetY=point.y-200-state.y*1.2
  } else if(event.pointerType!=='touch') move(event)
  else tapped=drag
}
svg.onpointermove=event=>{if(event.pointerId===drag) move(event)}
// A finger on the map may be starting a scroll, so a tap places the pickup when it lifts.
svg.onpointerup=event=>{
  if(event.pointerId!==drag) return
  if(tapped===drag) move(event)
  drag=tapped=null
  save()
}
// Dragging the pin by touch must not scroll the page.
svg.addEventListener('touchstart',event=>{if(get('pin').contains(event.target)) event.preventDefault()},{passive:false})
svg.onlostpointercapture=event=>{if(event.pointerId===drag){drag=tapped=null;restore()}}
restore()
get('settings').hidden=false
get('sharing').hidden=false
