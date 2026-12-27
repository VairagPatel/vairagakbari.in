const get=id=>document.getElementById(id)
const question=get('question'), result=get('result'), form=question.form
const faq=[...document.querySelectorAll('#faq details')]
let worker,timer
const recent=[]
function finish(message,retry=false){
  const restoreFocus=[get("cancel"),get("retry"),form.querySelector("button")].includes(document.activeElement)
  clearTimeout(timer)
  worker?.terminate()
  worker=null
  question.readOnly=false
  form.querySelector('[type=submit]').hidden=false
  get('cancel').hidden=true
  get('retry').hidden=!retry
  result.replaceChildren(message)
  if(restoreFocus) question.focus({preventScroll:true})
}
function answer(id){
  const source=faq.find(item=>item.id===id)
  if(!source){
    finish(id==='restricted'?'I can only share public portfolio information. Private details are unavailable.':'I couldn’t verify that from the public portfolio. Try one of the questions below or contact Vairag.')
    return
  }
  const content=document.createDocumentFragment()
  for(const child of source.querySelectorAll('p,a')) content.append(child.cloneNode(true))
  // Store only a public FAQ identifier, never the question.
  for(const link of content.querySelectorAll('a')){
    link.onclick=()=>history.replaceState({...history.state,faqId:id},'')
  }
  finish(content)
}
function ask(){
  const text=question.value.trim()
  if(!text||question.value.length>240) return finish('Enter a question of up to 240 characters.')
  finish('')
  const now=Date.now()
  while(recent.length && now-recent[0]>=60000) recent.shift()
  if(recent.length>=20) return finish('Question limit reached. Try again in a minute or browse the answers below.',true)
  recent.push(now)
  question.readOnly=true
  form.querySelector('[type=submit]').hidden=true
  get('cancel').hidden=false
  result.textContent='Searching public answers…'
  const failed=()=>finish('Search is unavailable. Browse the answers below or try again.',true)
  try {
    const active=worker=new Worker('/ask/match.js')
    active.onmessage=e=>{if(worker===active) answer(e.data)}
    active.onerror=()=>{if(worker===active) failed()}
    timer=setTimeout(failed,4000)
    active.postMessage(text)
  } catch {failed()}
}
function update(){
  get('length').textContent=question.value.length+' / 240'
}
question.oninput=update
question.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
    e.preventDefault()
    if(!worker) form.requestSubmit()
  }
}
form.onsubmit=e=>{e.preventDefault(); ask()}
get('cancel').onclick=()=>{finish('Search cancelled.',true);question.focus()}
get('retry').onclick=ask
function clearPanel(){
  finish('')
  question.value=''
  update()
}
get('clear').onclick=()=>{clearPanel();question.focus()}
window.addEventListener('pagehide',clearPanel)
for(const item of faq.slice(0,3)){
  const button=document.createElement('button')
  button.textContent=item.querySelector('summary').textContent
  button.onclick=()=>{question.value=button.textContent;update();ask()}
  get('prompts').append(button)
}
get('panel').hidden=false

window.addEventListener('pageshow',()=>{
  const id=history.state?.faqId
  const item=faq.find(entry=>entry.id===id)
  if(!item) return
  const {faqId,...state}=history.state
  history.replaceState(state,'')
  question.value=item.querySelector('summary').textContent
  update()
  answer(id)
  question.focus()
  question.select()
})
