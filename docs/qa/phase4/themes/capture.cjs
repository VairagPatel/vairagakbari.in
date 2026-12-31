// Contact sheets of both themes at 320, 390 and 1440 px. Needs a served site-output.
const {chromium} = require('playwright-core')
const path = require('node:path')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
const sheets = {
  main:['/','/work/','/experience/','/writing/','/resume/','/life/'],
  lab:['/lab/','/lab/rydex/','/lab/snapcart/','/lab/graph/','/system-design.html','/ask/'],
  more:['/work/rydex/','/work/compare/','/writing/rydex-nearby-search/','/404.html','/?tour=recruiter','/home/']
}
async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try {
    for (const width of [320,390,1440]) for (const [name,routes] of Object.entries(sheets)) {
      const height = width===1440?900:760, rows = []
      for (const scheme of ['light','dark']) {
        const context = await browser.newContext({viewport:{width,height},colorScheme:scheme,reducedMotion:'reduce'})
        const page = await context.newPage()
        const shots = []
        for (const route of routes) {
          await page.goto(new URL(route,url).href,{waitUntil:'networkidle'})
          await page.waitForTimeout(route==='/home/'?1500:200)
          shots.push('<img src="data:image/jpeg;base64,'+(await page.screenshot({type:'jpeg',quality:85})).toString('base64')+'">')
        }
        rows.push('<div>'+shots.join('')+'</div>')
        await context.close()
      }
      const shown = width===1440?360:240
      const sheet = await browser.newPage({viewport:{width:shown*6+70,height:600}})
      await sheet.setContent('<style>body{margin:5px;background:#888}div{display:flex;gap:10px;margin:5px}img{width:'+shown+'px}</style>'+rows.join(''))
      await sheet.screenshot({path:path.join(__dirname,name+'-'+width+'.jpg'),type:'jpeg',quality:78,fullPage:true})
      await sheet.close()
    }
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
