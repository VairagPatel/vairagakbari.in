import {chain,names,records,trace,answer,money,cases,questions} from './evidence.mjs'
const get=id=>document.getElementById(id)
const scenario=get('case'),question=get('question')
const icons=[
 'M3 4h3l3 12h10l3-9H7M10 20h1m7 0h1',
 'M2 6h12v11H2zM14 10h5l3 4v3h-8M6 19h1m10 0h1',
 'M5 2h14v20l-4-3-3 3-3-3-4 3zM9 7h6m-6 5h6',
 'M3 4h18v16H3zM9 4v16m3-11h6m-6 5h6',
 'M2 5h20v14H2zM2 10h20M6 15h4'
]
let data
function button(label,id,focus=true){
  const el=document.createElement('button')
  el.textContent=label
  el.dataset.id=id
  el.onclick=()=>{
    inspect(id)
    if(focus)get('inspector').focus()
  }
  return el
}
function inspect(id){
  const doc=data.find(item=>item.id===id)
  const {path,error}=trace(data,id)
  for(const node of get('graph').children){
    node.setAttribute('aria-pressed',node.dataset.id===id)
    const linked=path.some(item=>item.id===node.dataset.id)
    node.classList.toggle('linked',linked)
    // Say the state on the node too, so it does not rest on colour.
    node.querySelector('em').textContent=node.classList.contains('absent')?'✕ No record':
      node.classList.contains('conflict')?'≠ Differs':linked?'✓ In trace':'Not in trace'
  }
  for(const btn of get('rows').querySelectorAll('button'))btn.setAttribute('aria-pressed',btn.dataset.id===id)
  get('record').textContent=names[chain.indexOf(id)]+' · '+id
  get('status').textContent=doc?.status||'Missing'
  get('amount').textContent=doc?.amount==null?'—':money(doc.amount)
  get('parent').textContent=doc?(doc.parent||'Start of chain'):'Unknown'
  get('path').textContent=error||path.map(item=>item.id).join(' → ')
}
function render(){
  data=records(scenario.value)
  const result=answer(data,question.value)
  get('toggle').textContent=scenario.value==='missing'?'Restore invoice':'Remove invoice'
  get('graph').replaceChildren()
  get('rows').replaceChildren()
  for(const [i,id] of chain.entries()){
    const doc=data.find(item=>item.id===id)
    const value=doc?.amount==null?'—':money(doc.amount)
    const node=button('',id,false)
    const highlight=!doc?'absent':scenario.value==='mismatch' && (i===2||i===3)?'conflict':''
    node.className=highlight
    node.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg><b>'+names[i]+'</b><code>'+id+'</code><span>'+(!doc?'Missing':i===1?doc.status:value)+'</span><em></em>'
    get('graph').append(node)
    const row=get('rows').insertRow()
    const control=button(id,id)
    control.setAttribute('aria-label',id+' '+names[i])
    row.insertCell().append(control)
    const status=(doc?.status||'Missing')+(highlight==='conflict'?' · ≠ differs':'')
    for(const field of [doc?.parent||'—',value,status])row.insertCell().textContent=field
  }
  get('verdict').dataset.kind=result.kind
  get('verdict').textContent=result.title
  get('why').textContent=result.text
  get('citations').replaceChildren(...result.ids.map(id=>button(id,id)))
  inspect(scenario.value==='complete'?(question.value==='billed'?chain[2]:chain[4]):chain[2])
}
function update(){
  const url=new URL(location.href)
  url.search=''
  if(scenario.value!=='complete')url.searchParams.set('case',scenario.value)
  if(question.value!=='paid')url.searchParams.set('ask',question.value)
  if(url.href!==location.href)history.pushState(null,'',url)
  render()
}
function restore(){
  prior='complete'
  const params=new URLSearchParams(location.search)
  scenario.value=cases.includes(params.get('case'))?params.get('case'):'complete'
  question.value=questions.includes(params.get('ask'))?params.get('ask'):'paid'
  render()
}
let prior='complete'
get('toggle').onclick=()=>{
  if(scenario.value==='missing')scenario.value=prior
  else {prior=scenario.value;scenario.value='missing'}
  update()
}
scenario.onchange=()=>{prior='complete';update()}
question.onchange=update
get('reset').onclick=()=>{scenario.value='complete';question.value='paid';prior='complete';update()}
window.addEventListener('popstate',restore)
restore()
get('app').hidden=false
get('example').hidden=true
