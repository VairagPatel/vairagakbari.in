// First viewport and full page of / in both themes. Needs playwright-core, CHROME_PATH and a served
// site-output at PORTFOLIO_URL.
const {chromium} = require('playwright-core')
const path = require('node:path')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'

async function capture() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
  for (const scheme of ['light','dark']) for (const [width,height] of [[1440,900],[390,844],[320,568]]) {
    const page = await browser.newPage({viewport:{width,height},colorScheme:scheme,reducedMotion:'reduce'})
    const shot = (name,fullPage) => page.screenshot({path:path.join(__dirname,name+'-'+scheme+'-'+width+'.jpg'),
      type:'jpeg',quality:80,fullPage})
    await page.goto(url,{waitUntil:'networkidle'})
    await page.evaluate(()=>document.fonts.ready)
    await shot('first',false)
    // The footer art is lazy. Load it, then return to the top.
    await page.locator('.city-art').scrollIntoViewIfNeeded()
    await page.locator('.city-art picture:visible img').evaluate(img=>img.decode())
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
    await shot('full',true)
    await page.close()
  }
  await browser.close()
}
capture().catch(e=>{console.error(e.message);process.exitCode=1})
