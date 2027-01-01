// Compact header and menu on phones and tablets: one overlay, focus and scroll restore, search deep link,
// touch targets, rotation, Back and no-script fallback.
// Needs playwright-core, axe-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8')
const routes=[...fs.readFileSync('site-output/sitemap.xml','utf8').matchAll(/<loc>https:\/\/vairagakbari\.in(.*?)<\/loc>/g)]
  .map(m=>m[1]).concat('/404.html','/work/compare/?left=rydex&right=snapcart')
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  const open=async(width,height,options={})=>{
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<900,reducedMotion:'reduce',...options})
    page.setDefaultTimeout(base.includes('127.0.0.1')?8000:30000)
    page.errors=[]
    page.on('pageerror',e=>page.errors.push(e.message))
    return page
  }
  // Everything on screen must be reachable: in the viewport, 44 px tall and not covered.
  const targets=(page,selector)=>page.$$eval(selector,nodes=>nodes.filter(n=>n.getClientRects().length).map(n=>{
    const r=n.getBoundingClientRect()
    return {name:n.textContent.trim()||n.getAttribute('aria-label'),w:r.width,h:r.height,in:r.left>=0&&r.right<=innerWidth}
  }).filter(t=>t.w<44||t.h<44||!t.in))
  try{
    for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024],[1024,768]]){
      const page=await open(width,height)
      const where=width+'x'+height
      for(const route of routes){
        await page.goto(new URL(route,base).href,{waitUntil:'load'})
        await page.waitForSelector('#site-bar .bar-pill')
        const at=where+' '+route
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),at+' overflows')
        assert.deepEqual(await targets(page,'#site-bar .bar-pill > *'),[],at)
        assert.equal(await page.locator('body > header').evaluate(el=>getComputedStyle(el).visibility),'hidden',at)
        // The toggle stays inside the bar, on one line with the menu button.
        assert.ok(await page.evaluate(()=>{
          const boxes=[...document.querySelectorAll('#site-bar .bar-pill > *')].map(n=>n.getBoundingClientRect())
          const bar=document.querySelector('#site-bar .bar-pill').getBoundingClientRect()
          return boxes.every(b=>b.top>=bar.top&&b.bottom<=bar.bottom)
        }),at+' bar wraps')
        // The search icon stays inside its button, whatever the page styles drawings as.
        assert.ok(await page.evaluate(()=>{
          const icon=document.querySelector('#site-bar svg').getBoundingClientRect()
          const button=document.querySelector('#site-bar .bar-search').getBoundingClientRect()
          return icon.width===18&&icon.left>=button.left&&icon.right<=button.right&&icon.top>=button.top&&icon.bottom<=button.bottom
        }),at+' search icon')
        await page.locator('#site-bar .bar-menu').tap()
        assert.deepEqual(await targets(page,'#site-menu a, #site-menu button'),[],at)
        const menu=await page.locator('#site-menu').boundingBox()
        assert.ok(menu.y+menu.height<=height,at+' menu leaves the screen')
        // The last item can be scrolled into the panel.
        const last=page.locator('#site-menu a').last()
        await last.scrollIntoViewIfNeeded()
        const item=await last.boundingBox()
        assert.ok(item.y+item.height<=menu.y+menu.height+1,at+' last item clipped')
        await page.locator('#site-bar .bar-menu').tap()
        assert.equal(await page.locator('#site-menu a').count(),0,at)
      }
      assert.deepEqual(page.errors,[],where)
      await page.close()
      console.log(where,routes.length,'routes passed')
    }

    const page=await open(390,844)
    const toggle=page.locator('#site-bar .bar-menu'),menu=page.locator('#site-menu')
    const state=()=>page.evaluate(()=>({
      menu:!document.querySelector('#site-menu').hidden,
      dialogs:[...document.body.children].filter(el=>el.shadowRoot?.querySelector('dialog[open]')).length,
      inert:[...document.body.children].filter(el=>el.inert).length,
      locked:getComputedStyle(document.documentElement).overflow==='hidden',
      y:scrollY,focus:document.activeElement?.className}))
    await page.goto(base+'work/')
    await page.evaluate(()=>scrollTo(0,600))
    const before=(await state()).y

    // Escape.
    await toggle.tap()
    let now=await state()
    assert.ok(now.menu&&now.locked&&now.inert>0)
    assert.equal(await toggle.getAttribute('aria-expanded'),'true')
    // Tab stays in the header and menu.
    for(let i=0;i<30;i++){
      await page.keyboard.press('Tab')
      assert.ok(await page.evaluate(()=>{
        const el=document.activeElement
        return el===document.body||!!el.closest('#site-bar')
      }),'focus left the menu')
    }
    await page.keyboard.press('Escape')
    now=await state()
    assert.ok(!now.menu&&!now.locked&&!now.inert)
    assert.deepEqual([now.y,now.focus],[before,'bar-menu'])

    // Outside tap. The tap must not reach the page underneath.
    await toggle.tap()
    // A tap sent before the backdrop is painted is dropped on a slow page. Nobody taps that fast.
    await page.waitForTimeout(300)
    await page.touchscreen.tap(20,830)
    now=await state()
    assert.ok(!now.menu&&!now.locked&&!now.inert)
    assert.deepEqual([now.y,now.focus],[before,'bar-menu'])
    assert.equal(page.url(),base+'work/')

    // Dragging over the backdrop does not scroll the page.
    await toggle.tap()
    const client=await page.context().newCDPSession(page)
    await client.send('Input.synthesizeScrollGesture',{x:20,y:820,yDistance:-300,gestureSourceType:'touch'})
    assert.equal((await state()).y,before)

    // Rotation keeps the menu open and on screen.
    await page.setViewportSize({width:844,height:390})
    assert.ok((await state()).menu)
    const box=await menu.boundingBox()
    assert.ok(box.x>=0&&box.x+box.width<=844&&box.y+box.height<=390)
    await page.setViewportSize({width:390,height:844})
    // Growing to a wide window closes it and gives the page header back.
    await page.setViewportSize({width:1280,height:800})
    await page.waitForFunction(()=>document.querySelector('#site-menu').hidden)
    now=await state()
    assert.ok(!now.menu&&!now.locked&&!now.inert)
    assert.ok(await page.locator('body > header').isVisible())
    assert.ok(!await page.locator('#site-bar').isVisible())
    await page.setViewportSize({width:390,height:844})

    // Menu to search: one overlay at a time, and closing returns focus to the header.
    await toggle.tap()
    await page.locator('#site-menu .menu-search').tap()
    now=await state()
    assert.deepEqual([now.menu,now.dialogs,now.inert],[false,1,0])
    await page.keyboard.press('Escape')
    assert.equal((await state()).focus,'bar-menu')
    await toggle.tap()
    await page.keyboard.press('Control+k')
    now=await state()
    assert.deepEqual([now.menu,now.dialogs,now.locked],[false,1,false])
    await page.keyboard.press('Escape')

    // Search to a lab deep link, then Back.
    await page.locator('#site-bar .bar-search').tap()
    const input=page.getByRole('combobox',{name:'Search portfolio destinations'})
    await input.fill('radius')
    await input.press('Enter')
    await page.waitForURL(url=>url.pathname==='/lab/rydex/')
    await page.goBack()
    await page.waitForURL(base+'work/')
    // The search returns with its words (#76). Closing it leaves nothing else open.
    await input.waitFor()
    assert.equal(await input.inputValue(),'radius')
    await page.keyboard.press('Escape')
    now=await state()
    assert.deepEqual([now.menu,now.dialogs,now.inert,now.locked,now.focus],[false,0,0,false,'bar-search'])

    // Back after a menu link.
    await toggle.tap()
    await page.locator('#site-menu a[href="/lab/"]').tap()
    await page.waitForURL(base+'lab/')
    assert.equal(await page.locator('#site-bar').count(),1)
    await page.goBack()
    await page.waitForURL(base+'work/')
    now=await state()
    assert.deepEqual([now.menu,now.inert,now.locked],[false,0,false])

    // A home section moves focus to it, and the counter stays clear of the menu.
    await page.goto(base+'home/')
    await page.waitForSelector('body.live')
    await toggle.tap()
    const panel=await menu.boundingBox(),counter=await page.locator('.caption b').boundingBox()
    assert.ok(panel.y+panel.height<=counter.y,'menu covers the section counter')
    await page.locator('#site-menu a[href="#skills"]').tap()
    await page.waitForFunction(()=>document.activeElement?.id==='skills')
    now=await state()
    assert.ok(!now.menu&&!now.locked)

    // A short visual viewport, as with an on-screen keyboard, keeps the panel and results on screen.
    await page.goto(base+'work/')
    await page.locator('#site-bar .bar-search').tap()
    await page.evaluate(()=>{
      Object.defineProperty(visualViewport,'height',{configurable:true,get:()=>360})
      visualViewport.dispatchEvent(new Event('resize'))
    })
    const sizes=await page.evaluate(()=>{
      const root=[...document.body.children].find(el=>el.shadowRoot).shadowRoot
      const dialog=root.querySelector('dialog').getBoundingClientRect()
      const results=root.querySelector('#results').getBoundingClientRect()
      return {bottom:dialog.bottom,results:results.height,last:results.bottom}
    })
    assert.ok(sizes.bottom<=360&&sizes.last<=360&&sizes.results>=96,JSON.stringify(sizes))
    await page.keyboard.press('Escape')

    // The sticky timeline rail stays below the floating header.
    await page.goto(base+'experience/')
    await page.waitForSelector('body.enhanced')
    await page.evaluate(()=>scrollTo(0,1600))
    const [rail,pill]=await Promise.all([page.locator('.career aside').boundingBox(),page.locator('#site-bar .bar-pill').boundingBox()])
    assert.ok(rail.y>=pill.y+pill.height,'timeline rail under the header')

    // Accessibility with the menu open, in both themes.
    for(const scheme of ['light','dark']){
      const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:scheme,bypassCSP:true,reducedMotion:'reduce'})
      const check=await context.newPage()
      for(const route of ['work/','home/','system-design.html']){
        await check.goto(base+route)
        await check.locator('#site-bar .bar-menu').click()
        await check.addScriptTag({content:axe})
        const found=await check.evaluate(async()=>(await window.axe.run('#site-bar')).violations.map(v=>v.id+' '+v.nodes.map(n=>n.target).join()))
        assert.deepEqual(found,[],scheme+' '+route)
      }
      await context.close()
    }

    // Without scripting the page header stays.
    const plain=await open(390,844,{javaScriptEnabled:false})
    await plain.goto(base+'work/')
    assert.ok(await plain.locator('body > header').isVisible())
    assert.equal(await plain.locator('#site-bar').count(),0)
    assert.deepEqual(page.errors,[])
    console.log('Compact header checks passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
