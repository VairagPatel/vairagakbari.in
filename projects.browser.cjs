// Gallery → comparison → source → lab → back for each project, by keyboard, plus long names and reading order.
// Needs playwright-core, axe-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const base = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8092/'
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8')
const entries = JSON.parse(fs.readFileSync('site-output/work/evidence.json','utf8'))

async function journey(browser,width) {
  const context = await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',bypassCSP:true})
  // Source links are checked by address. GitHub itself is stubbed.
  await context.route('https://github.com/**',r=>r.fulfill({contentType:'text/html',body:'<h1>Source</h1>'}))
  const page = await context.newPage(), errors = []
  page.setDefaultTimeout(9000)
  page.on('pageerror',e=>errors.push(e.message))
  const press = async locator => { await locator.focus(); await page.keyboard.press('Enter') }
  const back = async url => { await page.goBack(); await page.waitForURL(url) }
  const fits = async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow '+page.url())
  const accessible = async()=>{
    await page.addScriptTag({content:axe})
    const found = await page.evaluate(async()=>(await window.axe.run()).violations.map(v=>v.id+' '+v.nodes[0].target))
    assert.deepEqual(found,[],page.url())
  }
  for (const entry of entries) {
    const {id} = entry
    const gallery = base+'work/?q='+encodeURIComponent(entry.name.split(' ')[0])
    await page.goto(gallery)
    const card = page.locator('#gallery article:visible').filter({has:page.locator('a.case-link[href^="/work/'+id+'/"]')})
    assert.deepEqual(await card.locator('dt').allTextContents(),['Problem','Decision','Limitation','Outcome · shipped'])
    assert.deepEqual(await card.locator('.sources a').evaluateAll(a=>a.map(x=>x.href)),entry.sources.map(s=>s.url))
    await fits(); await accessible()

    await press(card.locator('.paths a',{hasText:'Compare'}))
    await page.locator('#answers section').nth(8).waitFor()
    const comparison = page.url()
    assert.equal(new URL(comparison).searchParams.get('left'),id)
    assert.equal(new URL(comparison).searchParams.get('q'),new URL(gallery).searchParams.get('q'))
    await page.locator('#swap').press('Enter')
    assert.equal(new URL(page.url()).searchParams.get('q'),new URL(gallery).searchParams.get('q'))
    await page.locator('#swap').press('Enter')
    await fits(); await accessible()
    // Rows are as tall as their text, not a full screen each.
    assert.ok(await page.locator('#answers section').nth(3).evaluate(e=>e.offsetHeight<innerHeight*.7))

    await press(page.locator('#answers a[href="'+entry.sources[0].url+'"]').first())
    await page.waitForURL(entry.sources[0].url)
    await back(comparison)
    await page.locator('#answers section').nth(8).waitFor()
    await press(page.locator('#answers a[href^="/lab/'+id+'/"]'))
    await page.waitForURL(u=>u.pathname==='/lab/'+id+'/')
    await back(comparison)
    // Each swap added a history entry, as before. Back walks through both, then reaches the gallery.
    await page.goBack(); await page.goBack()
    assert.equal(page.url(),comparison)
    await back(gallery)

    await press(card.locator('a.case-link'))
    await page.waitForSelector('#evidence')
    const study = page.url()
    assert.deepEqual(await page.locator('.glance h3').allTextContents(),['Problem','Decision','Limitation','Outcome · shipped'])
    assert.equal(await page.locator('.proposal h3').textContent(),'Proposed · not in the reviewed code')
    assert.ok(await page.evaluate(()=>document.querySelector('.glance>div').offsetWidth>=document.querySelector('.steps').offsetWidth-1))
    // The tour link style must not reach the evidence box.
    assert.equal(await page.locator('#evidence').evaluate(e=>getComputedStyle(e).textDecorationLine),'none')
    await fits(); await accessible()
    await press(page.locator('#evidence .sources a').first())
    await page.waitForURL(entry.sources[0].url)
    await back(study)
    await press(page.locator('.ways a[href="/lab/'+id+'/"]'))
    await page.waitForURL(u=>u.pathname==='/lab/'+id+'/')
    await back(study)
    // The shared header hides the page's own back link. Visitors return through Work.
    if (width < 1200) {
      await press(page.locator('#site-bar .bar-menu'))
      await press(page.locator('#site-menu .chips').first().locator('a[href*="/work/"]'))
    } else await press(page.locator('header .site-links a[href^="/work/"]'))
    await page.waitForURL(gallery)
    for (const anchor of ['problem','decision','limitation','outcome','evidence']) {
      await page.goto(base+'work/'+id+'/#'+anchor)
      assert.ok(await page.locator('#'+anchor).evaluate(e=>e.getBoundingClientRect().top<innerHeight&&e.getBoundingClientRect().bottom>0),id+' #'+anchor)
    }
  }

  // Keyboard focus gets the same card highlight as the pointer.
  await page.goto(base+'work/')
  const first = page.locator('#gallery article').first()
  const border = ()=>first.evaluate(e=>getComputedStyle(e).borderTopColor)
  const rest = await border()
  await first.locator('h2').hover()
  const hover = await border()
  await page.mouse.move(0,0)
  await first.locator('a.case-link').focus()
  assert.notEqual(hover,rest)
  assert.equal(await border(),hover)

  // Visual order follows document order inside cards, case studies and comparison rows.
  const ordered = selector => page.locator(selector).evaluateAll(list=>list.map(e=>e.getBoundingClientRect()).every((r,i,all)=>!i||r.top>=all[i-1].bottom-1))
  assert.ok(await ordered('#gallery article:first-child dl>div'))
  if (width < 640) assert.ok(await ordered('#gallery article:not([hidden])'))
  await page.goto(base+'work/snapcart/')
  if (width <= 800) assert.ok(await ordered('.glance article'))
  await page.goto(base+'work/compare/')
  await page.locator('#answers section').nth(8).waitFor()
  if (width <= 760) assert.ok(await ordered('#answers section:first-child>*'))

  // Long unbroken names wrap instead of widening the page.
  const long = 'Extraordinarily'.repeat(6)
  for (const [route,selector] of [['work/','#gallery h2'],['work/snapcart/','.glance p'],['work/compare/','#answers h3']]) {
    await page.goto(base+route)
    await page.locator(selector).first().waitFor()
    await page.locator(selector).first().evaluate((e,text)=>{e.textContent=text},long)
    await fits()
  }
  assert.deepEqual(errors,[])
  await context.close()
  console.log(width,'passed')
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
  try { for (const width of [1440,390,320]) await journey(browser,width) }
  finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
