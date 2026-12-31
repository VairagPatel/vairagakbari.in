// Editorial copy and verified demos stay independent of the public API snapshot.
const projects={
  snapcart:['SnapCart','Commerce','Follow a grocery order from payment through dispatch to a one-time delivery code.','Next.js|TypeScript|MongoDB|Socket.IO|Razorpay|Leaflet','snapcart','snapcart-pink.vercel.app'],
  Rydex:['Rydex','Mobility','Find vehicles within 10 km, review partners and confirm both ends of a rental.','Next.js|TypeScript|MongoDB|Leaflet|Socket.IO','rydex'],
  'context-graph-system':['SAP Graph Explorer','AI','Trace an SAP order across documents and investigate gaps with natural-language questions.','React|JavaScript|Groq|Llama 3.3','graph','dodge-ai-sooty.vercel.app'],
  TwinMind:['TwinMind','AI','Turn live meeting transcripts into contextual suggestions.'],
  Invoizo:['Invoizo','Business','Manage invoices, GST calculations and payments.',null,null,'invoizoo.netlify.app'],
  'Shopify-POS':['Eluno Store Studio','Commerce','A billing demo that keeps orders, refunds and inventory in Shopify.','HTML|Shopify'],
  TaskFlow:['TaskFlow','Business','Assign tasks and track team progress with role-based access.'],
  'VyaparFlow-AI':['VyaparFlow AI','Business','Architecture and initial foundation. Authentication and business workflows are still planned.'],
  quickdrop:['QuickDrop','Commerce','Delivery platform connecting riders, customers and store managers.','TypeScript',null,'quickdrop-web.vercel.app'],
  'quickdrop-web':['QuickDrop Web','Commerce','Store administration dashboard for QuickDrop.'],
  'quickdrop-api':['QuickDrop API','Commerce','Backend service for QuickDrop.'],
  'quickdrop-mobile':['QuickDrop Mobile','Commerce','Mobile client for QuickDrop.'],
  'Figure-N-Fit':['Figure N Fit','Web','A recreation of the Figure N Fit website.',null,null,'figure-n-fit.vercel.app'],
  'Lumi.AI':['Lumi.AI','AI','Generate stylized artwork with AI.'],
  'Support-Ticket-System':['Support Ticket System','Business','A Python project for handling support tickets.'],
  'Finance-Data-Processing-and-Access-Control-Backend':['Financial data access','Business','Java backend for financial data processing and access control.'],
  'Salon-Appointment-Booking':['Salon booking','Business','Appointment booking for a salon.'],
  'Lung-Cancer-Prediction':['Lung cancer prediction','AI','An exploratory prediction notebook.'],
  'gemini-chatbot':['Gemini chatbot','AI','A conversational interface for Gemini.'],
  'gemini-chatbot-backend':['Gemini backend','AI','Java service for the Gemini chatbot.'],
  'gemini-chatbot-frontend':['Gemini frontend','AI','Web client for the Gemini chatbot.'],
  Connect4:['Connect 4','Games','A board game project in Go.'],
  'vairagakbari.in':['This portfolio','Web','An eight-section 3D journey through my engineering work.','HTML|JavaScript|Three.js'],
  Portfolio:['Portfolio','Web','An earlier HTML portfolio.'],
  'portfolio-vairag':['Portfolio in TypeScript','Web','A TypeScript portfolio project.'],
  'DSA-Practice':['DSA practice','Learning','Data structures and algorithms in Java.'],
  Leetcode:['LeetCode','Learning','My collection of coding interview solutions.'],
  'GFG-Solution':['GeeksforGeeks','Learning','Solutions to programming exercises.'],
  Assignments_VIT_Fullstack_Development_MongoDB:['VIT full-stack assignments','Learning','Full-stack development coursework at VIT.','JavaScript|MongoDB']
}
function drawing(index){
  const lines=Array.from({length:24},(_,i)=>{
    if(index===0) return `<rect x="-62" y="-44" width="124" height="88" rx="16" transform="translate(${i*3-34} ${21-i*1.8}) rotate(-26)"/>`
    if(index===1) return `<ellipse rx="80" ry="32" transform="rotate(${i*7.5})"/>`
    return `<path d="M-138 28 Q-60 ${-184+i*9} 0 0 T138 -28" transform="rotate(${i*2-24})"/>`
  }).join('')
  return '<svg aria-hidden="true" viewBox="-160 -100 320 200"><g>'+lines+'</g></svg>'
}
const {headings}=require('./evidence.cjs')
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
// Decision summary, pinned sources and next steps for projects in the evidence index.
function review(entry,entries){
  const other=entries[(entries.indexOf(entry)+1)%entries.length]
  const rows=headings.map(([key,title])=>`<div><dt>${title}</dt><dd>${escape(entry[key])}</dd></div>`).join('')
  const sources=entry.sources.map(s=>`<a href="${s.url}">${escape(s.label)} ↗ <code>${entry.commit.slice(0,7)}</code></a>`).join('')
  return `<dl>${rows}</dl>
      <div class="sources"><b>Pinned source</b>${sources}</div>
      <nav class="paths" aria-label="Explore ${escape(entry.name)}"><a href="/work/${entry.id}/#evidence">Evidence</a>
      <a href="/lab/${entry.id}/">Lab</a><a href="/home/?architecture=${entry.id}#work">Architecture</a>
      <a href="/work/compare/?left=${entry.id}&amp;right=${other.id}">Compare</a></nav>`
}
module.exports=function gallery(repos,entries=[]){
  const records=new Map(repos.map(r=>[r.name,r]))
  return Object.entries(projects).filter(([key])=>records.has(key)).map(([key,entry],i)=>{
    const r=records.get(key)
    const [title,category,summary,stack,slug,demo]=entry
    const status=r.archived?'Archived':key==='VyaparFlow-AI'?'Planning':'Public'
    const date=Date.parse(r.pushed)
    const activity=Number.isFinite(date)?'Last push '+new Date(date).toISOString().slice(0,10):''
    const tech=escape(stack||r.language||'')
    const reviewed=entries.find(e=>e.id===slug)
    return `<article data-category="${category}" data-stack="${tech}" data-repo="${key}">
      ${slug?drawing(i):''}<div class="info">
      <small>${category} · ${status}</small><h2>${title}</h2><p>${summary}</p>
      ${reviewed?review(reviewed,entries):''}
      <div class="stack">${tech.split('|').join(' · ')}</div>
      <div class="links">${slug?'<a class="case-link" href="/work/'+slug+'/">Case study →</a>':''}
      <a href="https://github.com/VairagPatel/${key}">GitHub ↗</a>
      ${demo?'<a href="https://'+demo+'/">Demo ↗</a>':''}</div>
      <span>${activity}</span></div></article>`
  }).join('\n')
}
