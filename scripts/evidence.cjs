const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {escape} = require('./social.cjs')
const records = require('../config/project-evidence.json')
const snapshot = require('../config/public-repos.json')
const approvedFiles = {
  rydex:['rydex/src/app/api/vehicles/near-by/route.ts'],
  snapcart:['snapcart/src/app/api/user/payment/route.ts','snapcart/src/app/api/socket/update-location/route.ts'],
  graph:['src/App.jsx']
}
const projects = new Map([['rydex','Rydex'],['snapcart','snapcart'],['graph','context-graph-system']])

// Only the reviewed fields and pinned public files can cross the publish boundary.
function index(rows, repos, read) {
  const seen = new Set()
  return rows.filter(row=>!row.draft).map(row=>{
    const {id,commit,reviewed} = row
    const repo = projects.get(id)
    assert(repo && !seen.has(id),'Unknown or duplicate project ID')
    seen.add(id)
    assert(snapshot.some(r=>r.name===repo) && repos.some(r=>r.name===repo),'Missing public repository: '+repo)
    assert(/^[a-f0-9]{40}$/.test(commit),'Expected a pinned commit')
    assert(/^\d{4}-\d{2}-\d{2}$/.test(reviewed) && new Date(reviewed).toISOString().startsWith(reviewed),'Invalid review date')
    const route = '/work/'+id+'/'
    const html = read(route+'index.html')
    assert(html.includes('id="evidence"') && html.includes('https://github.com/VairagPatel/'+repo+'"'),'Missing case study anchor or repository')
    const entry = {id,caseStudy:route+'#evidence',reviewed,commit}
    for(const key of ['name','problem','contribution','decision','outcome','limitation','proposal']) {
      const text = row[key]
      assert(typeof text==='string' && text.trim() && !/[<>/\\]|https?:|@/.test(text),'Invalid public text')
      // The radius is the only reviewed quantitative claim.
      const prose = id==='rydex' && key==='decision' ? text.replace(/\b10 km\b/,'') : text
      assert(!/[0-9%]/.test(prose),'Unsupported metric')
      entry[key] = text
    }
    assert(row.sources.length,'Expected source evidence')
    entry.sources = row.sources.map(({label,file,lines})=>{
      assert(approvedFiles[id].includes(file),'Invalid public path')
      assert(/^[A-Za-z ]+$/.test(label) && lines.length===2 && lines.every(Number.isSafeInteger) && lines[0]>0 && lines[1]>=lines[0],'Invalid source range')
      const url = 'https://github.com/VairagPatel/'+repo+'/blob/'+commit+'/'+file+'#L'+lines.join('-L')
      return {label,url}
    })
    return entry
  })
}

// The same four headings, in the same order, on cards, case studies and the comparison.
const headings = [['problem','Problem'],['decision','Decision'],['limitation','Limitation'],['outcome','Outcome · shipped']]

function summary(entry) {
  return `<section class="glance" aria-labelledby="glance-title"><h2 id="glance-title">At a glance</h2><div>
  ${headings.map(([key,title])=>`<article id="${key}"><h3>${title}</h3><p>${escape(entry[key])}</p></article>`).join('\n  ')}
  </div></section>`
}

const citation = (entry,s)=>`<a href="${s.url}">${escape(s.label)} ↗ <code>${entry.commit.slice(0,7)} · ${s.url.split('#')[1]}</code></a>`

function render(entry, entries) {
  const date = new Date(entry.reviewed).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
  return `<aside id="evidence" aria-labelledby="evidence-title">
  <div class="stamp">Source review · <time datetime="${entry.reviewed}">${date}</time></div>
  <h2 id="evidence-title">Check the code</h2>
  <p>Each link opens the reviewed lines at a pinned commit.</p>
  <div class="sources">${entry.sources.map(s=>citation(entry,s)).join('')}</div>
  <div class="proof"><div><h3>My role · portfolio account</h3><p>${escape(entry.contribution)}</p></div>
  <div class="proposal"><h3>Proposed · not in the reviewed code</h3><p>${escape(entry.proposal)}</p></div></div>
  <div class="more-proof">Other reviews ${entries.filter(e=>e.id!==entry.id).map(e=>`<a href="${e.caseStudy}">${escape(e.name)} →</a>`).join('')}</div>
</aside>`
}
const reader = output=>file=>fs.readFileSync(path.join(output,file),'utf8')
const load = (output,repos)=>index(records,repos,reader(output))
function publish(output,repos) {
  const read = reader(output)
  const entries = load(output,repos)
  fs.writeFileSync(path.join(output,'work/evidence.json'),JSON.stringify(entries))
  for(const entry of entries) {
    const file = 'work/'+entry.id+'/index.html'
    fs.writeFileSync(path.join(output,file),read(file)
      .replace('<section id="glance"></section>',()=>summary(entry))
      .replace('<aside id="evidence"></aside>',()=>render(entry,entries))
      .replace('</head>',()=>'<style>'+read('work/evidence.css')+'</style></head>'))
  }
}
module.exports = {index,load,publish,headings}
