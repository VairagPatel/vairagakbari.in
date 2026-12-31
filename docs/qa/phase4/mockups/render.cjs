// Render the light/dark boards to images. Needs playwright-core and CHROME_PATH. Run npm ci first for the fonts.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
async function render() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--allow-file-access-from-files']})
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1.5})
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    page.on('requestfailed',r=>errors.push('failed '+r.url()))
    await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href,{waitUntil:'load'})
    await page.evaluate(()=>document.fonts.ready)
    for (const id of ['header','hero','scene','city','phones'])
      await page.locator('#row-'+id).screenshot({path:path.join(__dirname,id+'.jpg'),type:'jpeg',quality:86})
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
}
render().catch(e=>{console.error(e);process.exitCode=1})
