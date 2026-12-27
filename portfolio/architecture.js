// Each reviewed path follows a pinned file in the published evidence index.
const paths = {
  snapcart: [0,'L33-L56',
    ['Local order','Save the order as unpaid before contacting the gateway.'],
    ['Razorpay','Create a gateway order using the local order ID as the receipt.'],
    ['Order record','Store the gateway ID on the local order so the two can be matched.']],
  rydex: [0,'L17-L46',
    ['Pickup','Use the rider’s coordinates as the centre of the search.'],
    ['Nearby partners','Find approved, online partners within 10 km using MongoDB’s $near query.'],
    ['Vehicles','Use those partner IDs to select active, approved vehicles of the requested type.']],
  graph: [1,'L224-L247',
    ['Invoice','Start with the invoice selected in the explorer.'],
    ['Journal entry','Follow the reference document back to the matching accounting entry.'],
    ['Payment','Use the accounting document number to find a linked payment.']]
}
export async function open(work,trigger,id) {
  const records=await (await fetch('/work/evidence.json')).json()
  const outside=()=>Math.abs(work.getBoundingClientRect().top)>innerHeight*.48
  if(outside()) return
  const controller=new AbortController()
  const panel=document.createElement('article')
  panel.className='flow'
  panel.innerHTML=`<h2>Architecture<span>.</span></h2>
    <div><select aria-label="Project"></select><button>Close ×</button></div>
    <p>Conceptual data flow · Select a step to trace it. This diagram omits deployment details.</p>
    <ol></ol><div><a>View code ↗</a><a>Open experiment →</a></div>`
  const map=document.createElement('div')
  map.className='node-map'
  map.innerHTML='<svg aria-hidden="true"><polyline/></svg>'
  const line=map.querySelector('polyline')
  const select=panel.querySelector('select')
  const [source,lab]=panel.querySelectorAll('a')
  for(const row of records) if(Object.hasOwn(paths,row.id)) select.add(new Option(row.name,row.id))
  select.value=Object.hasOwn(paths,id)?id:'snapcart'
  let active=0
  const nodes=[0,1,2].map(i=>{
    const item=document.createElement('li')
    const button=document.createElement('button')
    const label=document.createElement('button')
    map.append(label)
    item.append(button)
    panel.querySelector('ol').append(item)
    label.onclick=button.onclick=()=>highlight(i)
    return {button,label,x:i===1?.83:-.68,y:1.43*(1-i)}
  })
  function highlight(index) {
    active=index
    nodes.forEach(({button,label},i)=>{
      for(const el of [button,label]) el.setAttribute('aria-pressed',i===index)
    })
  }
  function populate() {
    const row=records.find(r=>r.id===select.value)
    const [file,lines,...steps]=paths[row.id]
    source.href=row.sources[file].url.split('#')[0]+'#'+lines
    lab.href='/lab/'+row.id+'/'
    nodes.forEach(({button,label},i)=>{
      const detail=document.createElement('span')
      detail.textContent=steps[i][1]
      label.textContent=button.textContent='0'+(i+1)+' · '+steps[i][0]
      button.append(detail)
    })
    highlight(0)
  }
  select.onchange=populate
  populate()
  work.classList.add('inspecting')
  work.append(panel)
  document.body.append(map)
  const fallback=matchMedia('(max-width:960px), (max-height:680px), (prefers-reduced-motion:reduce)')
  function layout() {
    map.hidden=fallback.matches || !document.body.classList.contains('live')
    document.body.classList.toggle('simple-flow',map.hidden)
  }
  const observer=new MutationObserver(layout)
  observer.observe(document.body,{attributeFilter:['class']})
  layout()
  work.scrollIntoView({behavior:'instant'})
  select.focus({preventScroll:true})
  function close(restore) {
    controller.abort()
    observer.disconnect()
    delete work.architecture
    map.remove()
    panel.remove()
    work.classList.remove('inspecting')
    document.body.classList.remove('simple-flow')
    if(restore) trigger.focus({preventScroll:true})
  }
  panel.querySelector('button').onclick=()=>close(true)
  const options={signal:controller.signal}
  fallback.addEventListener('change',layout,options)
  addEventListener('keydown',e=>{
    if(e.key==='Escape' && !document.querySelector('dialog[open]')) close(true)
  },options)
  addEventListener('scroll',()=>{if(outside()) close(false)},options)

  // Partition the 21 × 21 landscape into three 7 × 7 × 3 layers.
  let start,world,point
  work.architecture={
    blend(t) {
      if(map.hidden) return 0
      start??=t
      const fraction=Math.min(1,(t-start)/.65)
      map.style.opacity=fraction
      line.style.strokeDashoffset=-t*22
      return fraction*fraction*(3-2*fraction)
    },
    place(group,cell,i,t,angle,f) {
      world=group
      const index=Math.floor(i/147), node=nodes[index]
      const spin=angle+.6+.18*t+index
      const size=index===active?1.16:1
      const x=(i%7-3)*.155*size,z=(Math.floor(i/7)%7-3)*.155*size
      const y=(Math.floor(i/49)%3-1)*.142*size
      const depth=z*Math.cos(spin)-x*Math.sin(spin)
      cell.position.x+=(node.x+x*Math.cos(spin)+z*Math.sin(spin)-cell.position.x)*f
      cell.position.y+=(node.y+y*Math.cos(.5)-depth*Math.sin(.5)-cell.position.y)*f
      cell.position.z+=(depth*Math.cos(.5)+y*Math.sin(.5)-cell.position.z)*f
      cell.rotation.set(.5*f,spin*f,0)
      cell.scale.set(1+(size-1)*f,cell.scale.y*(1-f)+.116*size*f,1+(size-1)*f)
    },
    project(camera) {
      if(!world || map.hidden) return
      point??=world.position.clone()
      line.setAttribute('points',nodes.map(node=>{
        point.set(node.x,node.y-.45,0).applyMatrix4(world.matrixWorld).project(camera)
        const x=(1+point.x)*innerWidth/2,y=(1-point.y)*innerHeight/2
        node.label.style.left=x+'px'
        node.label.style.top=y+'px'
        return x+','+y
      }).join(' '))
    }
  }
}
