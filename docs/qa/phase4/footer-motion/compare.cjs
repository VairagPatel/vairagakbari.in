// Animated footer against the still one: transfer, main-thread time and frame intervals.
// Needs playwright-core, CHROME_PATH, this branch's site-output at PORTFOLIO_URL and #88's at STILL_URL.
const {chromium} = require('playwright-core')
const fs = require('node:fs')
const path = require('node:path')
const builds = [['still',process.env.STILL_URL || 'http://127.0.0.1:8081/'],['motion',process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/']]
const sizes = {desktop:{viewport:{width:1440,height:900}},phone:{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}}
const middle = list => list.sort((a,b)=>a-b)[list.length>>1]

// One visit. The footer is scrolled into view and watched for the length of a sequence, then while idle.
async function visit(browser, origin, size, route, frames) {
  const context = await browser.newContext(sizes[size])
  const page = await context.newPage(), session = await context.newCDPSession(page)
  await session.send('Network.enable')
  await session.send('Performance.enable')
  if (size==='phone') await session.send('Emulation.setCPUThrottlingRate',{rate:4})
  let bytes = 0
  session.on('Network.loadingFinished',e=>bytes += e.encodedDataLength)
  await page.goto(new URL(route,origin).href,{waitUntil:'networkidle'})
  await page.waitForTimeout(1500)
  const task = async () => (await session.send('Performance.getMetrics')).metrics.find(m=>m.name==='TaskDuration').value*1000
  const start = await task()
  await page.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}))
  let gaps = []
  if (frames) {
    gaps = await page.evaluate(()=>new Promise(done=>{
      const list = []; let last, first
      const step = now => {
        if (last) list.push(now-last); else first = now
        last = now
        if (now-first<6500) requestAnimationFrame(step); else done(list.sort((a,b)=>a-b))
      }
      requestAnimationFrame(step)
    }))
  } else await page.waitForTimeout(6500)
  const played = await task()
  await page.waitForTimeout(3000)
  const idle = await task()
  const running = await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length)
  await context.close()
  return {bytes,playing:played-start,idle:idle-played,running,gaps}
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  const rows = ['build,size,page,transfer_bytes,main_thread_ms_first_6.5s,main_thread_ms_next_3s,frame_median_ms,frame_p95_ms,frame_max_ms,running_animations_after']
  try {
    for (const size of Object.keys(sizes)) for (const route of ['work/','lab/rydex/']) {
      const runs = {still:[],motion:[]}, gaps = {}
      // Five alternating runs without a frame probe, which would itself cost main-thread time.
      for (let i=0; i<5; i++) for (const [build,origin] of builds) runs[build].push(await visit(browser,origin,size,route,false))
      for (const [build,origin] of builds) gaps[build] = (await visit(browser,origin,size,route,true)).gaps
      for (const [build] of builds) {
        const g = gaps[build], of = key => middle(runs[build].map(r=>r[key]))
        rows.push([build,size,'/'+route,of('bytes'),of('playing').toFixed(0),of('idle').toFixed(0),
          g[g.length>>1].toFixed(1),g[Math.floor(g.length*.95)].toFixed(1),g.at(-1).toFixed(1),of('running')].join(','))
      }
      fs.writeFileSync(path.join(__dirname,'compare.csv'),rows.join('\n')+'\n')
    }
  } finally { await browser.close() }
  console.log(rows.join('\n'))
}
run().catch(e=>{console.error(e);process.exitCode=1})
