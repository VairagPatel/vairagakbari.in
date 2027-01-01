// Shared footer on every route: links without scripts, uncropped text and scenes, lazy art and print.
// Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8080/'
const routes = [...fs.readFileSync('site-output/sitemap.xml','utf8').matchAll(/<loc>https:\/\/vairagakbari\.in(.*?)<\/loc>/g)]
  .map(m=>m[1]).concat('/404.html','/work/compare/?left=rydex&right=snapcart')

async function verify() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try {
    // Without scripts, every footer link is present, visible and resolves.
    const checked = new Set()
    for (const width of [320,390,1440]) {
      const context = await browser.newContext({javaScriptEnabled:false,viewport:{width,height:800}})
      const page = await context.newPage()
      for (const route of routes) {
        await page.goto(new URL(route,url).href)
        const footer = page.locator('footer.city-footer'), where = width+' '+route
        assert.equal(await footer.count(),1,where)
        const links = await footer.locator('a').evaluateAll(all=>all.map(a=>{
          const box=a.getBoundingClientRect()
          return {href:a.getAttribute('href'),text:a.textContent.trim(),left:box.left,right:box.right,height:box.height,
            clipped:a.scrollWidth>a.clientWidth+1}
        }))
        assert(links.length>=13,where)
        for (const link of links) {
          assert(link.left>=0&&link.right<=width&&!link.clipped,where+' cropped '+link.text)
          assert(link.height>=44,where+' small target '+link.text)
          if (link.href.startsWith('/')&&!checked.has(link.href)) {
            const response = await page.request.get(new URL(link.href,url).href)
            assert.equal(response.status(),200,link.href)
            checked.add(link.href)
          }
        }
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),where+' overflow')
        assert.equal(await page.locator('[id=top]').count(),1,where)
      }
      await page.goto(new URL('work/',url).href)
      await page.locator('.city-top').click()
      await page.waitForFunction(()=>scrollY===0).catch(()=>{ throw Error('Back to top failed at '+width) })
      await context.close()
    }

    // The three project scenes sit inside the part of the art that is shown.
    for (const [width,suffix] of [[320,'-narrow'],[390,'-narrow'],[700,'-narrow'],[701,''],[900,''],[1440,''],[1920,'']]) {
      const page = await browser.newPage({viewport:{width,height:900},colorScheme:'light'})
      await page.goto(new URL('work/',url).href)
      await page.locator('.city-art').scrollIntoViewIfNeeded()
      const image = page.locator('.city-day img')
      await image.evaluate(img=>img.decode())
      const shown = await image.evaluate(img=>{
        const box=img.getBoundingClientRect()
        const scale=Math.max(box.width/img.naturalWidth,box.height/img.naturalHeight)
        return {src:img.currentSrc,columns:box.width/scale,rows:box.height/scale}
      })
      assert(shown.src.endsWith('city-day'+suffix+'.svg'),width+' '+shown.src)
      assert(shown.columns>=(suffix?194:469),width+' shows '+shown.columns+' columns')
      // The train, at row 61, is the highest thing that moves in #71.
      assert(shown.rows>=67,width+' shows '+shown.rows+' rows')
      await page.close()
    }

    // The compact strip is shorter but still shows the whole graph office, whose mast starts at row 39.
    for (const width of [320,390,700,1440,1920]) {
      const page = await browser.newPage({viewport:{width,height:900},colorScheme:'light'})
      await page.goto(new URL('lab/rydex/',url).href)
      await page.locator('.city-art').scrollIntoViewIfNeeded()
      const image = page.locator('.city-day img')
      await image.evaluate(img=>img.decode())
      const rows = await image.evaluate(img=>{
        const box=img.getBoundingClientRect()
        return box.height/Math.max(box.width/img.naturalWidth,box.height/img.naturalHeight)
      })
      assert(rows>=89,width+' compact shows '+rows+' rows')
      await page.close()
    }

    // Art waits until the visitor is near it, only the current theme downloads, and nothing shifts.
    for (const scheme of ['light','dark']) {
      const context = await browser.newContext({viewport:{width:390,height:700},colorScheme:scheme})
      const page = await context.newPage(), requests = []
      page.on('request',r=>{ if(r.url().endsWith('.svg')) requests.push(new URL(r.url()).pathname) })
      await page.goto(new URL('writing/rydex-nearby-search/',url).href,{waitUntil:'networkidle'})
      assert.deepEqual(requests,[],'art loaded at the top of a long page')
      await page.evaluate(()=>{ window.shift=0; new PerformanceObserver(list=>{ for(const e of list.getEntries()) window.shift+=e.value }).observe({type:'layout-shift'}) })
      const theme = scheme==='light'?'day':'night'
      await page.locator('.city-art').scrollIntoViewIfNeeded()
      await page.locator('.city-'+theme+' img').evaluate(img=>img.decode())
      await page.waitForTimeout(300)
      // The animation reads the same file again, from the cache. No other drawing is requested.
      assert.deepEqual([...new Set(requests)],['/city/city-'+theme+'-narrow.svg'])
      assert.equal(await page.evaluate(()=>window.shift),0,'layout shift')
      // The header toggle swaps the art.
      await page.locator('.theme-toggle:visible').click()
      assert.equal(await page.locator('.city-'+(theme==='day'?'night':'day')).isVisible(),true)
      assert.equal(await page.locator('.city-'+theme).isVisible(),false)
      await page.emulateMedia({media:'print'})
      assert.equal(await page.locator('footer.city-footer').isVisible(),false,'print')
      await context.close()
    }
  } finally { await browser.close() }
  console.log('Footer checks passed on',routes.length,'routes')
}
verify().catch(e=>{console.error(e.message);process.exitCode=1})
