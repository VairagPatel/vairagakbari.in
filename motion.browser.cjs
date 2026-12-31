// Motion: entrances, one-time reveals, reduced motion, no script, deep links, keyboard,
// history and no leftover animations. Needs playwright-core, CHROME_PATH and a served site-output.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
const routes = [...fs.readFileSync('site-output/sitemap.xml','utf8').matchAll(/<loc>https:\/\/vairagakbari\.in(.*?)<\/loc>/g)].map(m=>m[1])
const at = route => new URL(route,url).href

async function verify() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  const errors = []
  const open = async options => {
    const context = await browser.newContext({viewport:{width:390,height:844},...options})
    await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort())
    const page = await context.newPage()
    page.on('pageerror',e=>errors.push(page.url()+' '+e.message))
    return page
  }
  // CSS and script animations, including pseudo-elements.
  const moving = page => page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running')
    .map(a=>a.animationName||'reveal'))
  const forever = page => page.evaluate(()=>document.getAnimations()
    .filter(a=>a.effect.getComputedTiming().iterations===Infinity).map(a=>a.animationName||'script'))
  // Text that an entrance or reveal has left faded.
  const faded = page => page.evaluate(()=>[...document.querySelectorAll('h1,h2,h3,p,.pill,article')]
    .filter(el=>el.checkVisibility() && !el.checkVisibility({opacityProperty:true})).map(el=>el.tagName+' '+el.textContent.slice(0,40)))
  const scrollThrough = page => page.evaluate(async()=>{
    for (let y=0; y<document.body.scrollHeight; y+=300) {
      scrollTo({top:y,behavior:'instant'})
      await new Promise(r=>setTimeout(r,40))
    }
  })
  try {
    // Every route settles: nothing loops and nothing stays faded.
    const page = await open()
    for (const route of routes) {
      await page.goto(at(route),{waitUntil:'networkidle'})
      if (route !== '/home/') {
        await scrollThrough(page)
        assert.deepEqual(await forever(page).then(a=>a.filter(n=>['enter','panel','sweep','sweep-again','reveal'].includes(n))),[],route)
        await page.waitForTimeout(2000)
        assert.deepEqual(await faded(page),[],route)
      }
    }

    // Landing enters, then stops.
    await page.goto(at(''))
    assert.ok((await moving(page)).includes('enter'))
    assert.ok((await moving(page)).includes('sweep'))
    await page.waitForTimeout(4500)
    assert.deepEqual(await moving(page),[])

    // A reveal plays once.
    await page.goto(at('work/rydex/'))
    const count = () => page.evaluate(()=>document.getAnimations().filter(a=>a.constructor===Animation).length)
    assert.equal(await count(),0)
    await page.locator('#evidence').scrollIntoViewIfNeeded()
    await page.waitForFunction(()=>document.getAnimations().some(a=>a.constructor===Animation))
    await page.waitForTimeout(1500)
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
    await page.waitForTimeout(100)
    await page.locator('#evidence').scrollIntoViewIfNeeded()
    await page.waitForTimeout(100)
    assert.equal(await count(),0)

    // Deep links, queries and keyboard focus skip the delay.
    for (const route of ['work/rydex/#evidence','work/?q=rydex','?tour=recruiter&step=2']) {
      await page.goto(at(route))
      assert.deepEqual(await moving(page),[],route)
    }
    await page.goto(at(''))
    await page.keyboard.press('Tab')
    assert.deepEqual(await moving(page).then(a=>a.filter(n=>n==='enter')),[])

    // Back and Forward, also when pages are left mid-animation.
    await page.goto(at(''))
    await page.goto(at('work/'))
    await page.goto(at('work/snapcart/'))
    for (const go of ['goBack','goBack','goForward','goForward','goBack']) await page[go]({waitUntil:'commit'})
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)
    assert.equal(new URL(page.url()).pathname,'/work/')
    assert.deepEqual(await faded(page),[])

    // Reduced motion and no script.
    for (const [name,options] of [['reduced motion',{reducedMotion:'reduce'}],['no script',{javaScriptEnabled:false}]]) {
      const page = await open(options)
      for (const route of routes) {
        await page.goto(at(route))
        if (name === 'reduced motion') {
          assert.deepEqual(await moving(page),[],name+' '+route)
          if (route !== '/home/') {
            await scrollThrough(page)
            assert.deepEqual(await moving(page),[],name+' '+route)
          }
        }
        await page.waitForTimeout(name === 'no script' ? 1000 : 0)
        // Without script the home keeps its static sections.
        assert.deepEqual(await faded(page),[],name+' '+route)
      }
      await page.context().close()
    }

    // A primary action answers a press.
    await page.goto(at(''))
    await page.waitForTimeout(1200)
    const pill = page.locator('.pill').first()
    await pill.hover()
    await page.mouse.down()
    await page.waitForTimeout(250)
    assert.equal(await pill.evaluate(el=>getComputedStyle(el).scale),'0.97')
    await page.mouse.move(0,0)
    await page.mouse.up()
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
  console.log('Motion checks passed on',routes.length,'routes')
}
verify().catch(e=>{console.error(e.message);process.exitCode=1})
