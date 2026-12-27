import {create,advance,panels,nextLabel} from './model.mjs'
const get=id=>document.getElementById(id)
const selector=get('scenario')
const road=get('road')
const length=road.getTotalLength()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const distances=[0,236,418,596].map((x,i)=>{
  if(i===0)return 0
  if(i===3)return length
  let low=0,high=length
  for(let k=0;k<16;k++){
    const mid=(low+high)/2
    if(road.getPointAtLength(mid).x<x)low=mid
    else high=mid
  }
  return high
})
let state,frame
function place(id,distance){
  const point=road.getPointAtLength(distance)
  get(id).setAttribute('transform','translate('+point.x+' '+point.y+')')
}
function draw(previous){
  cancelAnimationFrame(frame)
  const {position,seen,online}=state
  get('bike').style.display=position<0?'none':''
  const stale=!online && seen>=0
  get('stale').style.display=stale?'':'none'
  get('last').hidden=!stale
  if(stale)place('stale',distances[seen])
  const end=distances[position]||0
  const start=distances[previous]??end
  const began=performance.now()
  function tick(now){
    const t=reduced.matches||start===end?1:Math.min(1,(now-began)/750)
    const d=start+(end-start)*t*t*(3-2*t)
    place('bike',d)
    get('travel').setAttribute('stroke-dasharray',d+' '+(length+1))
    if(t<1)frame=requestAnimationFrame(tick)
  }
  tick(began)
}
function render(previous){
  const views=panels(state)
  for(const [id,text] of Object.entries(views))get(id).textContent=text
  get('paid').textContent=state.stage?'✓ Paid':'Pending'
  get('network').textContent=state.online?'Tracking connected':'Tracking offline'
  get('demo').classList.toggle('offline',!state.online)
  get('next').textContent=nextLabel(state)+(state.stage<7?' →':' ✓')
  get('next').disabled=state.stage===7
  get('connection').textContent=state.online?'Disconnect':'Reconnect'
  get('late').disabled=!state.online||state.position<1
  get('update').textContent=state.log.at(-1).message
  get('total').textContent='('+state.log.length+')'
  const events=get('events')
  for(const entry of state.log.slice(events.childElementCount)){
    const li=document.createElement('li')
    const heading=document.createElement('b')
    heading.textContent=entry.message
    li.append(heading)
    for(const [key,label] of [['customer','Customer'],['admin','Admin'],['partner','Delivery partner']]){
      const line=document.createElement('div')
      line.textContent=label+' — '+entry[key]
      li.append(line)
    }
    events.append(li)
  }
  draw(previous)
}
function start(replay=false){
  state=create(replay?'checkout':selector.value)
  state.shortage=selector.value==='busy'
  get('events').replaceChildren()
  render()
}
function restore(){
  const url=new URL(location.href)
  const scenario=url.searchParams.get('scenario')
  selector.value=[...selector.options].some(o=>o.value===scenario)?scenario:'route'
  start()
}
selector.onchange=()=>{
  const url=new URL(location.href)
  url.search='?scenario='+selector.value
  history.pushState(null,'',url)
  start()
}
window.addEventListener('popstate',restore)
get('replay').onclick=()=>start(true)
for(const action of ['next','connection','late','duplicate']){
  get(action).onclick=()=>{
    const previous=state.position
    advance(state,action)
    render(previous)
  }
}
restore()
get('fallback').hidden=true
get('demo').hidden=false
