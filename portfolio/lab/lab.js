// The URL contains a scenario ID only. Back and Forward replay without adding history.
function mountExperiment(root, scenarios, initial, draw) {
  const selector = root.querySelector('select')
  const choices = [...root.querySelectorAll('input[type=checkbox]')]
  const result = root.querySelector('.result')
  const custom = new Option('Custom shift','custom')
  custom.disabled = true

  function render(id) {
    const states = scenarios.get(id)
    choices.forEach((choice,i)=>{ choice.checked = states[i] })
    custom.remove()
    if (![...selector.options].some(option=>option.value===id)) selector.add(custom)
    selector.value = custom.isConnected ? 'custom' : id
    const {title, explanation} = draw(states)
    result.querySelector('strong').textContent = title
    result.querySelector('p').textContent = explanation
  }

  function restore() {
    const url = new URL(location.href)
    const ids = url.searchParams.getAll('scenario')
    const valid = ids.length===1 && scenarios.has(ids[0])
    if (ids.length && !valid) {
      url.searchParams.delete('scenario')
      history.replaceState(null,'',url)
    }
    render(valid ? ids[0] : initial)
  }

  function choose(id) {
    if (!scenarios.has(id)) return
    const url = new URL(location.href)
    if (id===initial) url.searchParams.delete('scenario')
    else url.searchParams.set('scenario',id)
    if (url.href!==location.href) history.pushState(null,'',url)
    render(id)
  }

  selector.onchange = ()=>choose(selector.value)
  root.querySelector('#reset').onclick = ()=>choose(initial)
  for (const choice of choices) choice.onchange = ()=>{
    const [id] = [...scenarios].find(([,states])=>choices.every((item,i)=>item.checked===states[i]))
    choose(id)
  }
  window.addEventListener('popstate',restore)
  window.addEventListener('pageshow',restore)
  restore()
  root.querySelector('.interactive').hidden = false
}

const dispatch = document.querySelector('#dispatch')
const shifts = new Map([
  ['normal',[true,false,true]], ['peak',[false,false,true]],
  ['full',[false,false,false]], ['clear',[true,true,true]],
  ['mira',[true,false,false]], ['dev',[false,true,false]],
  ['mira-dev',[true,true,false]], ['dev-noor',[false,true,true]]
])
mountExperiment(dispatch,shifts,'normal',states=>{
  const names = ['Mira','Dev','Noor']
  const available = names.filter((_,i)=>states[i])
  const pins = dispatch.querySelectorAll('.pins g')
  dispatch.querySelectorAll('.signals path').forEach((link,i)=>{
    link.toggleAttribute('hidden',!states[i])
    pins[i].classList.toggle('busy',!states[i])
  })
  const count = available.length
  const list = new Intl.ListFormat('en').format(available)
  return {
    title: count===0 ? 'No eligible couriers' : count+' eligible courier'+(count===1?'':'s'),
    explanation: count===0 ? 'All three are busy. SnapCart saves the order status without creating an assignment.'
      : count===3 ? 'All three qualify for the offer. A courier still needs to accept it.'
      : list+(count===1?' qualifies.':' qualify.')+' Busy couriers are excluded.'
  }
})
