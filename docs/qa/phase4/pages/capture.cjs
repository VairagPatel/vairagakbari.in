// Captures by template (light beside dark), gallery and error states, and printed pages.
// Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
// The printed sheet also needs macOS, which rasterizes the PDFs with PDFKit (pdf-pages.swift).
const {chromium} = require('playwright-core')
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const base = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
const out = __dirname
const templates = {experience:'experience/', resume:'resume/', writing:'writing/', topic:'writing/topic/product/',
  article:'writing/rydex-nearby-search/', jtbd:'writing/jobs-to-be-done/', life:'life/', notfound:'writing/no-such-note/'}

async function open(browser, options) {
  const page = await browser.newPage({reducedMotion:'reduce', ...options})
  // The image CDN only exists on Netlify. Serve the original file in its place.
  await page.route('**/.netlify/images**', route => route.continue({
    url:new URL(new URL(route.request().url()).searchParams.get('url'), base).href}))
  return page
}

async function load(page, route) {
  await page.goto(new URL(route, base).href, {waitUntil:'networkidle'})
  // Footer art is lazy.
  await page.locator('footer.city-footer img:visible').scrollIntoViewIfNeeded()
  await page.locator('footer.city-footer img:visible').evaluate(img => img.decode())
  await page.evaluate(() => scrollTo({top:0, behavior:'instant'}))
  await page.waitForTimeout(300)
}

// Lay screenshots side by side on a grey ground.
async function sheet(browser, file, shots, scale = 1, caption = []) {
  const page = await browser.newPage({viewport:{width:400, height:300}})
  const figures = shots.map((shot, i) => `<figure><figcaption>${caption[i] || ''}</figcaption><img src="data:image/png;base64,${shot.toString('base64')}"></figure>`)
  await page.setContent('<style>body{margin:0;background:#888;font:14px/1.6 monospace}#all{display:inline-flex;align-items:flex-start;gap:8px;padding:8px}figure{margin:0}</style><div id="all">' + figures.join('') + '</div>')
  await page.locator('img').evaluateAll((images, scale) => Promise.all(images.map(async img => {
    await img.decode()
    img.style.width = img.naturalWidth * scale + 'px'
  })), scale)
  await page.locator('#all').screenshot({path:path.join(out, file), type:'jpeg', quality:70})
  await page.close()
}

async function capture() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
  try {
    for (const [name, route] of Object.entries(templates)) for (const width of [390, 1440]) {
      const shots = []
      for (const colorScheme of ['light', 'dark']) {
        const page = await open(browser, {viewport:{width, height:width === 390 ? 844 : 900}, colorScheme})
        await load(page, route)
        shots.push(await page.screenshot({fullPage:true}))
        await page.close()
      }
      await sheet(browser, `${name}-${width}.jpg`, shots, width === 390 ? 1 : .5)
    }

    const states = []
    const phone = () => open(browser, {viewport:{width:390, height:844}, colorScheme:'dark'})
    let page = await phone()
    await load(page, 'life/')
    await page.locator('.active .photo').press('Enter')
    await page.locator('dialog img').evaluate(img => img.decode())
    states.push(await page.screenshot())
    await page.keyboard.press('Escape')
    await page.waitForSelector('.photo:focus')
    await page.waitForTimeout(300)
    states.push(await page.screenshot())
    await page.close()

    page = await phone()
    await page.route(url => /\.(jpe?g|webp)$/.test(url.searchParams.get('url') || url.pathname), route => route.abort())
    await page.goto(new URL('life/', base).href, {waitUntil:'networkidle'})
    states.push(await page.screenshot())
    await page.close()

    page = await phone()
    await load(page, 'no-such-page')
    await page.getByRole('main').getByRole('button', {name:'Search'}).click()
    await page.keyboard.type('rydex')
    await page.waitForSelector('#results [role=option]')
    states.push(await page.screenshot())
    await page.close()
    await sheet(browser, 'states.jpg', states, 1,
      ['Lightbox with previous and next', 'Closed: focus back on the photo', 'Missing photos keep their description', 'Search from an invalid address'])

    // Print from the night theme, as a worst case, with background graphics off (the Chrome default).
    if (process.platform !== 'darwin') return
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'print-'))
    const printed = [], labels = []
    for (const name of ['resume', 'experience', 'article', 'jtbd', 'life']) {
      const page = await open(browser, {viewport:{width:1440, height:900}, colorScheme:'dark'})
      await page.goto(new URL(templates[name], base).href, {waitUntil:'networkidle'})
      const file = path.join(temp, name + '.pdf')
      await page.pdf({path:file, format:'A4', preferCSSPageSize:true})
      await page.close()
      const count = Number(execFileSync('swift', [path.join(out, 'pdf-pages.swift'), file, path.join(temp, name)], {encoding:'utf8'}))
      for (let i = 1; i <= count; i++) {
        printed.push(fs.readFileSync(path.join(temp, `${name}-${i}.png`)))
        labels.push(`${name} ${i}/${count}`)
      }
    }
    // Two rows keep the sheet readable.
    const half = Math.ceil(printed.length / 2)
    await sheet(browser, 'print-1.jpg', printed.slice(0, half), .5, labels.slice(0, half))
    await sheet(browser, 'print-2.jpg', printed.slice(half), .5, labels.slice(half))
    fs.rmSync(temp, {recursive:true, force:true})
  } finally { await browser.close() }
}
capture().catch(e => { console.error(e); process.exitCode = 1 })
