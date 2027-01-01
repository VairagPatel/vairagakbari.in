const host=document.createElement('div')
if(document.body.matches(".home,.entry")) host.className="center"
if(location.hostname.startsWith("deploy-preview-")&&location.hostname.endsWith(".netlify.app")) { host.classList.add("preview"); document.body.classList.add("deploy-preview") }
const root=host.attachShadow({mode:'open'})
root.innerHTML=template
if(document.querySelector('body > header')) host.classList.add('compact')
// A tour has its own search button in its top bar.
const tourSearch=document.querySelector('.guide [data-search]')
if(tourSearch) host.classList.add('in-tour')
document.body.append(host)
const get=selector=>root.querySelector(selector)
const navbar=document.querySelector('#nav-query')
const launch=navbar||get('#launch'), dialog=get('dialog'), input=get('input')
const results=get('#results'), status=get('[role=status]')
const commands=actions.filter(action=>action.command)
let terminal=false, items=[], rows=[], matched=false, cursor=0, previous
const shortcut=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K'
if(navbar){
  get('#launch').remove()
  navbar.id='launch'
  navbar.parentElement.querySelector('kbd').textContent=shortcut
  navbar.parentElement.hidden=false
  navbar.oninput=()=>{
    const query=navbar.value
    navbar.value=''
    open()
    input.value=query
    render()
  }
  navbar.onkeydown=e=>{
    if(['Enter','ArrowDown'].includes(e.key)){e.preventDefault();open()}
  }
}else {
  get('kbd').textContent=shortcut
  launch.setAttribute('aria-label','Search '+shortcut+' · Search portfolio')
}
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()

function select(index){
  if(!items.length) return
  rows[cursor]?.setAttribute('aria-selected','false')
  cursor=(index+items.length)%items.length
  const row=rows[cursor]
  row.setAttribute('aria-selected','true')
  input.setAttribute('aria-activedescendant',row.id)
  row.scrollIntoView({block:'nearest'})
}
// Where to go when nothing matches.
const elsewhere=['projects','ask','lab','contact'].map(name=>commands.find(action=>action.command===name)).filter(Boolean)
function option(action,i){
  const row=document.createElement('div')
  row.id='choice-'+i
  row.setAttribute('role','option')
  const title=document.createElement('span')
  title.textContent=action.label
  const tag=document.createElement('small')
  tag.textContent=terminal?'> '+action.command:action.kind
  row.append(title,tag)
  row.onclick=()=>visit(action)
  return row
}
// Keep each destination together. With a query, the group holding the best match comes first.
function arrange(list,query){
  const groups=new Map(query?[]:destinations.map(([id])=>[id,[]]))
  for(const action of list){
    if(!groups.has(action.group)) groups.set(action.group,[])
    groups.get(action.group).push(action)
  }
  const names=new Map(destinations)
  return [...groups].filter(([,found])=>found.length).map(([id,found])=>[names.get(id),found])
}
function render(message=''){
  const query=normalize(input.value)
  const found=terminal?commands:actions.filter(action=>{
    const text=normalize([action.label,action.kind,action.tags,action.command].join(' '))
    return query.split(/\s+/).every(word=>text.includes(word))
  })
  if(!terminal&&query){
    const score=action=>action.command===query?3:
      action.prompts?.some(prompt=>normalize(prompt)===query)?2:
      normalize(action.label).endsWith(' · '+query)?1:0
    found.sort((a,b)=>score(b)-score(a))
  }
  matched=found.length>0
  const groups=terminal?[]:matched?arrange(found,query):[['Browse instead',elsewhere]]
  items=terminal?found:groups.flatMap(([,list])=>list)
  status.textContent=message||(terminal?'Type help or a listed command.':matched?items.length+' destinations':'No matches. Try “Rydex”, “skills” or “writing”.')
  input.removeAttribute('aria-activedescendant')
  rows=items.map(option)
  let next=0
  results.replaceChildren(...terminal?rows:groups.map(([name,list],i)=>{
    const group=document.createElement('div')
    group.setAttribute('role','group')
    group.setAttribute('aria-labelledby','group-'+i)
    const heading=document.createElement('div')
    heading.id='group-'+i
    heading.className='group'
    heading.setAttribute('role','presentation')
    heading.textContent=name
    group.append(heading,...rows.slice(next,next+=list.length))
    return group
  }))
  results.scrollTop=0
  cursor=0
  // Nothing is selected after a miss, so Enter cannot send the visitor somewhere unasked.
  if(!terminal&&matched) select(0)
}
function mode(value){
  terminal=value
  dialog.classList.toggle('term',value)
  get('#search').setAttribute('aria-pressed',!value)
  get('#terminal').setAttribute('aria-pressed',value)
  get('label b').textContent=value?'>':'⌕'
  input.placeholder=value?'Type help to list commands':'Search the portfolio'
  input.setAttribute('aria-label',value?'Portfolio command':'Search portfolio destinations')
  input.value=''
  render()
  input.focus()
}
// The on-screen keyboard shrinks only the visual viewport. Size the compact panel to what is left.
function fit(){
  const view=window.visualViewport
  if(!view) return
  host.style.setProperty('--view-height',view.height+'px')
  host.style.setProperty('--view-top',view.offsetTop+'px')
  dialog.classList.toggle('short',view.height<420)
}
window.visualViewport?.addEventListener('resize',fit)
window.visualViewport?.addEventListener('scroll',fit)
const shown=el=>el?.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'
function open(){
  if(document.querySelector('dialog[open]')) return
  // Close the compact menu first. Only one overlay is open at a time.
  document.dispatchEvent(new Event('site:overlay'))
  previous=document.activeElement
  fit()
  dialog.showModal()
  mode(false)
}
function close(){
  dialog.close()
  if(previous?.isConnected&&previous!==document.body&&shown(previous)) previous.focus({preventScroll:true})
  else [headerSearch,launch,document.querySelector('#site-bar .bar-search'),tourSearch].find(shown)?.focus({preventScroll:true})
}
function visit(action){
  if(!action) return
  // Only words that led to a published page are kept. A query with no match is never stored.
  const kept=terminal?action.command:matched?input.value:''
  const saved={terminal,query:kept,url:action.url}
  close()
  if(action.kind==='Download'){
    const link=document.createElement('a')
    link.href=action.url
    link.download=''
    link.click()
    return
  }
  // Back returns to this search. A jump within the current page has nothing to return from.
  const target=new URL(action.url,location.href)
  const jump=target.hash&&target.origin+target.pathname+target.search===location.origin+location.pathname+location.search
  if(!jump) history.replaceState({...history.state,paletteReturn:saved},'')
  location.assign(action.url)
  if(action.kind==='Section'&&location.pathname==='/home/'){
    const section=document.getElementById(action.url.split('#')[1])
    section?.focus({preventScroll:true})
    section?.scrollIntoView()
  }
}
launch.onclick=open
// The wide header has its own search button. The floating one stays for narrow screens.
const headerSearch=document.querySelector('.site-search')
if(headerSearch){
  host.classList.add('has-header')
  headerSearch.querySelector('kbd').textContent=shortcut
  headerSearch.onclick=open
}
document.addEventListener('click',event=>{
  if(event.target.closest?.('[data-search]')) open()
})
get('#close').onclick=close
get('#terminal').onclick=()=>mode(true)
get('#search').onclick=()=>mode(false)
dialog.oncancel=e=>{e.preventDefault();close()}
dialog.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();close()}
}
input.oninput=()=>render()
input.onkeydown=e=>{
  if(e.isComposing) return
  if(['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault()
    if(!items.length) return
    const delta=e.key==='ArrowUp'?-1:1
    select(input.hasAttribute('aria-activedescendant')?cursor+delta:delta===1?0:-1)
    if(terminal) input.value=items[cursor].command
  }
  if(e.key!=='Enter') return
  e.preventDefault()
  if(!terminal) return input.hasAttribute('aria-activedescendant')?visit(items[cursor]):undefined
  const command=input.value.trim().toLowerCase()
  const action=commands.find(item=>item.command===command)
  if(action) return visit(action)
  input.select()
  render(command==='help'?'Available commands · choose one below.':'Unknown command. Type help or choose a listed command.')
}
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.repeat||event.isComposing||event.shiftKey||event.altKey||
     !(event.metaKey||event.ctrlKey)||event.key.toLowerCase()!=='k') return
  const target=event.composedPath()[0]
  if(target.isContentEditable||target!==navbar&&target.closest?.('input,textarea,select,[role="textbox"],[role="combobox"]')||
    document.querySelector('dialog[open]')) return
  event.preventDefault()
  open()
})
// Shareable views open the panel only. No URL parameter can run a command.
const view=new URLSearchParams(location.search).get('palette')
if(view==='search'||view==='terminal'){
  const clean=new URL(location.href)
  clean.searchParams.delete('palette')
  history.replaceState(history.state,'',clean)
  open()
  if(view==='terminal') mode(true)
}

// Back reopens the search with the same words and the same row. Nothing opens until asked.
window.addEventListener('pageshow',()=>{
  const saved=history.state?.paletteReturn
  if(!saved) return
  const {paletteReturn,...state}=history.state
  history.replaceState(state,'')
  open()
  // Escape goes to the search control, not to whatever this page focused while loading.
  previous=null
  if(saved.terminal) mode(true)
  input.value=saved.query
  render()
  const index=items.findIndex(action=>action.url===saved.url)
  if(index>=0) select(index)
  input.select()
})
