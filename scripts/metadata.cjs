const fs=require('node:fs')
const path=require('node:path')
const {card,escape}=require('./social.cjs')
const origin='https://vairagakbari.in'
const person={'@type':'Person','@id':origin+'/#vairag',name:'Vairag Akbari',url:origin+'/',
  jobTitle:'AI Software Engineer',worksFor:{'@type':'Organization',name:'ELUNO'},
  sameAs:['https://github.com/VairagPatel','https://www.linkedin.com/in/vairag-akbari']}
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>')
const names={'/':'Vairag Akbari','/home/':'Interactive portfolio','/resume/':'Engineering résumé','/ask/':'Ask Vairag'}
module.exports=function metadata(dir,context=process.env.CONTEXT){
  const preview=!!context&&context!=='production'
  const read=file=>fs.readFileSync(path.join(dir,file),'utf8')
  const write=(file,data)=>fs.writeFileSync(path.join(dir,file),data)
  const pages=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname)
  const filters=fs.existsSync(path.join(dir,"writing/topic"))?fs.readdirSync(path.join(dir,"writing/topic")):[]
  const cards=[]
  fs.rmSync(path.join(dir,'social'),{recursive:true,force:true})
  fs.mkdirSync(path.join(dir,'social'))
  for(const route of [...pages,'/work/compare/',...filters.map(t=>'/writing/topic/'+t+'/')]){
    const file=route.slice(1)+(route.endsWith('/')?'index.html':'')
    let html=read(file)
    const topic=route.startsWith('/writing/topic/')
    const article=route.startsWith('/writing/')&&!topic&&route!=='/writing/'
    const comparison=route==='/work/compare/'
    const project=!comparison&&route.startsWith('/work/')&&route!=='/work/'
    const raw=decode(html.match(/<title>(.*?)<\/title>/)[1])
    const name=names[route]||raw.split(/ [·|] Vairag Akbari/)[0]
    const title=route==='/'?'Vairag Akbari · AI Software Engineer':name+' · Vairag Akbari'
    const description=topic?'Read '+name.toLowerCase()+' by Vairag Akbari, with examples from public projects and product decisions.':decode(html.match(/<meta name="description" content="([^"]+)"/)[1])
    const url=origin+route
    const id=route.slice(1).replace(/\/$/,'').replaceAll('/','-').replace('.html','')||'entrance'
    const image='/social/'+id+'.png'
    const kind=article?'Article':project?'Case study':route==='/'?'AI Software Engineer':'Portfolio'
    write(image,card(name,kind,route))
    const data={'@context':'https://schema.org','@type':'WebPage',name:title,url,description,image:origin+image,author:person}
    if(route==='/'||route==='/home/')Object.assign(data,{'@type':'ProfilePage',mainEntity:person})
    if(project)Object.assign(data,{'@type':'SoftwareSourceCode',name,codeRepository:html.match(/href="(https:\/\/github.com\/VairagPatel\/[^"]+)"/)[1]})
    if(article)Object.assign(data,{'@type':'Article',headline:name,datePublished:html.match(/<time datetime="([^"]+)"/)[1]})
    const tags={
      'og:type':article?'article':'website','og:title':title,'og:description':description,'og:url':url,
      'og:image':origin+image,'og:image:width':'1200','og:image:height':'630','og:image:alt':title,
      'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':description,
      'twitter:image':origin+image,'twitter:image:alt':title,description,
      robots:preview?'noindex, nofollow':(topic||comparison)?'noindex, follow':'index, follow, max-image-preview:large'
    }
    const head=Object.entries(tags).map(([k,v])=>`<meta ${k.startsWith('og:')?'property':'name'}="${k}" content="${escape(v)}">`).join('\n')
    html=html.replace(/<title>.*?<\/title>|<meta (?:property="og:[^"]+"|name="(?:twitter:[^"]+|description|robots)") [^>]*>|<link rel="canonical"[^>]*>/g,'')
    write(file,html.replace('</head>',()=>`<title>${escape(title)}</title>
<link rel="canonical" href="${url}">
${head}
<script type="application/ld+json">${JSON.stringify(data).replaceAll('<','\\u003c')}</script></head>`))
    cards.push(`<a href="${route}"><img src="${image}" width="1200" height="630" alt="${escape(title)}"><b>${escape(title)}</b><p>${escape(description)}</p></a>`)
  }
  for(const file of ['_headers','share-preview.html'])fs.rmSync(path.join(dir,file),{force:true})
  if(preview){
    write('_headers','/*\n  X-Robots-Tag: noindex, nofollow\n')
    write('robots.txt','User-agent: *\nDisallow: /\n')
    write('share-preview.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Social card review · Vairag Akbari</title>
<style>body{margin:5vw auto;width:min(90%,1120px);background:#090e1c;color:white;font:17px/1.5 Arial}small{color:#74f5cd;letter-spacing:.12em}h1{font-size:clamp(36px,5vw,72px);letter-spacing:-.06em;margin:.2em 0 .6em}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,390px),1fr));gap:24px}a{color:white;text-decoration:none;border:1px solid #354358;background:#10192c;border-radius:18px;overflow:hidden}a:hover{border-color:#74f5cd}img{width:100%;height:auto}b,p{display:block;margin:12px 20px}p{color:#bccde3;font-size:15px;margin-bottom:22px}</style></head>
<body><small>VA / PREVIEW ONLY</small><h1>Social cards</h1><main>${cards.join('')}</main></body></html>`)
  }
}
