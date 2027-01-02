// Print the findings in one or more audit.json files, grouped so one cause appears once.
const fs=require('node:fs')
for(const file of process.argv.slice(2)){
  const r=JSON.parse(fs.readFileSync(file))
  console.log('=== '+file+' ('+r.browser+') ===')
  const groups=new Map()
  const add=(key,where)=>{if(!groups.has(key)) groups.set(key,[]);groups.get(key).push(where)}
  for(const p of r.pages){
    const where=p.route+' '+p.size+'/'+p.theme
    if(p.error) add('ERROR '+p.error,where)
    for(const v of p.violations||[]) add('axe '+v.id+' ['+v.impact+'] '+v.nodes.join(' | '),where)
    for(const m of p.problems) add(m,where)
    for(const n of p.flatContrast||[]) add('contrast without background images: '+n,where)
    if(p.overflow>0) add('overflow '+p.wide.join(' '),where+' +'+p.overflow+'px')
    if(p.h1!==1) add('h1 count '+p.h1,where)
    if(p.main!==1) add('main count '+p.main,where)
    for(const t of p.tall||[]) add('fixed element over 30% of the height: '+t.el+' '+t.h+'px',where)
  }
  for(const k of r.keyboard){
    const where=k.route+' '+k.size
    if(k.error) add('ERROR '+k.error,where)
    for(const n of k.offscreen) add('focus off screen: '+n,where)
    for(const n of k.covered) add('focus covered: '+n,where)
    for(const n of k.unmarked) add('no focus indicator: '+n,where)
    if(k.trapped) add('keyboard trap',where)
    if(k.skip===false) add('skip link does not move focus',where)
  }
  for(const a of r.anchors?.hidden||[]) add('anchor target hidden: '+a.why,a.target+' '+a.size)
  for(const b of r.links.broken) add('broken link '+b.link+' ('+b.why+')',b.from)
  for(const [key,where] of [...groups].sort((a,b)=>b[1].length-a[1].length))
    console.log(where.length+'x  '+key+'\n      e.g. '+where.slice(0,3).join(', '))
  console.log('pages '+r.pages.length+', keyboard passes '+r.keyboard.length+', focus stops '+r.keyboard.reduce((n,k)=>n+k.stops,0)+
    ', links '+r.links.checked+', broken '+r.links.broken.length+', anchor visits '+(r.anchors?.checked||0)+', distinct findings '+groups.size)
}
