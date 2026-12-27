const paths = {
  recruiter: [
    ['AI Software Engineer',
      'I’m Vairag Akbari, based in Bengaluru. I build software for retail teams, from the screens staff use to pack orders to the records that explain stock changes.',
      'About me', '/home/#about'],
    ['Tracking split shipments',
      'At ELUNO, I linked stock allocations at headquarters to receipts across multiple store shipments. I recorded corrections separately so staff could trace the original count even after a mistake.',
      'ELUNO experience', '/experience/'],
    ['Finding a ride',
      'I built Rydex, a vehicle rental and ride booking platform. Its search checks which nearby partners are online before showing riders the vehicles those partners can offer.',
      'Rydex case study', '/work/rydex/'],
    ['My résumé',
      'For a closer look at my experience, open my résumé. It brings together my work at ELUNO, technical skills and selected projects.',
      'Open résumé', '/resume/'],
    ['Get in touch',
      'Have a role in mind? Email me with the team’s focus and a problem you’re hiring someone to solve. I’d love to discuss how I could help.',
      'vairag.techwork@gmail.com', 'mailto:vairag.techwork@gmail.com']
  ],
  engineering: [
    ['Who can offer a ride?',
      'In Rydex, location belongs to the partner. I first look for approved, online partners within 10 km of the pickup. Their IDs narrow the vehicle search. That saves a second query when nobody qualifies, but it also means distance describes the partner’s location, not a live scooter position.',
      'Rydex search design', '/writing/rydex-nearby-search/'],
    ['Test the cutoff',
      'Open the lab and choose Outside, then On edge. Partner B moves from 10.1 km to exactly 10 km away as you move the pickup. The match count rises from one to two. The lab uses a flat grid so you can isolate the boundary. The real query uses spherical distance.',
      'Try the radius demo', '/lab/rydex/'],
    ['The closest scooter is offline',
      'Reset the demo. C is only 2 km away, yet A at 8 km is the sole match. A distance-only filter would offer a ride that C cannot provide. Widen the radius to 15 km. B joins the results while C stays excluded.',
      'Reproduce in the lab', '/lab/rydex/'],
    ['Trace the two queries',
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
  const from = params.get('from')
  const exit = ['top','about','experience','work','skills','system-design','life','contact'].includes(from) ? '/home/#'+from : '/'
  const url = n => '/?tour='+tour+'&step='+n+(exit==='/'?'':'&from='+from)
  if (raw!==null && raw!==String(step)) history.replaceState(null,'',url(step))

  const [title,copy,label,href] = steps[step-1]
  const name = tour==='recruiter'?'Recruiter':'Engineering'
  document.title = name+' tour · '+step+' of '+steps.length+' · '+title
  const guide = document.querySelector('#guide').content
  const get = selector => guide.querySelector(selector)
  get('small').textContent = name+' tour · '+step+' / '+steps.length
  steps.forEach((_,i)=>{
    const bar = document.createElement('i')
    if(i<step) bar.className='filled'
    get('#progress').append(bar)
  })
  get('h1').textContent=title
  get('p').textContent=copy
  get('#evidence').textContent=label+' ↗'
  get('#evidence').href=href
  get('#exit').href=exit
  get('#back').href=step===1?exit:url(step-1)
  get('#next').textContent=step===steps.length?'Finish ✓':'Next →'
  get('#next').href=step===steps.length?exit:url(step+1)
  document.body.className='tour'
  document.body.replaceChildren(guide)
}
