// Landing page: first and repeat visit, keyboard activation, Back, deferred scene bundle and
// readable content without fonts, scripts or finished animation.
// Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
const at = route => new URL(route,url).href
const heading = 'I build tools for store and fulfillment teams.'

async function verify() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  const open = async (options,block=()=>false) => {
    const context = await browser.newContext({viewport:{width:1440,height:900},...options})
    await context.route('**/*',r=>{
      const target = new URL(r.request().url())
      return target.origin!==new URL(url).origin || block(target.pathname) ? r.abort() : r.continue()
    })
    const page = await context.newPage(), requests = [], errors = []
    page.on('request',r=>requests.push(new URL(r.url()).pathname))
    page.on('pageerror',e=>errors.push(e.message))
    return {context,page,requests,errors}
  }
  const inFirstViewport = async (page,selector) => {
    const box = await page.locator(selector).boundingBox(), size = page.viewportSize()
    return box && box.y>=0 && box.y+box.height<=size.height && box.x>=0 && box.x+box.width<=size.width
  }
  try {
    for (const [width,height] of [[1440,900],[1024,768],[390,844],[320,568]]) {
      const {context,page,requests,errors} = await open({viewport:{width,height}})
      for (const visit of ['first','repeat']) {
        await page.goto(url,{waitUntil:'networkidle'})
        assert.equal((await page.locator('h1').innerText()).replace(/\s+/g,' '),heading,visit)
        for (const action of ['.hero-actions a[href="/home/"]','h1'])
          assert(await inFirstViewport(page,action),width+' '+visit+' '+action)
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow')
      }
      // The 3D scene waits for /home/.
      assert.deepEqual(requests.filter(p=>/scene|three|world|start\.js|knot/.test(p)),[],String(width))
      // The wide screen gets the portrait. Narrow screens do not download it.
      assert.equal(requests.includes('/profile.webp'),width>900,String(width))

      // Keyboard activation of each direct path, then Back.
      for (const [href,path] of [['/home/','/home/'],['/work/','/work/'],['/resume/','/resume/']]) {
        await page.goto(url,{waitUntil:'networkidle'})
        const link = page.locator('.hero-actions a[href="'+href+'"]')
        for (let i=0;i<30 && !await link.evaluate(el=>el===document.activeElement);i++) await page.keyboard.press('Tab')
        assert.notEqual(await link.evaluate(el=>getComputedStyle(el).outlineStyle),'none',href)
        await page.keyboard.press('Enter')
        await page.waitForURL(at(path))
        await page.goBack({waitUntil:'networkidle'})
        assert.equal(new URL(page.url()).pathname,'/')
        assert.equal(await page.locator('h1').isVisible(),true,'back from '+href)
        assert.equal(await page.locator('.tour-links').isVisible(),true,'back from '+href)
      }
      assert.deepEqual(errors,[])
      await context.close()
    }

    // The first paint, with the entrance still at its start and the font withheld.
    const early = await open({},path=>path.endsWith('.woff2'))
    await early.page.goto(url,{waitUntil:'commit'})
    await early.page.locator('h1').waitFor()
    const start = await early.page.evaluate(()=>{
      document.getAnimations().forEach(a=>{ a.pause(); a.currentTime=0 })
      return [...document.querySelectorAll('.hero-copy>:not([hidden])')].map(el=>Number(getComputedStyle(el).opacity))
    })
    assert(start.length>=4 && start.every(opacity=>opacity>=.2),String(start))
    await early.context.close()

    // Without scripts: all paths work and tour links, which need scripts, stay hidden.
    const plain = await open({javaScriptEnabled:false})
    await plain.page.goto(url)
    assert.equal(await plain.page.locator('.tour-links').isVisible(),false)
    for (const href of ['/home/','/work/','/resume/','/work/snapcart/','/work/rydex/','/work/graph/']) {
      assert.equal(await plain.page.locator('main a[href="'+href+'"]').first().isVisible(),true,href)
      assert.equal((await plain.page.request.get(at(href))).status(),200,href)
    }
    assert.equal(await plain.page.locator('main+footer.city-footer').count(),1)
    await plain.context.close()
  } finally { await browser.close() }
  console.log('Landing checks passed')
}
verify().catch(e=>{console.error(e.message);process.exitCode=1})
