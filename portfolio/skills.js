// Each group contributes one node. Its remaining technologies are available
// beside the case study and in the searchable, WebGL-independent directory.
const projects = {
  inventory:['ELUNO · Inventory','/experience/#inventory'],
  rollout:['ELUNO · Testing','/experience/#rollout'],
  routing:['ELUNO · Parcel routing','/experience/#routing'],
  snap:['SnapCart','/work/snapcart/'],
  ride:['Rydex','/work/rydex/'],
  graph:['SAP Graph Explorer','/work/graph/']
}
const groups = {
  Frontend:[
    ['React','ride','I built separate views for riders, vehicle partners and administrators in the same booking app.'],
    ['TypeScript','inventory','I used typed stock records to carry allocation and receipt data between store screens.'],
    ['Redux Toolkit','snap','I used Redux Toolkit to manage client state as shoppers added groceries to their cart.']
  ],
  Backend:[
    ['Socket.IO','snap','I streamed delivery locations and order updates so customers could follow their groceries in real time.'],
    ['Node.js','snap','I ran the real-time delivery and chat service separately from the storefront.'],
    ['Express','snap','I used Express to host the Socket.IO service that connects customers and delivery partners.']
  ],
  Data:[
    ['PostgreSQL','inventory','I recorded stock corrections as separate ledger movements so staff could trace the original count.'],
    ['MongoDB','ride','I queried vehicle locations to find rentals within 10 km of the rider.'],
    ['Supabase','inventory','I used Supabase to store stock movements across headquarters and individual stores.']
  ],
  AI:[
    ['Llama 3.3','graph','I connected natural-language questions to a graph of SAP orders and their related documents.'],
    ['Groq','graph','I used the Groq API to run Llama queries from the graph explorer’s chat panel.'],
    ['Gemini','snap','I used Gemini to suggest quick replies in the delivery chat.']
  ],
  Infrastructure:[
    ['Vercel','graph','I deployed the graph explorer on Vercel with a serverless endpoint for the AI service.'],
    ['Vitest','rollout','I tested application behavior alongside database checks before rolling out changes to retail tools.'],
    ['PGlite','rollout','I exercised inventory migrations and stock movements in a local PostgreSQL environment.']
  ],
  Integrations:[
    ['Razorpay','snap','I verified payment responses on the server for online grocery orders.'],
    ['Leaflet','ride','I displayed nearby vehicles on a map so riders could compare pickup locations.'],
    ['Shopify','routing','I added retries when sending updated parcel destinations to Shopify before dispatch.']
  ]
}
const skills = Object.entries(groups).flatMap(([category,items],group)=>
  items.map(([name,project,example])=>({category,group,name,project,example})))
const root = document.querySelector('#skills')
const detail = root.querySelector('.evidence')
const map = root.querySelector('.star-map')
const choices = root.querySelector('.skill-options')
const dialog = document.querySelector('#directory')
const search = dialog.querySelector('input')
const filter = dialog.querySelector('select')
const list = dialog.querySelector('ul')
function control(label,action){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=label
  button.onclick=action
  return button
}
const nodes=Object.keys(groups).map((category,i)=>{
  const first=skills.find(s=>s.group===i)
  const node=control(first.name,()=>select(skills.find(s=>s.group===i && s.name===node.textContent)))
  node.setAttribute('aria-label',first.name+' · '+category)
  map.append(node)
  filter.add(new Option(category,category))
  return node
})
function select(skill){
  const {category,group,name,example,project}=skill
  if(root.dataset.active!==String(group)){
    choices.replaceChildren(...skills.filter(s=>s.group===group).map(s=>control(s.name,()=>select(s))))
  }
  root.dataset.active=group
  nodes.forEach((node,i)=>{
    const first=skills.find(s=>s.group===i)
    const label=i===group?name:first.name
    node.textContent=label
    node.setAttribute('aria-label',label+' · '+first.category)
    node.setAttribute('aria-pressed',i===group)
  })
  for(const option of choices.children) option.setAttribute('aria-pressed',option.textContent===name)
  detail.querySelector('small').textContent='Skills / '+category
  detail.querySelector('h2').textContent=name
  detail.querySelector('p').textContent=example
  const link=detail.querySelector('a')
  link.textContent=projects[project][0]+' ↗'
  link.href=projects[project][1]
  root.dispatchEvent(new Event('skillchange'))
}
function render(){
  const term=search.value.trim().toLowerCase()
  const results=skills.filter(s=>(!filter.value||s.category===filter.value)&&
    [s.name,s.example,s.category,projects[s.project][0]].join(' ').toLowerCase().includes(term))
  list.replaceChildren(...results.map(skill=>{
    const row=document.createElement('li')
    const pick=control(skill.name,()=>{dialog.close();select(skill);nodes[skill.group].focus({preventScroll:true})})
    const category=document.createElement('span')
    category.textContent=skill.category
    const text=document.createElement('p')
    text.textContent=skill.example
    const link=document.createElement('a')
    link.href=projects[skill.project][1]
    link.textContent=projects[skill.project][0]+' ↗'
    row.append(pick,category,text,link)
    return row
  }))
  dialog.querySelector('output').textContent=results.length ?
    results.length+' of '+skills.length+' skills' : 'No matches. Try another search or reset the filters.'
  list.scrollTop=0
}
search.oninput=filter.onchange=render
dialog.querySelector('.reset').onclick=()=>{
  search.value=filter.value=''
  render()
  search.focus()
}
dialog.querySelector('.close').onclick=()=>dialog.close()
root.querySelector('.browse').onclick=()=>{
  render()
  dialog.showModal()
  search.focus()
}
select(skills[0])
root.classList.add('interactive')
