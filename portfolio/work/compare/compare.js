const scenarios = {
  rydex: {
    state: 'Rydex checks which approved, online partners are within 10 km of pickup, then finds their vehicles. The query does not show how often partner locations update.',
    failure: 'Move the pickup point until partner B falls just outside the search radius.',
    demo: '?x=9'
  },
  snapcart: {
    state: 'The order holds payment status. The courier’s user record holds location. Live update frequency is undocumented in these routes.',
    failure: 'Disconnect the courier in the simulator and watch what happens to the last known position.',
    demo: '?scenario=offline'
  },
  graph: {
    state: 'The tracer reads links between loaded documents. Live synchronization with SAP is undocumented in the reviewed code.',
    failure: 'Inspect a delivery with no matching billing item in the sample data.',
    demo: '?case=missing'
  }
}

// Problem, decision, limitation and outcome match the case studies. The rest is supporting detail.
const rows = [
  ['Problem','problem'], ['Decision','decision'], ['Limitation','limitation'], ['Outcome · shipped','outcome'],
  ['Proposed · not built','proposal'], ['My role','contribution'], ['State','state'],
  ['Failure case','failure'], ['Evidence','reviewed']
]

function add(parent, tag, text, href) {
  const element = document.createElement(tag)
  element.textContent = text
  if (href) element.href = href
  parent.append(element)
  return element
}

function answer(section, project, key) {
  const {id, name, sources, caseStudy} = project
  const cell = add(section, 'div', '')
  add(cell, 'h3', name)
  if (key === 'reviewed') {
    add(cell, 'p', 'Reviewed ' + project.reviewed + ' · ' + project.commit.slice(0,7))
    for (const source of sources) add(cell, 'a', source.label + ' ↗', source.url)
    return
  }
  add(cell, 'p', project[key] || scenarios[id][key] || 'Undocumented')
  if (key === 'failure') {
    add(cell, 'a', 'Try ' + name + ' demo →', '/lab/' + id + '/' + scenarios[id].demo)
  } else if (key === 'contribution') {
    add(cell, 'a', 'Portfolio account →', caseStudy)
  } else if (key !== 'proposal') {
    const source = key === 'state' ? sources.at(-1) : sources[0]
    add(cell, 'a', source.label + ' ↗', source.url)
  }
}

function start(entries) {
  const projects = new Map(entries.filter(p => Object.hasOwn(scenarios,p.id)).map(p => [p.id,p]))
  if (projects.size !== 3) throw Error('Incomplete evidence')
  const left = document.querySelector('#left')
  const right = document.querySelector('#right')
  const answers = document.querySelector('#answers')
  for (const field of [left,right]) {
    for (const project of projects.values()) field.add(new Option(project.name,project.id))
    field.onchange = () => show(left.value,right.value,true)
  }

  function show(a,b,push) {
    const invalid = !projects.has(a) || !projects.has(b) || a === b
    if (invalid) [a,b] = ['rydex','snapcart']
    const next = new URLSearchParams({left:a,right:b})
    // Keep the gallery filters so the way back restores them.
    const current = new URLSearchParams(location.search)
    for (const name of ['q','tech','category']) if (current.has(name)) next.set(name,current.get(name))
    const query = '?' + next
    if (location.search !== query) {
      history[push ? 'pushState' : 'replaceState'](null,'',query)
    }
    left.value = a
    right.value = b
    for (const option of left.options) option.disabled = option.value === b
    for (const option of right.options) option.disabled = option.value === a
    const pair = [projects.get(a),projects.get(b)]
    document.querySelector('#status').textContent = pair.map(p => p.name).join(' / ') + ' · Demos use synthetic data.'
    answers.replaceChildren()
    for (const [title,key] of rows) {
      const section = add(answers,'section','')
      section.dataset.key = key
      add(section,'h2',title)
      for (const project of pair) answer(section,project,key)
    }
  }

  function restore() {
    const params = new URLSearchParams(location.search)
    show(params.get('left'),params.get('right'),false)
  }
  document.querySelector('#swap').onclick = () => show(right.value,left.value,true)
  window.addEventListener('popstate',restore)
  restore()
  document.querySelector('#choices').hidden = false
}

fetch('/work/evidence.json').then(response => response.json()).then(start).catch(() => {
  document.querySelector('#status').textContent = 'Project evidence unavailable. Reload or open the case studies from Projects.'
})
