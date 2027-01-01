// Footer city motion: starts on screen, stops off screen and in hidden tabs, replays on request,
// follows the theme, stays still for reduced motion and links its three landmarks.
// Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
const at = route => new URL(route,url).href
const PARTS = 9 // courier, car and seven office lights

const state = page => page.evaluate(()=>{
  const svg = document.querySelector('.city-art svg')
  const running = svg ? svg.getAnimations({subtree:true}) : []
  return {svg:!!svg, live:document.querySelector('.city-scene').classList.contains('live'), count:running.length,
    states:[...new Set(running.map(a=>a.playState))].join(), time:running[0]?.currentTime ?? null}
})
const until = (page, test) => page.waitForFunction(test,null,{polling:50,timeout:15000})
const playing = page => until(page,()=>document.querySelector('.city-art svg')?.getAnimations({subtree:true}).some(a=>a.playState==='running'))
const finished = page => until(page,()=>{const s=document.querySelector('.city-art svg');return s&&s.getAnimations({subtree:true}).length===0})
const enter = page => page.locator('.city-art').scrollIntoViewIfNeeded()
const leave = async page => { await page.evaluate(()=>scrollTo(0,0)); await page.waitForTimeout(150) }
const hide = (page, hidden) => page.evaluate(value=>{
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>value})
  document.dispatchEvent(new Event('visibilitychange'))
},hidden)

async function verify() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  const open = async (route, options={}) => {
    const context = await browser.newContext({viewport:{width:1440,height:900},colorScheme:'light',...options})
    const page = await context.newPage(), errors = []
    page.on('pageerror',e=>errors.push(e.message))
    // Script and policy errors. A plain local server has no favicon.ico, so failed loads are checked by address.
    page.on('console',m=>{ if(m.type()==='error'&&!m.text().startsWith('Failed to load resource')) errors.push(m.text()) })
    page.on('response',r=>{ if(r.status()>=400&&!r.url().endsWith('/favicon.ico')) errors.push(r.status()+' '+r.url()) })
    await page.goto(at(route),{waitUntil:'networkidle'})
    return {context,page,errors}
  }
  try {
    // Nothing starts before the drawing is on screen, then it runs once.
    let {context,page,errors} = await open('writing/rydex-nearby-search/')
    assert.equal((await state(page)).svg,false)
    await enter(page)
    await playing(page)
    let now = await state(page)
    assert.deepEqual([now.live,now.count,now.states],[true,PARTS,'running'])
    // Off screen and in a hidden tab the sequence holds its place.
    await leave(page)
    now = await state(page)
    assert.equal(now.states,'paused')
    await page.waitForTimeout(400)
    assert.equal((await state(page)).time,now.time)
    await enter(page)
    await playing(page)
    await hide(page,true)
    assert.equal((await state(page)).states,'paused')
    await hide(page,false)
    assert.equal((await state(page)).states,'running')
    // Ten entries reuse the same animations and set no timers.
    await page.evaluate(()=>{
      window.timers = 0
      for (const name of ['setTimeout','setInterval','requestAnimationFrame']) {
        const native = window[name].bind(window)
        window[name] = (...args) => { window.timers++; return native(...args) }
      }
      window.first = document.querySelector('.city-art svg').getAnimations({subtree:true})
    })
    for (let i=0;i<10;i++) {
      await leave(page)
      await enter(page)
      await page.waitForTimeout(150)
      assert((await state(page)).count<=PARTS,'duplicate animations on entry '+i)
      assert(await page.evaluate(()=>document.querySelector('.city-art svg').getAnimations({subtree:true}).every(a=>window.first.includes(a))),'new animations on entry '+i)
      assert.equal(await page.locator('.city-art svg').count(),1)
    }
    assert.equal(await page.evaluate(()=>window.timers),0,'timers')
    await finished(page)
    await leave(page)
    await enter(page)
    await page.waitForTimeout(300)
    assert.equal((await state(page)).count,0,'replayed without being asked')
    // Replay is deliberate and starts over.
    const replay = page.locator('.city-replay')
    await replay.click()
    await playing(page)
    now = await state(page)
    assert.equal(now.count,PARTS)
    assert(now.time<1500,'replay starts over, at '+now.time)
    // A theme change swaps the palette under a running sequence.
    await page.waitForTimeout(1200)
    const fills = () => page.evaluate(()=>document.querySelector('[data-part=ride] path').getAttribute('fill'))
    const before = {fill:await fills(), time:(await state(page)).time}
    await page.evaluate(()=>{ document.documentElement.dataset.theme='dark' })
    await until(page,()=>document.querySelector('.city-scene').classList.contains('live')&&document.querySelector('[data-part=ride] path').getAttribute('fill')!=='#2945d8')
    assert.notEqual(await fills(),before.fill)
    assert((await state(page)).time>=before.time,'restarted on theme change')
    // So does crossing to the phone drawing.
    await page.setViewportSize({width:390,height:844})
    await enter(page)
    await until(page,()=>document.querySelector('.city-art svg').getAttribute('viewBox')==='0 0 360 128'&&document.querySelector('.city-scene').classList.contains('live'))
    now = await state(page)
    assert(now.count===0||now.time>=before.time,'restarted on resize')
    // Reduced motion switched on mid-way returns to the still picture.
    await page.emulateMedia({reducedMotion:'reduce'})
    await until(page,()=>!document.querySelector('.city-art svg'))
    assert.equal(await replay.isVisible(),false)
    assert.equal(await page.locator('.city-night img').isVisible(),true)
    assert.deepEqual(errors,[])
    await context.close()

    // A finished scene is the still picture, on the gallery (which styles every svg) and on phones.
    for (const route of ['work/','lab/rydex/','']) for (const width of [390,1440]) for (const scheme of ['light','dark']) {
      const shots = []
      for (const reducedMotion of ['reduce','no-preference']) {
        ;({context,page,errors} = await open(route,{viewport:{width,height:900},colorScheme:scheme,reducedMotion}))
        await enter(page)
        await page.locator('.city-'+(scheme==='light'?'day':'night')+' img').evaluate(img=>img.decode())
        if (reducedMotion==='reduce') {
          assert.equal((await state(page)).svg,false,'reduced motion')
          assert.equal(await page.locator('.city-replay').isVisible(),false)
        } else await finished(page)
        await page.waitForTimeout(200)
        shots.push(await page.locator('.city-art').screenshot({style:'body>button,.command-trigger,body>header,#site-bar{visibility:hidden!important}'}))
        assert.deepEqual(errors,[])
        await context.close()
      }
      // Compare in the page: the two rasterisers may differ by a shade along edges.
      const compare = await browser.newPage()
      const share = await compare.evaluate(async list=>{
        const [a,b] = await Promise.all(list.map(async data=>{
          const image = await createImageBitmap(await (await fetch('data:image/png;base64,'+data)).blob())
          const c = new OffscreenCanvas(image.width,image.height).getContext('2d')
          c.drawImage(image,0,0)
          return c.getImageData(0,0,image.width,image.height).data
        }))
        let different = 0
        for (let i=0;i<a.length;i+=4) if (Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>48) different++
        return a.length===b.length ? different/(a.length/4) : 1
      },shots.map(s=>s.toString('base64')))
      assert(share<.005,[route,width,scheme,'differs from the still in',(share*100).toFixed(2)+'%'].join(' '))
      await compare.close()
    }

    // Landmarks and their text links: named, big enough, on screen and working from the keyboard.
    const targets = [['Rydex rides','/work/rydex/'],['SnapCart delivery','/work/snapcart/'],['SAP Graph Explorer','/work/graph/']]
    for (const route of ['writing/','lab/rydex/']) for (const width of [320,390,1440]) {
      ;({context,page} = await open(route,{viewport:{width,height:800}}))
      await enter(page)
      assert.equal(await page.locator('.city-art a, .city-art button, .city-art [tabindex]').count(),0)
      for (const [name,href] of targets) {
        const mark = page.locator(`a.city-mark[href="${href}"]`), where = [route,width,name].join(' ')
        assert.equal(await mark.getAttribute('aria-label'),name)
        const box = await mark.boundingBox(), scene = await page.locator('.city-scene').boundingBox()
        assert(box.width>=44&&box.height>=44,where+' target '+box.width+'x'+box.height)
        assert(box.x>=0&&box.x+box.width<=width&&box.y>=scene.y-1&&box.y+box.height<=scene.y+scene.height+1,where+' outside the art')
        assert.equal(await mark.locator('span').isVisible(),false,where)
        for (const show of ['hover','focus']) {
          await (show==='hover' ? mark.hover({position:{x:box.width/2,y:6}}) : mark.focus())
          if (show==='focus') await page.keyboard.press('Shift+Tab').then(()=>page.keyboard.press('Tab'))
          const label = await mark.locator('span').boundingBox()
          assert(label&&label.x>=0&&label.x+label.width<=width&&label.y>=scene.y-1,where+' label on '+show)
          await page.mouse.move(0,0)
          await mark.blur()
        }
        assert.equal(await page.locator('.city-projects a[href="'+href+'"]').textContent(),name)
      }
      await context.close()
    }
    for (const selector of ['a.city-mark','.city-projects a']) for (const [name,href] of targets) {
      ;({context,page} = await open('writing/'))
      await page.locator('.city-projects a').first().focus()
      await page.keyboard.press('Shift+Tab')
      let reached = false
      for (let i=0;i<10&&!reached;i++) {
        await page.keyboard.press('Tab')
        reached = await page.evaluate(([s,h])=>document.activeElement.matches(s)&&document.activeElement.getAttribute('href')===h,[selector,href])
      }
      assert(reached,'Tab does not reach '+selector+' '+name)
      await page.keyboard.press('Enter')
      await page.waitForURL(at(href))
      await context.close()
    }

    // Without scripts the picture and every link remain, with no replay control.
    ;({context,page} = await open('writing/',{javaScriptEnabled:false}))
    assert.equal(await page.locator('.city-replay').isVisible(),false)
    assert.equal(await page.locator('a.city-mark').count(),3)
    await context.close()
  } finally { await browser.close() }
  console.log('Footer city motion checks passed')
}
verify().catch(e=>{console.error(e.message);process.exitCode=1})
