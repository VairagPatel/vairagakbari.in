// Transfer, layout shift, scroll frame intervals and idle activity at the footer, per route and build.
// Needs playwright-core, CHROME_PATH and BUILDS as name=url pairs, for example
// BUILDS="baseline=http://127.0.0.1:8102/ redesign=http://127.0.0.1:8101/". Writes OUT (default measure.csv).
const {chromium}=require('playwright-core')
const fs=require('node:fs')
const builds=(process.env.BUILDS||'redesign=http://127.0.0.1:8101/').split(' ').map(b=>b.split(/=(.*)/).slice(0,2))
const out=process.env.OUT||'measure.csv'
const routes=process.env.ROUTES?process.env.ROUTES.split(' '):['/','/work/','/work/snapcart/','/work/compare/?left=rydex&right=snapcart',
  '/lab/rydex/','/lab/graph/','/system-design.html','/ask/','/experience/','/resume/','/life/','/writing/',
  '/writing/rydex-nearby-search/','/home/','/home/#contact']
const sizes={desktop:{viewport:{width:1440,height:900}},phone:{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  const rows=['build,size,route,transfer_kb_load,transfer_kb_after_scroll,cls,scroll_p95_ms,frames_over_50ms,'+
    'idle_main_thread_ms_per_s,idle_raf_per_s,idle_timers_per_s,running_animations']
  try{
    for(const size of Object.keys(sizes)) for(const route of routes) for(const [name,origin] of builds){
      const context=await browser.newContext(sizes[size])
      const page=await context.newPage(), session=await context.newCDPSession(page)
      await page.route('**/.netlify/scripts/cdp*',r=>r.abort())
      await page.addInitScript(()=>{
        window.__cls=0;window.__raf=0;window.__timers=0
        new PerformanceObserver(list=>{for(const e of list.getEntries()) if(!e.hadRecentInput) window.__cls+=e.value})
          .observe({type:'layout-shift',buffered:true})
        const raf=window.requestAnimationFrame.bind(window)
        window.requestAnimationFrame=f=>raf(t=>{window.__raf++;f(t)})
        for(const key of ['setTimeout','setInterval']){
          const real=window[key].bind(window)
          window[key]=(f,...rest)=>real(typeof f==='function'?(...a)=>{window.__timers++;f(...a)}:f,...rest)
        }
      })
      await session.send('Network.enable')
      await session.send('Performance.enable')
      let bytes=0
      const own=new Set()
      session.on('Network.requestWillBeSent',e=>{if(e.request.url.startsWith(origin)) own.add(e.requestId)})
      session.on('Network.loadingFinished',e=>{if(own.has(e.requestId)) bytes+=e.encodedDataLength})
      await page.goto(new URL(route,origin).href,{waitUntil:'networkidle'})
      await page.waitForTimeout(2000)
      const load=bytes
      const cls=await page.evaluate(()=>window.__cls)
      // Phones are measured with a slower processor.
      if(size==='phone') await session.send('Emulation.setCPUThrottlingRate',{rate:4})
      // Scroll to the end in small steps and record frame intervals.
      const gaps=await page.evaluate(()=>new Promise(done=>{
        const list=[];let last,i=0
        const end=()=>document.documentElement.scrollHeight-innerHeight
        const step=now=>{
          if(last) list.push(now-last)
          last=now
          scrollTo({top:end()*Math.min(1,++i/120),behavior:'instant'})
          if(i<120) requestAnimationFrame(step); else done(list.sort((a,b)=>a-b))
        }
        requestAnimationFrame(step)
      }))
      await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
      // Long enough for the one footer sequence to finish.
      await page.waitForTimeout(size==='phone'?8000:7500)
      await page.waitForLoadState('networkidle')
      const total=bytes
      const task=async()=>(await session.send('Performance.getMetrics')).metrics.find(m=>m.name==='TaskDuration').value*1000
      await page.evaluate(()=>{window.__raf=0;window.__timers=0})
      const before=await task()
      await page.waitForTimeout(3000)
      const idle=(await task()-before)/3
      const now=await page.evaluate(()=>({raf:window.__raf/3,timers:window.__timers/3,
        running:document.getAnimations().filter(a=>a.playState==='running').length}))
      rows.push([name,size,route,(load/1024).toFixed(1),(total/1024).toFixed(1),cls.toFixed(4),gaps[Math.floor(gaps.length*.95)].toFixed(1),
        gaps.filter(g=>g>50).length,idle.toFixed(1),now.raf.toFixed(1),now.timers.toFixed(1),now.running].join(','))
      console.log(rows.at(-1))
      await context.close()
      fs.writeFileSync(out,rows.join('\n')+'\n')
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
