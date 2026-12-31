const cards=[...document.querySelectorAll('#gallery article')]
const fields={q:document.querySelector('input'),tech:document.querySelector('#tech'),category:document.querySelector('#category')}
const params=new URLSearchParams(location.search)
for(const [key,field] of Object.entries(fields)){
  if(key!=='q'){
    const values=cards.flatMap(c=>key==='category'?[c.dataset.category]:c.dataset.stack.split('|'))
    for(const value of [...new Set(values)].filter(Boolean).sort()) field.add(new Option(value,value))
  }
  field.value=params.get(key)||''
  if(field.selectedIndex===-1) field.selectedIndex=0
  field.oninput=render
}
function render(){
  const state=new URLSearchParams()
  for(const [key,field] of Object.entries(fields)) if(field.value.trim()) state.set(key,field.value.trim())
  const query=state.size?'?'+state:''
  if(location.search!==query) history.replaceState(null,'',location.pathname+query)
  let count=0
  for(const card of cards){
    const text=card.dataset.repo+' '+card.textContent
    card.hidden=!text.toLowerCase().includes(fields.q.value.trim().toLowerCase()) ||
      (!!fields.tech.value&&!card.dataset.stack.split('|').includes(fields.tech.value)) ||
      (!!fields.category.value&&card.dataset.category!==fields.category.value)
    if(!card.hidden) count++
  }
  // Carry the filters through case studies and comparisons, keeping each link's own choices.
  for(const link of document.querySelectorAll('main a[href^="/work/"]')){
    const next=new URLSearchParams(link.search)
    for(const key of Object.keys(fields)) next.delete(key)
    for(const [key,value] of state) next.set(key,value)
    link.setAttribute('href',link.pathname+(next.size?'?'+next:'')+link.hash)
  }
  document.querySelector('output').textContent=count?count+' of '+cards.length+' projects':'No matching projects. Try another keyword or reset the filters.'
}
document.querySelector('#filters button').onclick=()=>{
  for(const field of Object.values(fields)) field.value=''
  render()
  fields.q.focus()
}
render()
document.querySelector('#filters').hidden=false
