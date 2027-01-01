// Recordings, a hero filmstrip and frame timing for #67. Needs playwright-core, CHROME_PATH,
// this branch's site-output at PORTFOLIO_URL and main's at MAIN_URL.
const {chromium} = require('playwright-core')
const fs = require('node:fs')
const path = require('node:path')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
const main = process.env.MAIN_URL || 'http://127.0.0.1:8081/'
const out = __dirname
const sizes = {desktop:{viewport:{width:1440,height:900}},phone:{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}}

// The same visit for every recording: entrance, press, case study reveals, Back and Forward.
async function visit(page, phone) {
  await page.goto(url,{waitUntil:'networkidle'})
  await page.waitForTimeout(2200)
  const pill = page.locator('.pill').first()
  if (!phone) { await pill.hover(); await page.waitForTimeout(1500) }
  await page.goto(new URL('work/rydex/',url).href,{waitUntil:'networkidle'})
  await page.waitForTimeout(1200)
  for (let i=0; i<6; i++) {
    await page.evaluate(()=>scrollBy({top:innerHeight*.45,behavior:'smooth'}))
    await page.waitForTimeout(800)
  }
  await page.goBack({waitUntil:'networkidle'})
  await page.waitForTimeout(1200)
  await page.goForward({waitUntil:'networkidle'})
  await page.waitForTimeout(1200)
}

// Screencast frames are replayed at their original times into MediaRecorder, so no ffmpeg is needed.
async function record(browser, name, size, reducedMotion) {
  const context = await browser.newContext({...sizes[size],reducedMotion,colorScheme:'dark'})
  const page = await context.newPage(), session = await context.newCDPSession(page), frames = []
  session.on('Page.screencastFrame',({data,metadata,sessionId})=>{
    frames.push({data,time:metadata.timestamp})
    session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  })
  const {width,height} = sizes[size].viewport, shown = size==='desktop'?960:390
  await session.send('Page.startScreencast',{format:'jpeg',quality:80,maxWidth:shown,maxHeight:Math.round(shown*height/width)})
  await visit(page, size==='phone')
  await session.send('Page.stopScreencast')
  await context.close()
  const editor = await browser.newPage()
  const video = await editor.evaluate(async ({frames,w,h})=>{
    const images = await Promise.all(frames.map(async f=>{const i=new Image();i.src='data:image/jpeg;base64,'+f.data;await i.decode();return i}))
    const canvas = Object.assign(document.createElement('canvas'),{width:w,height:h}), c = canvas.getContext('2d')
    const recorder = new MediaRecorder(canvas.captureStream(30),{mimeType:'video/mp4;codecs=avc1.42E01E',videoBitsPerSecond:900000})
    const parts = []
    recorder.ondataavailable = e=>parts.push(e.data)
    c.drawImage(images[0],0,0,w,h)
    recorder.start()
    const start = performance.now()
    for (const [n,image] of images.entries()) {
      const at = (frames[n].time-frames[0].time)*1000
      await new Promise(r=>setTimeout(r,Math.max(0,at-(performance.now()-start))))
      c.drawImage(image,0,0,w,h)
    }
    await new Promise(r=>setTimeout(r,600))
    await new Promise(r=>{recorder.onstop=r;recorder.stop()})
    const reader = new FileReader()
    reader.readAsDataURL(new Blob(parts))
    await new Promise(r=>reader.onload=r)
    return reader.result.split(',')[1]
  },{frames,w:shown,h:Math.round(shown*height/width/2)*2})
  fs.writeFileSync(path.join(out,name+'.mp4'),Buffer.from(video,'base64'))
  await editor.close()
}

// The entrance paused at fixed times, so the stagger reads in a still image.
async function filmstrip(browser, size) {
  const times = [0,120,240,400,900], rows = []
  for (const scheme of ['light','dark']) {
    const context = await browser.newContext({...sizes[size],colorScheme:scheme})
    const page = await context.newPage(), shots = []
    await page.goto(new URL('work/rydex/',url).href,{waitUntil:'networkidle'})
    for (const time of times) {
      await page.evaluate(t=>{ delete document.documentElement.dataset.still; for (const a of document.getAnimations()) { a.pause(); a.currentTime=t } },time)
      shots.push('<figure><img src="data:image/jpeg;base64,'+(await page.screenshot({type:'jpeg',quality:85,animations:'allow'})).toString('base64')+'"><figcaption>'+time+' ms</figcaption></figure>')
    }
    rows.push('<div>'+shots.join('')+'</div>')
    await context.close()
  }
  const shown = size==='desktop'?360:200
  const sheet = await browser.newPage({viewport:{width:shown*5+70,height:200}})
  await sheet.setContent('<style>body{margin:5px;background:#888;font:14px sans-serif}div{display:flex;gap:10px}figure{margin:5px 0;text-align:center}img{width:'+shown+'px;display:block}</style>'+rows.join(''))
  await sheet.screenshot({path:path.join(out,'entrance-'+size+'.jpg'),type:'jpeg',quality:80,fullPage:true})
  await sheet.close()
}

// Frame intervals while a page enters and scrolls, then work left running once it is idle.
async function timing(browser) {
  const rows = ['build,size,page,median_ms,p95_ms,max_ms,idle_frame_requests,idle_animations']
  for (const [build,origin] of [['main',main],['motion',url]]) for (const size of ['desktop','phone']) for (const route of ['','work/rydex/','work/','experience/']) {
    const context = await browser.newContext(sizes[size])
    await context.addInitScript(()=>{
      window.requests = 0
      const native = requestAnimationFrame.bind(window)
      window.requestAnimationFrame = callback => { window.requests++; return native(callback) }
      window.native = native
    })
    const page = await context.newPage(), session = await context.newCDPSession(page)
    if (size==='phone') await session.send('Emulation.setCPUThrottlingRate',{rate:4})
    await page.goto(new URL(route,origin).href,{waitUntil:'domcontentloaded'})
    const gaps = await page.evaluate(async()=>{
      const gaps = []; let last = await new Promise(window.native)
      const step = Math.max(8,(document.body.scrollHeight-innerHeight)/180)
      for (let i=0; i<240; i++) {
        const now = await new Promise(window.native)
        gaps.push(now-last); last = now
        if (i>=60) scrollBy({top:step,behavior:'instant'})
      }
      return gaps.sort((a,b)=>a-b)
    })
    await page.waitForTimeout(2500)
    const before = await page.evaluate(()=>window.requests)
    await page.waitForTimeout(2000)
    const [requests,animations] = await page.evaluate(n=>[window.requests-n,document.getAnimations().filter(a=>a.playState==='running').length],before)
    rows.push([build,size,'/'+route,gaps[120].toFixed(1),gaps[228].toFixed(1),gaps.at(-1).toFixed(1),requests,animations].join(','))
    await context.close()
  }
  fs.writeFileSync(path.join(out,'frames.csv'),rows.join('\n')+'\n')
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try {
    await timing(browser)
    for (const size of Object.keys(sizes)) {
      await record(browser,size,size,'no-preference')
      await record(browser,size+'-reduced',size,'reduce')
      await filmstrip(browser,size)
    }
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
