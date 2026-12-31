// Gallery, case studies and comparison in both themes at 390 and 1440 px. Needs a served site-output.
const {chromium} = require('playwright-core')
const path = require('node:path')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
const pages = [['work','work/'],['snapcart','work/snapcart/'],['rydex','work/rydex/'],['graph','work/graph/'],
  ['compare','work/compare/?left=snapcart&right=rydex']]
async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
  try {
    for (const width of [390,1440]) for (const [name,route] of pages) {
      const phone = width < 740, shots = []
      for (const scheme of ['light','dark']) {
        const context = await browser.newContext({viewport:{width,height:phone?844:900},colorScheme:scheme,
          reducedMotion:'reduce',isMobile:phone,hasTouch:phone})
        const page = await context.newPage()
        await page.goto(new URL(route,url).href,{waitUntil:'networkidle'})
        // The gallery lists every public repository. The reviewed projects are in the first rows.
        const clip = name==='work' ? await page.evaluate(()=>({x:0,y:0,width:innerWidth,
          height:Math.ceil([...document.querySelectorAll('#gallery article')][2].getBoundingClientRect().bottom+scrollY+24)})) : undefined
        shots.push('<img src="data:image/png;base64,'+(await page.screenshot({fullPage:true,clip})).toString('base64')+'">')
        await context.close()
      }
      const shown = phone?360:720
      const sheet = await browser.newPage({viewport:{width:shown*2+30,height:600}})
      await sheet.setContent('<style>body{margin:10px;background:#888;display:flex;gap:10px;align-items:start}img{width:'+shown+'px}</style>'+shots.join(''))
      await sheet.screenshot({path:path.join(__dirname,name+'-'+width+'.jpg'),type:'jpeg',quality:72,fullPage:true})
      await sheet.close()
    }
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
