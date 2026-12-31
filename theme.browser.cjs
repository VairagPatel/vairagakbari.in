// Both themes on every route: contrast, overflow, toggle persistence, storage and no-script fallbacks.
// Needs playwright-core, axe-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8')
const routes = [...fs.readFileSync('site-output/sitemap.xml','utf8').matchAll(/<loc>https:\/\/vairagakbari\.in(.*?)<\/loc>/g)]
  .map(m=>m[1]).concat('/404.html','/work/compare/?left=rydex&right=snapcart','/?tour=engineering&step=2',
    '/writing/topic/product/')

async function verify() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  const problems = []
  const open = async options => {
    const context = await browser.newContext({bypassCSP:true,reducedMotion:'reduce',...options})
    await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort())
    return context
  }
  try {
    for (const scheme of ['light','dark']) for (const width of [320,390,720,1440]) {
      const context = await open({viewport:{width,height:900},colorScheme:scheme})
      const page = await context.newPage()
      page.on('pageerror',e=>problems.push(page.url()+' '+e.message))
      for (const route of routes) {
        await page.goto(new URL(route,url).href,{waitUntil:'networkidle'})
        const where = `${scheme} ${width} ${route}`
        // 720 CSS px is a 1440 window at 200% zoom.
        const over = await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
        if (over>0) problems.push(where+' overflows by '+over)
        if (width===320 || width===720) continue
        // axe skips text over gradients. Drop them so it compares against the solid theme colour.
        await page.addStyleTag({content:'*,*::before,*::after{background-image:none!important}'})
        await page.addScriptTag({content:axe})
        const found = await page.evaluate(async()=>(await window.axe.run(document,{runOnly:['color-contrast']})).violations
          .flatMap(v=>v.nodes.map(n=>n.target.join(' ')+' '+(n.any[0]?.data?.fgColor)+' on '+n.any[0]?.data?.bgColor+' '+n.any[0]?.data?.contrastRatio)))
        for (const item of found) problems.push(where+' contrast '+item)
      }
      await context.close()
    }

    // The system theme applies first. A manual choice then survives reload and routes.
    const context = await open({colorScheme:'light'})
    const page = await context.newPage()
    const background = () => page.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor)
    await page.goto(new URL('work/',url).href)
    const toggle = page.locator('.theme-toggle')
    const light = await background()
    assert.equal(await toggle.getAttribute('aria-pressed'),'false')
    await toggle.focus()
    assert.notEqual(await toggle.evaluate(el=>getComputedStyle(el).outlineStyle),'none')
    await page.keyboard.press('Enter')
    assert.notEqual(await background(),light)
    await page.reload()
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark')
    await page.goto(new URL('experience/',url).href)
    assert.equal(await page.locator('.theme-toggle').getAttribute('aria-pressed'),'true')
    await context.close()

    for (const [name,options,script] of [
      ['blocked storage',{},()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})],
      ['no script',{javaScriptEnabled:false},null]]) {
      const context = await open({colorScheme:'light',...options})
      if (script) await context.addInitScript(script)
      const page = await context.newPage(), errors = []
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(new URL('work/',url).href)
      const toggle = page.locator('.theme-toggle')
      if (script) {
        await toggle.click()
        assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark',name)
      } else assert.equal(await toggle.isVisible(),false,name)
      assert.deepEqual(errors,[],name)
      await context.close()
    }
  } finally { await browser.close() }
  console.log(problems.join('\n'))
  console.log(routes.length,'routes,',problems.length,'problems')
  assert.equal(problems.length,0)
  console.log('Theme checks passed')
}
verify().catch(e=>{console.error(e.message);process.exitCode=1})
