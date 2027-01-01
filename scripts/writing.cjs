const fs=require('node:fs')
const path=require('node:path')
const base='https://vairagakbari.in'
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const format=date=>new Date(date).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'})
function publishWriting(output,source=path.join(__dirname,'../content/writing')){
  const seen=new Set(), articles=[]
  for(const file of fs.readdirSync(source).filter(f=>f.endsWith('.json')).sort()){
    const post=JSON.parse(fs.readFileSync(path.join(source,file),'utf8'))
    for(const key of ['title','slug','summary','topic','date','status']){
      if(typeof post[key]!=='string'||!post[key].trim()) throw Error(file+' missing '+key)
    }
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug)||post.slug==='topic') throw Error('Invalid slug')
    if(seen.has(post.slug)) throw Error('Duplicate slug '+post.slug)
    seen.add(post.slug)
    if(!/^[A-Za-z]+$/.test(post.topic)||!/^\d{4}-\d{2}-\d{2}$/.test(post.date)||
      !Number.isFinite(Date.parse(post.date))||new Date(post.date).toISOString().slice(0,10)!==post.date) throw Error('Invalid topic or date')
    if(post.status==='draft') continue
    if(post.status!=='approved') throw Error('Invalid status')
    post.body=fs.readFileSync(path.join(source,file.replace(/json$/,'html')),'utf8')
    post.sections=[...post.body.matchAll(/<section id="([a-z0-9-]+)">\s*<h2>([^<]+)<\/h2>/g)]
    if(!post.sections.length||new Set(post.sections.map(m=>m[1])).size!==post.sections.length) throw Error('Check section headings')
    post.url='/writing/'+post.slug+'/'
    articles.push(post)
  }
  articles.sort((a,b)=>b.date.localeCompare(a.date)||a.topic.localeCompare(b.topic))
  const dir=path.join(output,'writing')
  // This directory contains generated pages only. Drop stale pages on unpublish.
  fs.rmSync(dir,{recursive:true,force:true})
  fs.mkdirSync(dir,{recursive:true})
  function page(url,title,summary,body){
    const target=path.join(output,url)
    fs.mkdirSync(target,{recursive:true})
    fs.writeFileSync(path.join(target,'index.html'),`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} · Vairag Akbari</title><meta name="description" content="${escape(summary)}">
<link rel="canonical" href="${base+url}"><link rel="alternate" type="application/rss+xml" title="Writing" href="/writing/feed.xml">
<link rel="stylesheet" href="/writing.css"></head><body>
<header><a class="logo" href="/home/" aria-label="VA. Portfolio home">VA<span>.</span></a><a href="/writing/">Writing</a><a href="/work/">Projects</a><a href="/writing/feed.xml">RSS ↗</a></header>
<main>${body}</main></body></html>`)
  }
  const topics=['All',...new Set(articles.map(p=>p.topic))]
  const route=t=>t==='All'?'/writing/':'/writing/topic/'+t.toLowerCase()+'/'
  const when=p=>`<time datetime="${p.date}">${format(p.date)}</time>`
  for(const topic of topics){
    const links=topics.map(t=>`<a href="${route(t)}" ${t===topic?'aria-current="page"':''}>${t}</a>`).join('')
    const cards=articles.filter(p=>topic==='All'||p.topic===topic).map(p=>
      `<a class="card" href="${p.url}"><div class="meta">${p.topic} · ${when(p)}</div><h2>${escape(p.title)}</h2><p>${escape(p.summary)}</p><span class="go" aria-hidden="true">Read →</span></a>`).join('')
    page(route(topic),topic==='All'?'Writing':topic+' writing','Engineering and product notes by Vairag Akbari.',
      `<div class="meta">Vairag Akbari / Field notes</div><h1>${topic==='All'?'Writing <span class="accent">on engineering and product.</span>':topic+' <span class="accent">writing.</span>'}</h1><nav aria-label="Filter by topic">${links}</nav><div class="cards">${cards}</div>`)
  }
  for(const p of articles){
    const links=p.sections.map(([,id,title])=>`<a href="#${id}">${title}</a>`).join('')
    const related=Object.entries(p.related).map(([title,url])=>`<a href="${escape(url)}">${escape(title)} ↗</a>`).join('')
    // The search index reads the title from a plain <h1>.
    page(p.url,p.title,p.summary,`<article><div class="meta"><a class="topic" href="${route(p.topic)}">${p.topic}</a>${when(p)}<span>By Vairag Akbari</span></div><h1>${escape(p.title)}</h1><p class="lead">${escape(p.summary)}</p>
    <nav aria-label="In this article"><b>In this article</b>${links}</nav>${p.body}
    <aside><h2>Related work</h2><div class="related">${related}</div></aside><a class="back" href="/writing/">← All writing</a></article>`)
  }
  const items=articles.map(p=>`<item><title>${escape(p.title)}</title><description>${escape(p.summary)}</description><link>${base+p.url}</link><guid>${base+p.url}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate></item>`).join('')
  fs.writeFileSync(path.join(dir,'feed.xml'),`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Vairag Akbari · Writing</title><link>${base}/writing/</link><description>Engineering and product notes</description>${items}</channel></rss>`)
  const sitemap=path.join(output,'sitemap.xml')
  const entries=['/writing/',...articles.map(p=>p.url)].map(url=>'<url><loc>'+base+url+'</loc></url>').join('\n')
  fs.writeFileSync(sitemap,fs.readFileSync(sitemap,'utf8').replace('</urlset>',entries+'\n</urlset>'))
}
module.exports=publishWriting
