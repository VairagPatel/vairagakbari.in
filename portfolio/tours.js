const paths = {
  recruiter: [
    ['Role','AI Software','Engineer',
      'I’m Vairag Akbari, based in Bengaluru. I build software for retail teams, from the screens staff use to pack orders to the records that explain stock changes.',
      'About me', '/home/#about'],
    ['ELUNO','Tracking','split shipments',
      'At ELUNO, I linked stock allocations at headquarters to receipts across multiple store shipments. I recorded corrections separately so staff could trace the original count even after a mistake.',
      'ELUNO experience', '/experience/#inventory'],
    ['Rydex','Finding','a ride',
      'I built Rydex, a vehicle rental and ride booking platform. Its search checks which nearby partners are online before showing riders the vehicles those partners can offer.',
      'Rydex case study', '/work/rydex/'],
    ['Résumé','My','résumé',
      'For a closer look at my experience, open my résumé. It brings together my work at ELUNO, technical skills and selected projects.',
      'Open résumé', '/resume/'],
    ['Contact','Get in','touch',
      'Have a role in mind? Email me with the team’s focus and a problem you’re hiring someone to solve. I’d love to discuss how I could help.',
      'vairag.techwork@gmail.com', 'mailto:vairag.techwork@gmail.com']
  ],
  engineering: [
    ['Design','Who can offer','a ride?',
      'In Rydex, location belongs to the partner. I first look for approved, online partners within 10 km of the pickup. Their IDs narrow the vehicle search. That saves a second query when nobody qualifies, but it also means distance describes the partner’s location, not a live scooter position.',
      'Rydex search design', '/writing/rydex-nearby-search/'],
    ['Boundary','Test','the cutoff',
      'Open the lab and choose Outside, then On edge. Partner B moves from 10.1 km to exactly 10 km away as you move the pickup. The match count rises from one to two. The lab uses a flat grid so you can isolate the boundary. The real query uses spherical distance.',
      'Try the radius demo', '/lab/rydex/'],
    ['Failure','The closest scooter','is offline',
      'Reset the demo. C is only 2 km away, yet A at 8 km is the sole match. A distance-only filter would offer a ride that C cannot provide. Widen the radius to 15 km. B joins the results while C stays excluded.',
      'Reproduce in the lab', '/lab/rydex/'],
    ['Source','Trace','the two queries',
      'Follow $near in User.find through to partnerIds. An empty list returns HTTP 200 with an empty array. Otherwise Vehicle.find checks ownership, type, approval and active status. The owner filter uses $in, so the vehicle results do not inherit the partners’ distance order.',
      'Read route.ts · lines 17–46', 'https://github.com/VairagPatel/Rydex/blob/1f9264e22ee3a4c7d46549d3f72783e62451935a/rydex/src/app/api/vehicles/near-by/route.ts#L17-L46']
  ]
}

const params = new URLSearchParams(location.search)
const tour = params.get('tour')
document.querySelector('.tour-links').hidden=false
if (Object.hasOwn(paths,tour)) {
  const steps = paths[tour]
  const raw = params.get('step')
  const step = /^[1-9]\d*$/.test(raw) && Number(raw)<=steps.length ? Number(raw) : 1
  const referrer = document.referrer ? new URL(document.referrer) : null
  const inside = referrer?.origin===location.origin ? referrer : null
  const arrivedFromStep = !!inside?.searchParams.has('tour')
  // Exit returns to the 3D section or the page the tour was opened from. Only these names are accepted.
  const sections = ['top','about','experience','work','skills','system-design','life','contact']
  const pages = ['/work/','/experience/','/lab/','/writing/','/ask/','/resume/','/life/']
  let from = params.get('from')
  if (from===null && !arrivedFromStep && pages.includes(inside?.pathname)) from = inside.pathname
  const origin = sections.includes(from) || pages.includes(from) ? from : ''
  const exit = sections.includes(origin) ? '/home/#'+origin : origin || '/'
  const url = n => '/?tour='+tour+'&step='+n+(origin?'&from='+origin:'')
  if (raw!==null && raw!==String(step) || origin && !params.has('from')) history.replaceState(history.state,'',url(step))

  const [,lead,accent,copy,label,href] = steps[step-1]
  const title = lead+' '+accent
  const name = tour==='recruiter'?'Recruiter':'Engineering'
  document.title = name+' tour · '+step+' of '+steps.length+' · '+title
  const guide = document.querySelector('#guide').content
  const get = selector => guide.querySelector(selector)
  const element = (tag,text,className='') => Object.assign(document.createElement(tag),{textContent:text,className})
  get('small').textContent = name+' tour · '+step+' / '+steps.length
  // Every step is a link, so a visitor can skip ahead or go back without walking through.
  steps.forEach(([short],i)=>{
    const item = element('li','',i<step?'done':'')
    const link = element('a','')
    link.href = url(i+1)
    if (i+1===step) link.setAttribute('aria-current','step')
    link.append(element('span','Step '+(i+1)+' of '+steps.length+': ','sr'),short)
    item.append(link)
    get('#progress').append(item)
  })
  const heading = get('h1')
  heading.replaceChildren(lead+' ',element('span',accent,'accent'))
  get('p').textContent=copy
  const evidence = get('#evidence')
  evidence.textContent=label+' ↗'
  evidence.href=href
  get('#exit').href=exit
  get('#back').href=step===1?exit:url(step-1)
  get('#next').textContent=step===steps.length?'Finish ✓':'Next →'
  get('#next').href=step===steps.length?exit:url(step+1)
  get('#upnext').textContent=step===steps.length?'Last step':'Up next: '+steps[step][1]+' '+steps[step][2]
  document.body.className='tour'
  document.body.replaceChildren(guide)

  // Back from the evidence returns to its link. A new step starts at its heading. Nothing advances by itself.
  const forget = () => {
    const {tourEvidence,...state} = history.state||{}
    history.replaceState(state,'')
  }
  if (history.state?.tourEvidence) {
    forget()
    evidence.focus()
  } else if (arrivedFromStep) heading.focus({preventScroll:true})
  evidence.addEventListener('click',event=>{
    if (event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||evidence.protocol==='mailto:') return
    history.replaceState({...history.state,tourEvidence:true},'')
  })
  // A page restored from memory kept its focus. Only drop the note.
  addEventListener('pageshow',event=>{if(event.persisted && history.state?.tourEvidence) forget()})
}
