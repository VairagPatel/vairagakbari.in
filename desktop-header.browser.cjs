// The wide header: thresholds, no layout shift, keyboard order, fit, and narrow screens left alone.
// Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const routes=['','home/','work/','work/rydex/','work/compare/','experience/','lab/','lab/rydex/','writing/','writing/jobs-to-be-done/','resume/','ask/','life/','system-design.html','404.html']
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    // 1200 is the narrowest wide layout.
    for(const width of [1200,1280,1440,1920]) for(const theme of ['light','dark']){
      const page=await browser.newPage({viewport:{width,height:760},colorScheme:theme})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.addInitScript(()=>{window.shift=0
        new PerformanceObserver(list=>{for(const e of list.getEntries())
          if(e.sources.some(s=>(s.node?.nodeType===1?s.node:s.node?.parentElement)?.closest('.site-header'))) window.shift+=e.value})
          .observe({type:'layout-shift',buffered:true})})
      for(const route of routes){
        const where=`${theme} ${width} /${route}`
        await page.goto(base+route,{waitUntil:'networkidle'})
        const problems=()=>page.evaluate(()=>{
          const boxes=[...document.querySelectorAll('.site-header>*,.site-header .wrap>*')]
            .filter(el=>getComputedStyle(el).display!=='contents'&&el.getClientRects().length)
            .map(el=>el.getBoundingClientRect()).sort((a,b)=>a.left-b.left)
          return boxes.filter((r,i)=>r.left<0||r.right>innerWidth||(i&&r.left<boxes[i-1].right-1)).length+
            (document.documentElement.scrollWidth>innerWidth?1:0)
        })
        assert.equal(await problems(),0,where+' top')
        const shown=await page.locator('.site-links a:visible').allTextContents()
        assert.deepEqual(shown,['Home','Work','Experience','Lab','Writing'],where)
        // Short pages cannot scroll, so give every page room.
        await page.evaluate(()=>{document.body.style.minHeight='3000px'})
        const compact=()=>page.locator('.site-header').evaluate(el=>el.classList.contains('compact'))
        const scroll=async y=>{
          await page.evaluate(y=>new Promise(done=>{scrollTo({top:y,behavior:'instant'});requestAnimationFrame(()=>requestAnimationFrame(done))}),y)
          return compact()
        }
        // Enter above 48, leave at 16 or less. Between them the state holds.
        for(const [y,expected] of [[48,false],[49,true],[17,true],[16,false],[47,false],[600,true],[0,false],[600,true],[0,false]])
          assert.equal(await scroll(y),expected,where+' scroll '+y)
        await scroll(600)
        await page.waitForTimeout(300)
        assert.equal(await problems(),0,where+' pill')
        assert.equal(await page.evaluate(()=>window.shift),0,where+' header layout shift')
      }
      assert.deepEqual(errors,[])
      await page.close()
      console.log(theme,width,'passed')
    }

    const page=await browser.newPage({viewport:{width:1440,height:760}})
    // Opening an anchor directly shows the pill and leaves the target below it.
    await page.goto(base+'system-design.html#walkthrough',{waitUntil:'networkidle'})
    await page.waitForSelector('.site-header.compact')
    assert.ok(await page.locator('#walkthrough').evaluate(el=>el.getBoundingClientRect().top>=84))
    // Tab order follows the visual order and focus is visible.
    await page.goto(base+'work/')
    const order=[]
    for(let i=0;i<9;i++){
      await page.keyboard.press('Tab')
      order.push(await page.evaluate(()=>{const el=document.activeElement
        return getComputedStyle(el).outlineStyle==='none'?'no outline':el.getBoundingClientRect().left}))
    }
    assert.ok(order.every((x,i)=>typeof x==='number'&&(!i||x>order[i-1])),'tab order '+order)
    // The header button opens search and gets focus back.
    const search=page.locator('.site-search')
    assert.equal(await page.locator('#launch').isVisible(),false)
    await search.click()
    await page.getByRole('combobox',{name:'Search portfolio destinations'}).press('Escape')
    assert.ok(await search.evaluate(el=>el===document.activeElement))
    // Reduced motion changes state without animating.
    await page.emulateMedia({reducedMotion:'reduce'})
    assert.equal(await page.locator('.site-brand').evaluate(el=>getComputedStyle(el).transitionDuration),'0s')
    await page.close()

    // The first Tab shows a skip link, and the next one after using it lands past the header.
    for(const width of [1440,390]){
      const skipper=await browser.newPage({viewport:{width,height:760},reducedMotion:'reduce'})
      for(const route of routes){
        const where=`${width} /${route}`
        await skipper.goto(base+route,{waitUntil:'networkidle'})
        await skipper.keyboard.press('Tab')
        const link=await skipper.evaluate(()=>{const el=document.activeElement,box=el.getBoundingClientRect()
          return {skip:el.classList.contains('skip'),shown:box.top>=0&&box.bottom<=innerHeight,
            onTop:document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)===el,id:el.getAttribute('href')?.slice(1)}})
        assert.deepEqual([link.skip,link.shown,link.onTop],[true,true,true],where+' skip link')
        await skipper.keyboard.press('Enter')
        await skipper.keyboard.press('Tab')
        assert.ok(await skipper.evaluate(id=>document.getElementById(id).contains(document.activeElement),link.id),where+' focus after skipping')
      }
      await skipper.close()
    }
    console.log('Skip link passed')

    // The 3D home: sections and tours sit under one button, and the site links follow the scene.
    const home=await browser.newPage({viewport:{width:1440,height:760}})
    await home.goto(base+'home/#work',{waitUntil:'networkidle'})
    await home.waitForSelector('.site-header.compact')
    await home.waitForSelector('.site-links a[href="/work/"][aria-current]')
    assert.equal(await home.locator('.menu nav a:visible').count(),0)
    const sections=home.locator('.menu summary')
    assert.equal((await sections.innerText()).replace(/\s*\+$/,''),'Sections')
    await sections.press('Enter')
    assert.equal(await home.locator('.menu nav a:visible').count(),10)
    await home.keyboard.press('Escape')
    assert.ok(await sections.evaluate(el=>el===document.activeElement))
    await sections.click()
    await home.locator('.menu nav a[href="#experience"]').click()
    await home.waitForSelector('.site-links a[href="/experience/"][aria-current]')
    assert.equal(await home.locator('.menu nav a:visible').count(),0)
    await home.goto(base+'home/',{waitUntil:'networkidle'})
    const tabbed=[]
    for(let i=0;i<10;i++){
      await home.keyboard.press('Tab')
      tabbed.push(await home.evaluate(()=>document.activeElement.closest('header')?document.activeElement.getBoundingClientRect().left:-1))
    }
    const inHeader=tabbed.filter(x=>x>=0)
    assert.ok(inHeader.every((x,i)=>!i||x>inHeader[i-1]),'home tab order '+tabbed)
    await home.close()

    // Below the breakpoint the new parts are hidden and the compact header (#69) takes over. 720 is 200% zoom at 1440.
    for(const width of [1199,720,390,320]){
      const page=await browser.newPage({viewport:{width,height:800}})
      await page.goto(base+'work/',{waitUntil:'networkidle'})
      assert.equal(await page.locator('.wide-only:visible').count(),0,String(width))
      assert.ok(await page.locator('#site-bar .bar-search').isVisible())
      assert.equal(await page.locator('#launch').isVisible(),false)
      assert.equal(await page.locator('header').evaluate(el=>getComputedStyle(el).position),'absolute')
      await page.close()
    }
    const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:1440,height:760}})
    await plain.goto(base+'work/')
    assert.ok(await plain.locator('.site-links').isVisible())
    assert.equal(await plain.locator('.site-search').isVisible(),false)
    console.log('Anchor, keyboard, search, reduced motion, narrow and no-script checks passed')
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
