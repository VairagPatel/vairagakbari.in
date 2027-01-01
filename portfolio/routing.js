const byId=id=>document.getElementById(id)
const stories=[...document.querySelectorAll('#transcript article')]
const stations=[
  ['Order desk','Staff select a parcel and a destination. If the order changed since they opened it, they need to refresh before trying again.'],
  ['Routing','Check the current destination and dispatch state before applying or reversing a request. A stale request leaves the route untouched.'],
  ['PostgreSQL','The effective destination belongs to each parcel. A failed courier cancellation rolls back the proposed change so readers keep the prior route.'],
  ['Integrations','Courier cancellation must succeed before replacing a booking. Shopify can catch up later, so a failed sync can be retried independently.'],
  ['Fulfillment','Dispatch and pickup use the same effective destination as the order desk. A delayed Shopify response does not create another pickup.']
]
let scenario=0, step=0
function addButton(parent,label,action){
  const button=document.createElement('button')
  button.textContent=label
  button.onclick=action
  byId(parent).append(button)
  return button
}
const tabs=stories.map((story,i)=>addButton('scenarios',story.querySelector('h3').textContent,()=>show(i,0)))
const nodes=stations.map(([name],i)=>addButton('components',name,()=>inspect(i)))
function inspect(i){
  nodes.forEach((node,j)=>node.setAttribute('aria-pressed',i===j))
  const title=document.createElement('strong')
  title.textContent=stations[i][0]
  byId('inspection').replaceChildren(title,stations[i][1])
}
function show(i,n,save=true){
  const story=stories[i]
  const steps=story.querySelectorAll('li')
  scenario=i
  step=Math.min(steps.length-1,Math.max(0,n))
  const item=steps[step]
  const active=Number(item.dataset.at)
  tabs.forEach((tab,j)=>tab.setAttribute('aria-pressed',i===j))
  nodes.forEach((node,j)=>node.setAttribute('aria-current',active===j?'step':'false'))
  inspect(active)
  const progress=document.querySelector('#player progress')
  progress.max=steps.length
  progress.value=step+1
  const done=step===steps.length-1
  byId('position').textContent=(done?'Final state':'Step')+' · '+(step+1)+' / '+steps.length
  byId('event').textContent=item.firstElementChild.textContent
  byId('explain').textContent=item.lastChild.textContent.trim()
  const values=(item.dataset.state||'Home|Home|Synced').split('|')
  document.querySelectorAll('#player dd').forEach((el,j)=>el.textContent=el.dataset.value=values[j])
  byId('previous').setAttribute('aria-disabled',step===0)
  byId('next').setAttribute('aria-disabled',done)
  if(save) history.replaceState(null,'','?scenario='+story.id+'&step='+(step+1)+'#walkthrough')
}
byId('previous').onclick=()=>show(scenario,step-1)
byId('next').onclick=()=>show(scenario,step+1)
byId('reset').onclick=()=>show(scenario,0)
byId('player').addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey) return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    show(scenario,step+(e.key==='ArrowRight'?1:-1))
  }
})
const query=new URLSearchParams(location.search)
show(Math.max(0,stories.findIndex(s=>s.id===query.get('scenario'))),parseInt(query.get('step'),10)-1||0,false)
byId('transcript').open=stories.some(s=>'#'+s.id===location.hash)||location.hash==='#transcript'
byId('player').hidden=false
