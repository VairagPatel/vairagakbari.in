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
const destination=item=>item.closest('.group').querySelector('h3').textContent
function element(tag,text,props){
  return Object.assign(document.createElement(tag),{textContent:text},props)
}
// A miss still leads somewhere: the answers for each destination, or Vairag.
function miss(message){
  const links=element('nav','')
  links.setAttribute('aria-label','Browse answers by destination')
  for(const group of document.querySelectorAll('#faq .group')){
    links.append(element('a',group.querySelector('h3').textContent,{href:'#'+group.id}))
  }
  links.append(element('a','Contact Vairag ↗',{href:'/home/#contact'}))
  const content=document.createDocumentFragment()
  content.append(element('p',message),links)
  return content
}
// For the way back, store only which public answer and link were used, never the question.
function remember(event,id,link,listed){
  if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return
  history.replaceState({...history.state,faqId:id,faqLink:link.getAttribute('href'),faqList:listed},'')
}
function answer(id){
  const source=faq.find(item=>item.id===id)
  if(!source){
    finish(miss(id==='restricted'?'I can only share public portfolio information. Private details are unavailable.':'I couldn’t verify that from the public portfolio. Browse answers by destination, try a question below or contact Vairag.'))
    return
  }
  const content=document.createDocumentFragment()
  content.append(element('small',destination(source)))
  for(const child of source.querySelectorAll('p,a')) content.append(child.cloneNode(true))
  for(const link of content.querySelectorAll('a')) link.onclick=event=>remember(event,id,link,false)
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
// Opening a link from the list remembers that answer too.
get('faq').addEventListener('click',event=>{
  const link=event.target.closest('details a')
  if(link) remember(event,link.closest('details').id,link,true)
})
// The three live examples make the first prompts.
for(const item of ['example-cutoff','example-disconnect','example-invoice'].map(id=>get(id)).filter(Boolean)){
  const button=document.createElement('button')
  button.textContent=item.querySelector('summary').textContent
  button.onclick=()=>{question.value=button.textContent;update();ask()}
  get('prompts').append(button)
}
get('panel').hidden=false

// Back returns to the link that was followed, with its answer showing again.
window.addEventListener('pageshow',()=>{
  const {faqId,faqLink,faqList,...state}=history.state||{}
  const item=faq.find(entry=>entry.id===faqId)
  if(!item) return
  history.replaceState(state,'')
  if(faqList) item.open=true
  else {
    question.value=item.querySelector('summary').textContent
    update()
    answer(faqId)
  }
  const link=[...(faqList?item:result).querySelectorAll('a')].find(a=>a.getAttribute('href')===faqLink)
  ;(link||question).focus()
})
