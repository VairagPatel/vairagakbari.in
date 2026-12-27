const fs=require('node:fs')
const path=require('node:path')

// Only index destinations that survived the public build.
const {examples,answers}=require('./examples.cjs')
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
  return actions
}
function install(output){
  const read=file=>fs.readFileSync(path.join(output,file),'utf8')
  const source=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
  const reviewed=[]
  const data=index(read,reviewed)
  const prompts=reviewed.flatMap(({command,prompts})=>prompts.map(q=>[q,'example-'+command]))
  fs.writeFileSync(path.join(output,'ask/match.js'),'const examples='+JSON.stringify(prompts)+'\n'+read('ask/match.js'))
  fs.writeFileSync(path.join(output,'ask/index.html'),read('ask/index.html').replace('<details id="eluno">',()=>answers(reviewed)+'<details id="eluno">'))
  // Make the cross-document transition opt-in available before first paint.
  const motion='<style>'+read('motion.css')+'</style>'
  const template='<style>'+source('palette.css')+'</style>'+source('panel.html')
  const bundle='const actions='+JSON.stringify(data)+'\nconst template='+JSON.stringify(template)+'\n'+source('client.js')
  fs.writeFileSync(path.join(output,'commands.js'),bundle)
  for(const file of fs.readdirSync(output,{recursive:true}).filter(f=>f.endsWith('.html'))){
    fs.writeFileSync(path.join(output,file),read(file)
      .replace('</head>',()=>motion+'</head>')
      .replace('</body>','<script type="module" src="/commands.js"></script></body>'))
  }
}
module.exports={index,install}
