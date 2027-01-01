// Run with playwright-core installed and CHROME_PATH pointing at Chrome.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
async function verify() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:['--enable-unsafe-swiftshader']})
  try {
    const page = await browser.newPage({reducedMotion:'reduce'})
    // Exclude the preview collaboration toolbar from pixel comparisons.
    await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin
      ?route.continue():route.abort())
    page.setDefaultTimeout(10000)
    await page.goto(url)
    await page.getByText('Enter portfolio').click()
    assert.equal(await page.locator('header button:not(.theme-toggle)').count(),0)
    await page.waitForSelector('.live.paused')
    const canvas = page.locator('canvas')
    const capture = () => canvas.screenshot()
    const first = await capture()
    assert.ok(first.equals(await capture()),"paused scene changed")
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.waitForSelector('.live:not(.paused)')
    await page.waitForTimeout(400)
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.waitForSelector('.live.paused')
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
    await page.waitForSelector('.live:not(.paused)')
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.waitForSelector('.live.paused')
    for(const width of [320,390,768,1440]){
      await page.setViewportSize({width,height:844})
      for(const route of ['', 'home/']){
        await page.goto(url+route)
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
      }
    }
    const ids=['top','about','experience','work','skills','system-design','life','contact']
    assert.deepEqual(await page.locator('nav a[href^="#"]').evaluateAll(as=>as.map(a=>a.hash.slice(1))),ids)
    assert.equal(await page.locator('.total').innerText(),'08')
    const frames=[]
    for(const [index,id] of [...ids,'work'].entries()){
      await page.locator('#'+id).evaluate(el=>el.scrollIntoView({behavior:'instant'}))
      // The section menu is closed, so the link is not visible.
      await page.waitForSelector('.menu nav [aria-current][href="#'+id+'"]',{state:'attached'})
      await page.waitForTimeout(200)
      assert.equal(await page.locator('.caption b').innerText(),String(ids.indexOf(id)+1).padStart(2,'0'))
      const shot=await capture()
      if(index>0) assert.ok(!shot.equals(frames[index-1]))
      frames.push(shot)
    }
    // Compare decoded pixels, allowing subpixel rasterization differences.
    const changed = await page.evaluate(async images=>{
      const pixels = await Promise.all(images.map(async src=>{
        const img=new Image()
        img.src='data:image/png;base64,'+src
        await img.decode()
        const c=document.createElement('canvas')
        c.width=img.width
        c.height=img.height
        const ctx=c.getContext('2d')
        ctx.drawImage(img,0,0)
        return ctx.getImageData(0,0,c.width,c.height).data
      }))
      return pixels[0].filter((channel,i)=>Math.abs(channel-pixels[1][i])>2).length
    },[frames[3],frames[8]].map(frame=>frame.toString('base64')))
    assert.ok(changed<100,'Work scene changed on return')
    await page.emulateMedia({reducedMotion:'no-preference'})
    for(const width of [1440,390,320]){
      await page.setViewportSize({width,height:width===320?568:844})
      await page.goto(url+'home/')
      await page.waitForSelector('.live')
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
      await page.keyboard.press('Tab')
      assert.equal(await page.evaluate(()=>document.activeElement.className),'skip')
      await page.keyboard.press('Enter')
      for(const href of ['#work','/resume/','#experience','#work','#contact','/experience/','/resume/','/work/snapcart/','/work/rydex/','/work/graph/']){
        await page.keyboard.press('Tab')
        const focused=await page.evaluate(()=>{
          const link=document.activeElement
          const rect=link.getBoundingClientRect()
          const visible=rect.top>=document.querySelector('header').offsetHeight &&
            rect.bottom<=innerHeight && getComputedStyle(link.closest('section').firstElementChild).opacity==='1'
          return visible && link.getAttribute('href')
        })
        assert.equal(focused,href)
      }
    }
    await page.addInitScript(()=>{ HTMLCanvasElement.prototype.getContext=()=>null })
    await page.reload()
    await page.waitForSelector('body:not(.starting):not(.live)')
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
