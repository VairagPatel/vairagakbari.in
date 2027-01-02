// Whole-site audit for #78: errors, overflow, headings, axe in both themes, keyboard traversal,
// 200% zoom and reflow sizes, and every internal link and anchor.
// Needs playwright-core, axe-core, CHROME_PATH and a served build at PORTFOLIO_URL.
// Writes OUT (default audit.json). ONLY=pages,keyboard,links,anchors runs part of it.
const {chromium}=require('playwright-core')
const fs=require('node:fs')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8101/'
const out=process.env.OUT||'audit.json'
const only=(process.env.ONLY||'pages,keyboard,links,anchors').split(',')
const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8')
const routes=(process.env.ROUTES?process.env.ROUTES.split(' '):[
  '/','/?tour=recruiter&step=1','/?tour=engineering&step=1',
  '/home/','/home/#contact','/home/?architecture=snapcart#work',
  '/work/','/work/snapcart/','/work/rydex/','/work/graph/','/work/compare/?left=rydex&right=snapcart',
  '/lab/','/lab/rydex/','/lab/snapcart/','/lab/graph/','/system-design.html',
  '/ask/','/experience/','/resume/','/life/',
  '/writing/','/writing/topic/engineering/','/writing/topic/product/',
  '/writing/jobs-to-be-done/','/writing/rydex-nearby-search/','/404.html'])
// 720x450 is a 1440x900 window at 200% zoom, 640x360 a 1280x720 one. 320 is the WCAG reflow width.
const sizes={desktop:[1440,900],mobile:[390,844],small:[320,568],zoom720:[720,450],zoom640:[640,360]}
const result={base,browser:'',pages:[],keyboard:[],links:{checked:0,broken:[]},anchors:{checked:0,hidden:[]}}

async function open(browser,size,options={}){
  const [width,height]=sizes[size]
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',
    hasTouch:size==='mobile'||size==='small',isMobile:size==='mobile'||size==='small',
    deviceScaleFactor:size.startsWith('zoom')?2:1,...options})
  const page=await context.newPage()
  page.setDefaultTimeout(30000)
  // The preview review toolbar is not part of the site.
  await page.route('**/.netlify/scripts/cdp*',r=>r.abort())
  page.problems=[]
  page.on('pageerror',e=>page.problems.push('pageerror: '+e.message))
  page.on('console',m=>{if(m.type()==='error'&&!/cdp|netlify\/scripts/.test(m.location().url)) page.problems.push('console: '+m.text().slice(0,200))})
  page.on('response',r=>{if(r.status()>=400&&!/\/404\.html$/.test(new URL(r.url()).pathname)) page.problems.push(r.status()+' '+r.url().replace(base,'/'))})
  return {context,page}
}
async function go(page,route){
  await page.goto(new URL(route,base).href,{waitUntil:'networkidle'})
  await page.waitForTimeout(700)
}

// Saved as it goes, so an interrupted run keeps what it has checked.
const save=()=>fs.writeFileSync(out,JSON.stringify(result,null,1))

async function pageChecks(browser){
  for(const size of Object.keys(sizes)) for(const theme of ['light','dark']){
    // Layout does not depend on the theme, so only the two main sizes are checked in both.
    if(theme==='dark'&&!['desktop','mobile'].includes(size)) continue
    for(const route of routes){
      const {context,page}=await open(browser,size,{colorScheme:theme})
      const row={route,size,theme}
      try{
        await go(page,route)
        Object.assign(row,await page.evaluate(()=>{
          const seen=el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'
          const wide=[...document.querySelectorAll('body *')].filter(el=>{
            const r=el.getBoundingClientRect()
            return seen(el)&&r.right>innerWidth+1&&r.width>0
          }).slice(0,4).map(el=>el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(typeof el.className==='string'&&el.className?'.'+el.className.split(' ')[0]:''))
          const fixed=[...document.querySelectorAll('body *')].filter(el=>seen(el)&&['fixed','sticky'].includes(getComputedStyle(el).position))
            .map(el=>({el:el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(typeof el.className==='string'&&el.className?'.'+el.className.split(' ')[0]:''),h:Math.round(el.getBoundingClientRect().height)}))
            .filter(f=>f.h>innerHeight*.3)
          return {overflow:document.documentElement.scrollWidth-innerWidth,wide,
            h1:[...document.querySelectorAll('h1')].filter(seen).length,
            main:[...document.querySelectorAll('main')].filter(seen).length,
            title:document.title,tall:fixed}
        }))
        await page.evaluate(axe) // A script tag would be refused by the site's CSP.
        const report=await page.evaluate(async()=>{
          const r=await window.axe.run(document,{resultTypes:['violations','incomplete']})
          return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,
              nodes:v.nodes.slice(0,3).map(n=>n.target.join(' ')),why:(v.nodes[0].failureSummary||'').slice(0,240)})),
            incomplete:r.incomplete.map(v=>v.id+':'+v.nodes.length)}
        })
        Object.assign(row,report)
        // axe cannot judge text over a gradient or picture, so check it again against the flat colour.
        await page.addStyleTag({content:'*,*::before,*::after{background-image:none!important}'})
          .catch(()=>{}) // A refused style tag leaves this pass empty, which the summary counts.
        row.flatContrast=await page.evaluate(async()=>{
          const r=await window.axe.run(document,{runOnly:{type:'rule',values:['color-contrast']},resultTypes:['violations']})
          return r.violations.flatMap(v=>v.nodes.map(n=>n.target.join(' ')+' · '+(n.failureSummary||'').replace(/\s+/g,' ').slice(0,170)))
        })
      }catch(e){row.error=e.message.split('\n')[0]}
      row.problems=[...new Set(page.problems)]
      result.pages.push(row)
      await context.close()
    }
    save()
    console.log('pages',size,theme,'done')
  }
}

// Tab through the page. Each stop must be on screen, not wholly covered and visibly marked.
async function keyboardChecks(browser){
  for(const size of ['desktop','mobile','zoom720','small']) for(const route of routes){
    const {context,page}=await open(browser,size,{hasTouch:false,isMobile:false})
    const row={route,size,stops:0,offscreen:[],covered:[],unmarked:[],trapped:false,skip:null}
    try{
      await go(page,route)
      const seen=new Map()
      for(let i=0;i<220;i++){
        await page.keyboard.press('Tab')
        await page.waitForTimeout(40)
        const stop=await page.evaluate(()=>{
          let el=document.activeElement
          while(el?.shadowRoot?.activeElement) el=el.shadowRoot.activeElement
          if(!el||el===document.body||el===document.documentElement) return null
          el.dataset.auditId??=String(Math.random()).slice(2)
          const name=el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+' "'+(el.getAttribute('aria-label')||el.textContent||el.value||'').trim().replace(/\s+/g,' ').slice(0,40)+'"'
          const rects=[...el.getClientRects()].filter(r=>r.width>0&&r.height>0)
          const r=rects[0]||el.getBoundingClientRect()
          const points=[[.5,.5],[.15,.25],[.85,.25],[.15,.75],[.85,.75]].map(([x,y])=>[r.left+r.width*x,r.top+r.height*y])
            .filter(([x,y])=>x>=0&&y>=0&&x<innerWidth&&y<innerHeight)
          const deep=(x,y)=>{let hit=document.elementFromPoint(x,y);while(hit?.shadowRoot){const inner=hit.shadowRoot.elementFromPoint(x,y);if(!inner||inner===hit)break;hit=inner}return hit}
          const owns=hit=>{for(let n=hit;n;n=n.parentNode||n.host) if(n===el||[...(el.labels||[])].includes(n)) return true;return false}
          const hits=points.map(([x,y])=>deep(x,y))
          const covering=hits.length&&!hits.some(owns)?hits[0]:null
          const style=getComputedStyle(el),label=el.closest('label'),parent=el.parentElement&&getComputedStyle(el.parentElement)
          const marked=s=>s&&((s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0)||s.boxShadow!=='none')
          return {id:el.dataset.auditId,name,offscreen:!points.length||r.width<1||r.height<1,
            covered:covering?covering.tagName.toLowerCase()+(covering.id?'#'+covering.id:'')+(typeof covering.className==='string'&&covering.className?'.'+covering.className.split(' ')[0]:''):null,
            marked:!!(marked(style)||(label&&marked(getComputedStyle(label)))||marked(parent))}
        })
        if(!stop){ if(row.stops) break; else continue }
        if(seen.has(stop.id)){
          // Returning to the first stop is a normal cycle. Returning to a later one is a trap.
          if(seen.get(stop.id)>0) row.trapped=true
          break
        }
        seen.set(stop.id,seen.size)
        row.stops++
        if(stop.offscreen) row.offscreen.push(stop.name)
        else if(stop.covered) row.covered.push(stop.name+' under '+stop.covered)
        if(!stop.marked) row.unmarked.push(stop.name)
      }
      // The first stop is the skip link, and using it moves focus into the content.
      await go(page,route)
      await page.keyboard.press('Tab')
      const first=await page.evaluate(()=>document.activeElement?.classList.contains('skip')?document.activeElement.getAttribute('href'):null)
      if(first){
        await page.keyboard.press('Enter')
        await page.waitForTimeout(500)
        await page.keyboard.press('Tab')
        row.skip=await page.evaluate(id=>{const t=document.getElementById(id.slice(1));return t?!!(t.contains(document.activeElement)||t.compareDocumentPosition(document.activeElement)&4):false},first)
      }
    }catch(e){row.error=e.message.split('\n')[0]}
    result.keyboard.push(row)
    await context.close()
    save()
  }
  console.log('keyboard done')
}

async function linkChecks(browser){
  const found=new Map()
  for(const size of ['desktop','mobile']) for(const route of routes){
    const {context,page}=await open(browser,size)
    try{
      await go(page,route)
      // The compact menu builds its links only while open.
      if(size==='mobile') await page.locator('#site-bar .bar-menu').click({timeout:3000}).catch(()=>{})
      const links=await page.evaluate(()=>{
        const all=[]
        const walk=root=>{for(const el of root.querySelectorAll('*')){
          if(el.shadowRoot) walk(el.shadowRoot)
          for(const a of ['href','src']){const v=el.getAttribute(a);if(v) all.push(new URL(v,location.href).href)}
          for(const a of ['srcset','imagesrcset']) for(const m of (el.getAttribute(a)||'').matchAll(/(?:^|,)\s*(data:\S+|[^\s,][^\s]*?)(?=\s|,\s|,?$)/g)) all.push(new URL(m[1],location.href).href)
        }}
        walk(document)
        return all
      })
      for(const link of links) if(link.startsWith(base)&&!link.includes('/.netlify/')) found.set(link,found.get(link)||route)
    }catch(e){result.links.broken.push({link:route,from:route,why:e.message.split('\n')[0]})}
    await context.close()
  }
  const {context,page}=await open(browser,'desktop')
  const status=new Map()
  for(const [link,from] of found){
    const url=new URL(link),hash=decodeURIComponent(url.hash.slice(1))
    url.hash=''
    if(!status.has(url.href)) status.set(url.href,(await context.request.get(url.href)).status())
    result.links.checked++
    if(status.get(url.href)>=400&&url.pathname!=='/404.html'){result.links.broken.push({link,from,why:status.get(url.href)});continue}
    if(!hash) continue
    await page.goto(link,{waitUntil:'networkidle'})
    if(!await page.evaluate(id=>!!document.getElementById(id),hash)) result.links.broken.push({link,from,why:'no element #'+hash})
  }
  await context.close()
  console.log('links done',result.links.checked,'checked,',result.links.broken.length,'broken')
}

// Following a link to an anchor must leave the target's heading visible, not under a floating header.
async function anchorChecks(browser){
  for(const size of ['desktop','mobile','zoom720']){
    const targets=new Set()
    const {context,page}=await open(browser,size)
    for(const route of routes){
      await go(page,route)
      for(const href of await page.$$eval('a[href*="#"]',list=>list.map(a=>a.href)))
        if(href.startsWith(base)&&new URL(href).hash.length>1&&!/#(content|top|main)$/.test(href)) targets.add(href)
    }
    for(const target of targets){
      await page.goto('about:blank')
      await page.goto(target,{waitUntil:'networkidle'})
      await page.waitForTimeout(900)
      result.anchors.checked++
      const why=await page.evaluate(()=>{
        const el=document.getElementById(decodeURIComponent(location.hash.slice(1)))
        if(!el) return 'missing'
        const scope=el.querySelector('.flow')||el // The architecture view stands in for the section's own copy.
        const head=scope.matches('h1,h2,h3,h4')?scope:scope.querySelector('h1,h2,h3,h4,summary,p')||scope
        if(!head.getClientRects().length) return null // A closed panel or a dialog that a script opens.
        let opacity=1
        for(let n=head;n;n=n.parentElement) opacity*=Number(getComputedStyle(n).opacity)
        if(opacity<.5) return 'faded out'
        // The 3D home's text lets the pointer through to the canvas, which would fool the hit test.
        document.head.append(Object.assign(document.createElement('style'),{textContent:'*{pointer-events:auto!important}'}))
        const r=head.getClientRects()[0],x=r.left+Math.min(12,r.width/2),y=r.top+r.height/2
        if(y<0||y>innerHeight) return 'out of view, top at '+Math.round(r.top)
        const hit=document.elementFromPoint(x,y)
        if(!hit||head.contains(hit)||hit.contains(head)) return null
        return 'under '+hit.tagName.toLowerCase()+(hit.id?'#'+hit.id:'')+(typeof hit.className==='string'&&hit.className?'.'+hit.className.split(' ')[0]:'')
      })
      if(why) result.anchors.hidden.push({target:target.replace(base,'/'),size,why})
    }
    await context.close()
  }
  console.log('anchors done',result.anchors.checked,'checked,',result.anchors.hidden.length,'hidden')
}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  result.browser='Chrome '+browser.version()
  try{
    if(only.includes('pages')) await pageChecks(browser)
    if(only.includes('keyboard')) await keyboardChecks(browser)
    if(only.includes('links')) await linkChecks(browser)
    if(only.includes('anchors')) await anchorChecks(browser)
  }finally{
    await browser.close()
    save()
  }
})().catch(e=>{console.error(e);process.exitCode=1})
