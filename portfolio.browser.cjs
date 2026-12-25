// Run with playwright-core installed and CHROME_PATH pointing at Chrome.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const url = 'http://127.0.0.1:8080/'
async function verify() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:['--enable-unsafe-swiftshader']})
  try {
    const page = await browser.newPage({reducedMotion:'reduce'})
    page.setDefaultTimeout(5000)
    await page.goto(url)
    await page.getByText('Enter portfolio').click()
    const button = page.getByRole('button')
    await page.getByText('Play motion').waitFor()
    const canvas = page.locator('canvas')
    const capture = () => canvas.screenshot()
    const first = await capture()
    assert.deepEqual(await capture(),first)
    await button.click()
    await page.getByText('Pause motion').waitFor()
    await page.waitForTimeout(400)
    await button.click()
    const paused = await capture()
    assert.ok(!paused.equals(first))
    assert.ok(paused.equals(await capture()))
    const box = await canvas.boundingBox()
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
    await page.mouse.down()
    await page.mouse.move(box.x+box.width/2+90,box.y+box.height/2)
    await page.mouse.up()
    assert.ok(!paused.equals(await capture()))
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.getByText('Pause motion').waitFor()
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.getByText('Play motion').waitFor()
    for(const width of [320,390,768,1440]){
      await page.setViewportSize({width,height:844})
      for(const route of ['', 'home/']){
        await page.goto(url+route)
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
      }
    }
    await page.addInitScript(()=>{ HTMLCanvasElement.prototype.getContext=()=>null })
    await page.reload()
    assert.ok(await button.isHidden())
    assert.ok(await page.evaluate(async()=>{
      const img = new Image()
      img.src = '/knot.webp'
      await img.decode()
      return img.width > 0 && getComputedStyle(document.querySelector('.stage')).backgroundImage.includes('knot.webp')
    }))
    await page.getByText('Explore work').click()
    assert.equal(page.url(),url+'home/#work')
    console.log('Navigation, motion, drag, viewport widths and static fallback passed')
  } finally { await browser.close() }
}
verify().catch(error=>{ console.error(error); process.exitCode=1 })
