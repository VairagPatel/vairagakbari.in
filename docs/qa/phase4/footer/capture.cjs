// Still frames of the footer in both themes at 320, 390 and 1440 px.
// Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'

async function capture() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try {
    const sheet = await browser.newPage()
    for (const [name,route] of [['full','work/'],['compact','lab/rydex/']]) for (const width of [320,390,1440]) {
      const frames = []
      for (const scheme of ['light','dark']) {
        const context = await browser.newContext({viewport:{width,height:900},colorScheme:scheme,reducedMotion:'reduce',deviceScaleFactor:1})
        const page = await context.newPage(), errors = []
        page.on('pageerror',e=>errors.push(e.message))
        await page.goto(new URL(route,url).href,{waitUntil:'networkidle'})
        // The floating search button belongs to the page, not the footer.
        await page.addStyleTag({content:'body>:not(header):not(main):not(footer){visibility:hidden}'}).catch(()=>{})
        await page.locator('.city-art').scrollIntoViewIfNeeded()
        await page.locator('.city-'+(scheme==='light'?'day':'night')+' img').evaluate(img=>img.decode())
        frames.push({scheme,data:(await page.locator('footer.city-footer').screenshot({style:'body>button,.command-trigger{visibility:hidden}'})).toString('base64')})
        assert.deepEqual(errors,[])
        await context.close()
      }
      await sheet.setViewportSize({width:width*2+48,height:200})
      await sheet.setContent('<body style="margin:0;padding:16px;background:#8b8d94;display:flex;gap:16px;align-items:start">'+
        frames.map(f=>`<img width="${width}" alt="${f.scheme}" src="data:image/png;base64,${f.data}">`).join(''))
      await sheet.screenshot({path:path.join(__dirname,name+'-'+width+'.jpg'),fullPage:true,type:'jpeg',quality:86})
    }
  } finally { await browser.close() }
}
capture().catch(e=>{console.error(e);process.exitCode=1})
