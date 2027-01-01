// The 3D home in both themes: deep links, live theme change, drag, resize, context loss,
// reduced motion, ten architecture toggles and the handoff into the footer.
// Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
const ids = ['top','about','experience','work','skills','system-design','life','contact']
const home = hash => new URL('home/'+(hash||''),url).href

async function verify() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try {
    for (const scheme of ['light','dark']) {
      const context = await browser.newContext({viewport:{width:1440,height:900},colorScheme:scheme})
      const page = await context.newPage(), errors = []
      page.on('pageerror',e=>errors.push(e.message))
      const counter = () => page.locator('.caption b').textContent()
      const shot = async () => { await page.waitForTimeout(250); return page.screenshot({clip:{x:0,y:100,width:700,height:700}}) }
      // The GPU can round a background gradient differently by a level or two between frames.
      const changed = (first,second) => page.evaluate(async images=>{
        const pixels = await Promise.all(images.map(async data=>{
          const image = new Image()
          image.src = 'data:image/png;base64,'+data
          await image.decode()
          const context = new OffscreenCanvas(image.width,image.height).getContext('2d')
          context.drawImage(image,0,0)
          return context.getImageData(0,0,image.width,image.height).data
        }))
        return pixels[0].some((value,i)=>Math.abs(value-pixels[1][i])>4)
      },[first,second].map(buffer=>buffer.toString('base64')))
      const one = async () => assert.equal(await page.locator('canvas').count(),1)

      for (const [i,id] of ids.entries()) {
        // A new query string forces a real load instead of a hash change.
        await page.goto(home('?from='+i+'#'+id))
        await page.waitForSelector('body.live')
        await page.waitForFunction(n=>document.querySelector('.caption b').textContent===n,'0'+(i+1))
        // The jump may still be gliding.
        await page.waitForFunction(id=>Math.abs(document.getElementById(id).getBoundingClientRect().top)<2,id)
      }
      await one()

      // Reduced motion draws still frames, so pixel changes are caused by the action alone.
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.goto(home())
      await page.waitForSelector('body.live.paused')
      const still = await shot()
      assert(!await changed(still,await shot()),scheme+' paused scene moved')

      // The toggle recolours the running scene without a reload.
      await page.evaluate(()=>{ window.sameDocument=true })
      await page.locator('.theme-toggle').click()
      assert(await changed(still,await shot()),scheme+' theme toggle did not repaint')
      await page.locator('.theme-toggle').click()
      assert.equal(await page.evaluate(()=>window.sameDocument),true)

      await page.goto(home('#work'))
      await page.waitForSelector('body.live.paused')
      const before = await page.screenshot({clip:{x:0,y:200,width:650,height:550}})
      await page.mouse.move(300,450)
      await page.mouse.down()
      await page.mouse.move(520,450,{steps:8})
      await page.mouse.up()
      await page.waitForTimeout(250)
      assert(await changed(before,await page.screenshot({clip:{x:0,y:200,width:650,height:550}})),scheme+' drag')

      // Scroll stops follow the viewport.
      for (const [width,height] of [[390,844],[320,568],[768,1024],[1200,800],[1440,900]]) {
        await page.setViewportSize({width,height})
        for (const id of ['skills','contact']) {
          await page.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:'instant'}),id)
          await page.waitForFunction(n=>document.querySelector('.caption b').textContent===n,'0'+(ids.indexOf(id)+1))
        }
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow')
        // Below 1200 px the compact header carries the toggle.
        const visible = page.locator('.theme-toggle:visible')
        const toggle = await visible.boundingBox()
        assert(toggle && toggle.x>=0 && toggle.x+toggle.width<=width && toggle.width>=44,width+' toggle cropped')
        const pressed = await visible.getAttribute('aria-pressed')
        await visible.click()
        assert.notEqual(await visible.getAttribute('aria-pressed'),pressed,width+' toggle')
        await visible.click()
      }

      // Contact hands over to the footer: the glow is gone once the city is in view.
      await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
      await page.waitForFunction(()=>/(\/ 0|, 0)\)$/.test(getComputedStyle(document.body).getPropertyValue('--glow').trim()) ||
        document.body.style.getPropertyValue('--glow').endsWith('/ 0)'))
      assert(await page.locator('footer.city-footer').isVisible())
      assert.equal(await page.locator('main section').count(),8)
      assert.equal(await page.locator(scheme==='light'?'.city-day':'.city-night').isVisible(),true)

      // A lost context falls back to the still image, then recovers in the same theme.
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
      const live = await shot()
      await page.evaluate(()=>{
        window.loser=document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context')
        window.loser.loseContext()
      })
      await page.waitForSelector('body:not(.live)')
      await page.evaluate(()=>window.loser.restoreContext())
      await page.waitForSelector('body.live')
      assert(!await changed(live,await shot()),scheme+' restored scene differs')

      await page.emulateMedia({reducedMotion:'no-preference'})
      await page.goto(home('#work'))
      await page.waitForSelector('body.live:not(.paused)')
      await page.locator('#explore').click()
      for (let i=0;i<10;i++) {
        if (i) await page.locator('#explore').click()
        await page.locator('.flow').waitFor()
        // The panel slides in. A click retried mid-slide can scroll the page, which closes it.
        await page.locator('.flow').evaluate(panel=>Promise.all(panel.getAnimations().map(animation=>animation.finished)))
        await page.locator('.flow li button').nth(i%3).click()
        await page.keyboard.press('Escape')
        await page.locator('.flow').waitFor({state:'detached'})
        assert.equal(await page.locator('.node-map').count(),0)
      }
      await one()
      assert.deepEqual(errors,[],scheme)
      await context.close()

      // Plain HTML stays readable without scripts and without WebGL.
      for (const javaScriptEnabled of [false,true]) {
        const plain = await browser.newContext({colorScheme:scheme,javaScriptEnabled,viewport:{width:390,height:844}})
        if (javaScriptEnabled) await plain.addInitScript(()=>{
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...rest){ return type==='webgl2'?null:get.call(this,type,...rest) }
        })
        const fallback = await plain.newPage()
        await fallback.goto(home())
        assert.equal(await fallback.locator('body.live').count(),0)
        for (const id of ids) assert(await fallback.locator('#'+id).isVisible(),id)
        assert(await fallback.locator('footer.city-footer').count())
        if (process.env.CAPTURE) await fallback.screenshot({path:process.env.CAPTURE+'/fallback-'+scheme+(javaScriptEnabled?'-nowebgl':'-noscript')+'.jpg',quality:80})
        await plain.close()
      }
      console.log(scheme,'passed')
    }
  } finally { await browser.close() }
}
verify().catch(e=>{console.error(e.message);process.exitCode=1})
