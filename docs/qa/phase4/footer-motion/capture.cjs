// Recordings of the city by day and night, keyboard activation of its links, and a filmstrip.
// Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
const out = __dirname
const sizes = {desktop:{viewport:{width:1440,height:620}},phone:{viewport:{width:390,height:700},hasTouch:true,isMobile:true,deviceScaleFactor:2}}

const open = async (browser, size, scheme) => {
  const context = await browser.newContext({...sizes[size],colorScheme:scheme})
  const page = await context.newPage()
  await page.goto(new URL('work/',url).href,{waitUntil:'networkidle'})
  return {context,page}
}
const toEnd = page => page.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}))

// Screencast frames are replayed at their original times into MediaRecorder, as in #67.
async function record(browser, name, size, scheme, visit) {
  const {context,page} = await open(browser,size,scheme)
  const session = await context.newCDPSession(page), frames = []
  session.on('Page.screencastFrame',({data,metadata,sessionId})=>{
    frames.push({data,time:metadata.timestamp})
    session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  })
  const {width,height} = sizes[size].viewport, shown = size==='desktop'?960:390
  await session.send('Page.startScreencast',{format:'jpeg',quality:80,maxWidth:shown,maxHeight:Math.round(shown*height/width)})
  await visit(page)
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

// The first run, then one deliberate replay.
async function sequence(page) {
  await page.waitForTimeout(400)
  await toEnd(page)
  await page.waitForTimeout(7000)
  await page.locator('.city-replay').click()
  await page.waitForTimeout(7000)
}

// Tab to each landmark, press Enter, come back, and do the same with each text link.
async function keyboard(page) {
  const reached = []
  for (const selector of ['.city-mark','.city-projects a']) for (const name of ['rydex','snapcart','graph']) {
    await toEnd(page)
    await page.locator('.city-projects a').first().focus()
    await page.keyboard.press('Shift+Tab')
    for (let i=0; i<10; i++) {
      await page.keyboard.press('Tab')
      await page.waitForTimeout(250)
      if (await page.evaluate(([s,h])=>document.activeElement.matches(s)&&document.activeElement.getAttribute('href')===h,[selector,'/work/'+name+'/'])) break
    }
    await page.waitForTimeout(900)
    await page.keyboard.press('Enter')
    await page.waitForURL('**/work/'+name+'/')
    reached.push(selector+' → '+new URL(page.url()).pathname)
    await page.waitForTimeout(1200)
    await page.goto(new URL('work/',url).href,{waitUntil:'networkidle'})
  }
  assert.equal(reached.length,6)
  console.log(reached.join('\n'))
}

// Both themes paused at the same moments.
async function filmstrip(browser, size) {
  const times = [0,900,1800,2700,3600,6000], rows = []
  for (const scheme of ['light','dark']) {
    const {context,page} = await open(browser,size,scheme)
    await toEnd(page)
    await page.waitForFunction(()=>document.querySelector('.city-art svg'))
    await page.evaluate(()=>{ window.all = document.querySelector('.city-art svg').getAnimations({subtree:true}) })
    const shots = []
    for (const time of times) {
      await page.evaluate(t=>{ for (const a of window.all) { a.pause(); a.currentTime = t } },time)
      const data = await page.locator('.city-scene').screenshot({type:'jpeg',quality:85,animations:'allow',style:'body>button,body>header{visibility:hidden}'})
      shots.push('<figure><img src="data:image/jpeg;base64,'+data.toString('base64')+'"><figcaption>'+scheme+', '+time/1000+' s</figcaption></figure>')
    }
    rows.push(...shots)
    await context.close()
  }
  const shown = size==='desktop'?720:390, columns = size==='desktop'?2:4
  const sheet = await browser.newPage({viewport:{width:(shown+10)*columns+10,height:200}})
  await sheet.setContent('<style>body{margin:5px;background:#888;font:14px sans-serif;display:flex;flex-wrap:wrap;gap:10px}figure{margin:0;text-align:center}img{width:'+shown+'px;display:block}</style>'+rows.join(''))
  await sheet.screenshot({path:path.join(out,'frames-'+size+'.jpg'),type:'jpeg',quality:80,fullPage:true})
  await sheet.close()
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try {
    for (const size of Object.keys(sizes)) {
      await record(browser,'day-'+size,size,'light',sequence)
      await record(browser,'night-'+size,size,'dark',sequence)
      await filmstrip(browser,size)
    }
    await record(browser,'keyboard','desktop','dark',keyboard)
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
