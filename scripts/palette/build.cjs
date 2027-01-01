const fs=require('node:fs')
const path=require('node:path')

// Only index destinations that survived the public build.
const {examples,answers}=require('./examples.cjs')
// Search results and Ask answers are grouped under the same names, in this order.
const destinations=[['snapcart','SnapCart'],['rydex','Rydex'],['graph','SAP Graph Explorer'],
  ['experience','Experience and résumé'],['tours','Tours and comparisons'],['writing','Writing'],
  ['site','Site pages'],['home','3D portfolio'],['more','More projects']]
function destination({url,kind}){
  if(kind==='Section') return 'home'
  if(kind==='Tour'||kind==='Comparison') return 'tours'
  const project=url.match(/^\/(?:work|lab)\/(snapcart|rydex|graph)\/|^\/home\/\?architecture=(snapcart|rydex|graph)|^\/writing\/(snapcart|rydex|graph)-/)
  if(project) return project.slice(1).find(Boolean)
  if(url.startsWith('https://')) return 'more'
  if(url.startsWith('/writing/')) return 'writing'
  if(/^\/(resume|experience)\/|^\/system-design/.test(url)) return 'experience'
  return 'site'
}
function index(read, reviewed=[]){
  const actions=[]
  const pages=[...read('sitemap.xml').matchAll(/<loc>https:\/\/vairagakbari\.in(.*?)<\/loc>/g)].map(m=>m[1])
  const add=(label,url,kind,command='',tags='')=>{
    if(actions.some(a=>a.url===url)) return
    if(command&&actions.some(a=>a.command===command)) throw Error('Duplicate command '+command)
    actions.push({label,url,kind,command,tags})
  }
  const shortcuts=[
    ['Engineering Lab','/lab/','lab','SnapCart dispatch demo'],
    ['Projects','/work/','projects'],['Résumé','/resume/','resume'],
    ['Writing','/writing/','writing'],['Ask Vairag','/ask/','ask'],
    ['Experience timeline','/experience/','timeline'],['Campus gallery','/life/','gallery'],
    ['Parcel routing walkthrough','/system-design.html','routing'],
    ['Portfolio entrance','/','landing']
  ]
  for(const [label,url,command] of shortcuts){
    if(!pages.includes(url)) throw Error('Missing navigation target '+url)
    add(label,url,'Page',command)
  }
  const pdf=read('resume/index.html').match(/href="([^"]+\.pdf)" download/)[1]
  add('Download résumé PDF','/resume/'+pdf,'Download','pdf')
  for(const [,id,label] of read('home/index.html').matchAll(/<section id="([^"]+)" data-label="([^"]+)"/g)){
    add(label,'/home/#'+id,'Section',id==='top'?'home':id)
  }
  for(const [,category,stack,repo,card] of read('work/index.html').matchAll(/<article data-category="([^"]+)" data-stack="([^"]*)" data-repo="([^"]+)">([\s\S]*?)<\/article>/g)){
    const title=card.match(/<h2>(.*?)<\/h2>/)[1]
    const story=card.match(/class="case-link" href="([^"]+)"/)?.[1]
    const github=card.match(/href="(https:\/\/github.com\/VairagPatel\/[\w.-]+)"/)[1]
    add(title,story||github,story?'Case study':'GitHub',story?story.split('/')[2]:'',repo+' '+category+' '+stack)
  }
  for(const {id,name,caseStudy} of JSON.parse(read('work/evidence.json'))){
    add(name+' · Review evidence',caseStudy,'Evidence',id+'-evidence','source code proof')
  }
  for(const url of pages.filter(url=>url.startsWith('/writing/')&&url!=='/writing/')){
    const title=read(url.slice(1)+'index.html').match(/<h1>(.*?)<\/h1>/)[1]
    add(title.replaceAll('&amp;','&'),url,'Article','',url)
  }
  if(pages.includes('/lab/rydex/')) add('Rydex radius playground','/lab/rydex/','Lab','radius','nearby search map')
  if(pages.includes('/lab/snapcart/')) add('SnapCart delivery simulator','/lab/snapcart/','Lab','delivery','tracking disconnect replay')
  if(pages.includes('/lab/graph/')) add('SAP reasoning playground','/lab/graph/','Lab','trace','AI graph missing invoice')
  for(const item of examples(read,pages)){
    const {label,url,kind,command,prompts}=item
    add(label,url,kind,command,prompts.join(' '))
    actions.at(-1).prompts=prompts
    reviewed.push(item)
  }
  const names=new Map(destinations)
  for(const action of actions){
    action.group=destination(action)
    // A search for a project finds everything about it, whatever each label says.
    if(['snapcart','rydex','graph'].includes(action.group)) action.tags+=' '+names.get(action.group)
  }
  return actions
}
function install(output){
  const read=file=>fs.readFileSync(path.join(output,file),'utf8')
  const source=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
  const reviewed=[]
  const data=index(read,reviewed)
  const prompts=reviewed.flatMap(({command,prompts})=>prompts.map(q=>[q,'example-'+command]))
  fs.writeFileSync(path.join(output,'ask/match.js'),'const examples='+JSON.stringify(prompts)+'\n'+read('ask/match.js'))
  let ask=read('ask/index.html')
  for(const group of new Set(reviewed.map(item=>item.group))){
    const slot='<!--answers:'+group+'-->'
    if(!ask.includes(slot)) throw Error('Missing Ask group '+group)
    ask=ask.replace(slot,()=>answers(reviewed.filter(item=>item.group===group)))
  }
  fs.writeFileSync(path.join(output,'ask/index.html'),ask)
  // Make the cross-document transition opt-in available before first paint.
  const motion='<style>'+read('motion.css')+'</style>'
  const template='<style>'+source('palette.css')+'</style>'+source('panel.html')
  const bundle='const actions='+JSON.stringify(data)+'\nconst destinations='+JSON.stringify(destinations)+'\nconst template='+JSON.stringify(template)+'\n'+source('client.js')
  fs.writeFileSync(path.join(output,'commands.js'),bundle)
  for(const file of fs.readdirSync(output,{recursive:true}).filter(f=>f.endsWith('.html'))){
    fs.writeFileSync(path.join(output,file),read(file)
      .replace('</head>',()=>motion+'</head>')
      .replace('</body>','<script type="module" src="/commands.js"></script></body>'))
  }
}
module.exports={index,install,destinations}
