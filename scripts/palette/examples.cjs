const {escape}=require('../social.cjs')

const scenarios={
  rydex:{
    command:'cutoff', query:'x=10', label:'Geographic cutoff',
    prompts:['What happens at the 10 km cutoff?', 'How does Rydex handle geographic cutoffs?', 'What is the Rydex radius?', 'What happens at the boundary?', 'How far does Rydex search?', 'What happens outside the radius?', 'geographic cutoff','geographic cutoffs','10 km radius'],
    answer:'Rydex searches for online, approved partners within 10 km of pickup. In the demo, B qualifies at exactly 10 km. Choose Outside to see B drop out at 10.1 km.'
  },
  snapcart:{
    command:'disconnect', query:'scenario=offline', label:'Lost connection',
    prompts:['What if tracking loses connection?', 'What happens if SnapCart goes offline?', 'What happens when the connection drops?', 'What if the connection is lost?', 'How does SnapCart handle lost connections?', 'What happens if tracking disconnects?', 'lost connection','lost connections','tracking offline'],
    answer:'In the simulator, the courier can keep moving while the customer sees the last known location. Reconnect to catch up. The public code shows how SnapCart saves location updates.'
  },
  graph:{
    command:'invoice', query:'case=missing', label:'Missing invoice',
    prompts:['What if an invoice is missing?', 'How does SAP handle missing invoices?', 'What happens when an invoice is missing?', 'Can a payment prove delivery?', 'What if the invoice is missing?', 'missing invoice','missing invoices','missing bill'],
    answer:'The sample payment links to a journal entry, but the missing invoice breaks the path back to the delivery. The records cannot establish whether that delivery was paid.'
  }
}

function examples(read,pages){
  const entries=JSON.parse(read('work/evidence.json'))
  const proof=id=>entries.filter(entry=>entry.id===id).map(entry=>['Review evidence',entry.caseStudy])
  const items=[]
  for(const {id,name,decision} of entries){
    const demo=scenarios[id]
    if(!demo) continue
    const route='/lab/'+id+'/'
    if(pages.includes(route)){
      items.push({...demo,label:name+' · '+demo.label,kind:'Scenario',url:route+'?'+demo.query,group:id,evidence:proof(id)})
    }
    if(pages.includes('/home/')&&read('home/index.html').includes('id="explore"')){
      items.push({command:id+'-flow',label:name+' architecture',kind:'Architecture',
        url:'/home/?architecture='+id+'#work',group:id,evidence:proof(id),answer:decision,
        prompts:['Show me the '+name+' architecture',id+' architecture','How does '+name+' work?']})
    }
  }
  for(const role of ['recruiter','engineering']){
    const url='/?tour='+role
    if(read('index.html').includes('href="'+url+'"')){
      const label=role==='recruiter'?'Recruiter tour':'Engineering tour'
      items.push({command:role,label,kind:'Tour',url,group:'tours',prompts:['Start the '+label,label],
        evidence:role==='recruiter'?[['Experience timeline','/experience/']]:proof('rydex'),
        answer:role==='recruiter'?'Walk through my role, a project, résumé and contact details.':'Follow a Rydex design decision from the radius demo to the source code.'})
    }
  }
  if(read('work/index.html').includes('href="/work/compare/"') && read('work/compare/index.html').includes('id="answers"')){
    for(const [i,left] of entries.entries()){
      for(const right of entries.slice(i+1)){
        const label='Compare '+left.name+' and '+right.name
        items.push({command:left.id+'-'+right.id,label,kind:'Comparison',group:'tours',
          url:'/work/compare/?left='+left.id+'&right='+right.id,
          evidence:[left,right].map(entry=>[entry.name+' evidence',entry.caseStudy]),
          prompts:[label,'Compare '+right.name+' and '+left.name,left.name+' vs '+right.name],
          answer:'See how the projects handle state and failures, with sources for each design decision.'})
      }
    }
  }
  return items.sort((a,b)=>Number(b.kind==='Scenario')-Number(a.kind==='Scenario'))
}

function answers(items){
  return items.map(({command,prompts,answer,evidence,url,kind})=>
    `<details id="example-${command}"><summary>${escape(prompts[0])}</summary>
<p>${escape(answer)}</p>
${evidence.map(([label,href])=>`<a href="${escape(href)}">${escape(label)}</a>`).join('')}<a href="${escape(url)}">${kind==='Scenario'?'Try this example':'Open '+kind.toLowerCase()}</a></details>`
  ).join('\n')
}
module.exports={examples,answers}
