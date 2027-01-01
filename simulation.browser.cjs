// Engineering Lab and system design (#75): the 10 km boundary, delivery disconnect and missing-document
// cases in both themes, with reload, reset, keyboard use and touch scrolling. Also one-screen layout,
// motion while a simulation is used, layout shift with late scripts, descriptions without scripts, and axe.
// Needs playwright-core, axe-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8')
const routes=['lab/','lab/rydex/','lab/snapcart/','lab/graph/','system-design.html']
const cases=['lab/?scenario=full','lab/rydex/?x=9','lab/snapcart/?scenario=offline','lab/graph/?case=missing',
  'lab/graph/?case=mismatch&ask=totals','system-design.html?scenario=retry&step=4#walkthrough']

async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  const errors=[]
  const open=async(options={})=>{
    const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',bypassCSP:!!options.axe,...options})
    const page=await context.newPage()
    page.setDefaultTimeout(8000)
    page.on('pageerror',e=>errors.push(page.url()+' '+e.message))
    return page
  }
  const text=(page,selector)=>page.locator(selector).innerText()
  const shown=(page,selector)=>page.locator(selector).evaluate(el=>getComputedStyle(el).display!=='none')
  const style=(page,selector,property,pseudo)=>page.locator(selector).evaluate((el,[p,q])=>getComputedStyle(el,q)[p],[property,pseudo||null])

  try{
    for(const scheme of ['light','dark']) for(const width of [1440,390]){
      const touch=width<800
      const page=await open({colorScheme:scheme,viewport:{width,height:touch?844:900},hasTouch:touch,isMobile:touch})
      const press=selector=>touch?page.locator(selector).tap():page.locator(selector).press('Enter')
      const where=scheme+' '+width

      // Rydex: B outside, on and inside the 10 km boundary. The marker changes shape with the words.
      await page.goto(base+'lab/rydex/')
      await page.waitForSelector('#settings:visible')
      const b='#spots>g:nth-child(2)'
      const boundary=async(count,side,status)=>{
        assert.equal(await text(page,'#count'),count+(count===1?' scooter':' scooters')+' available',where)
        assert.equal(await page.locator('#side').textContent(),side,where)
        const row=page.locator('#matches li',{hasText:'B · East'})
        assert.equal(await row.getAttribute('data-status'),status)
        assert.match(await row.innerText(),new RegExp(status))
        assert.equal(await shown(page,b+' .box'),status==='Outside',where+' square')
        assert.equal(await shown(page,b+' .disc'),status==='Match',where+' disc')
        assert.equal(await shown(page,b+' .tick'),status==='Match',where+' tick')
        assert.equal(await shown(page,'#spots>g:nth-child(3) .slash'),true)
        assert.equal(await style(page,'#reading rect','strokeDasharray')==='none',status==='Match',where+' reading')
      }
      for(const [x,count,side,status] of [[9,1,'outside','Outside'],[10,2,'on the edge','Match'],[11,2,'inside','Match']]){
        await press('[data-x="'+x+'"]')
        await boundary(count,side,status)
        assert.match(await style(page,'[data-x="'+x+'"]','content','::before'),/✓/)
        await page.reload()
        await page.waitForSelector('#settings:visible')
        await boundary(count,side,status)
      }
      await press('#reset')
      await page.waitForURL(base+'lab/rydex/')
      await boundary(1,'outside','Outside')
      await press('[data-km="5"]')
      assert.equal(await page.locator('#range').textContent(),'5 km radius')
      assert.equal(await style(page,'.summary','borderTopStyle'),'dashed',where+' empty range')

      // SnapCart: disconnect, move, reconnect and replay. Solid dot when connected, dashed ring when not.
      await page.goto(base+'lab/snapcart/?scenario=route')
      await page.waitForSelector('#demo:visible')
      const connection=async online=>{
        assert.equal(await text(page,'#network'),online?'Tracking connected':'Tracking offline',where)
        const ring=online?'solid':'dashed'
        assert.equal(await style(page,'#network','borderTopStyle','::before'),ring,where)
        assert.equal(await style(page,'#panels>div:first-child h2','borderTopStyle','::before'),ring,where)
        assert.equal(await style(page,'.board','borderTopStyle'),ring,where)
        assert.equal(await text(page,'#connection'),online?'Disconnect':'Reconnect')
      }
      await connection(true)
      await press('#connection')
      await connection(false)
      await press('#next')
      assert.match(await text(page,'#customer'),/Paid · Stale · Bridge/)
      assert.match(await text(page,'#partner'),/Park/)
      await press('#connection')
      await connection(true)
      assert.match(await text(page,'#customer'),/Last update · Park/)
      await press('#replay')
      assert.equal(await text(page,'#paid'),'Pending')
      await page.goto(base+'lab/snapcart/?scenario=offline')
      await page.reload()
      await page.waitForSelector('#demo:visible')
      await connection(false)
      assert.match(await text(page,'#customer'),/Stale · Bridge/)

      // Graph: remove the invoice, reload, reset, then disagreeing amounts.
      await page.goto(base+'lab/graph/')
      await page.waitForSelector('#app:visible')
      const chips=()=>page.locator('#graph em').allTextContents()
      assert.deepEqual(await chips(),Array(5).fill('✓ In trace'))
      await press('#toggle')
      const missing=async()=>{
        assert.equal(await page.locator('#verdict').getAttribute('data-kind'),'unknown')
        assert.equal(await text(page,'#verdict'),'Insufficient evidence')
        assert.equal((await chips())[2],'✕ No record')
        assert.equal(await style(page,'#graph [data-id="INV-318"]','borderTopStyle'),'dashed')
        assert.match(await style(page,'#verdict','content','::before'),/\?/)
        assert.equal(await page.locator('#citations [data-id="INV-318"]').count(),0)
      }
      await missing()
      await page.reload()
      await page.waitForSelector('#app:visible')
      await missing()
      assert.equal(page.url(),base+'lab/graph/?case=missing')
      await press('#reset')
      await page.waitForURL(base+'lab/graph/')
      assert.equal(await page.locator('#verdict').getAttribute('data-kind'),'verified')
      await page.selectOption('#case','mismatch')
      assert.deepEqual((await chips()).slice(2,4),['≠ Differs','≠ Differs'])
      assert.equal(await style(page,'#graph [data-id="INV-318"]','borderTopStyle'),'double')
      assert.match(await style(page,'#verdict','content','::before'),/≠/)
      assert.match(await page.locator('#rows tr').nth(2).textContent(),/differs/)

      // The walkthrough keeps its step through a reload and marks a failed sync.
      await page.goto(base+'system-design.html?scenario=retry&step=4#walkthrough')
      const sync=page.locator('#player dd').nth(2)
      assert.match(await sync.evaluate(el=>getComputedStyle(el,'::before').content),/✕/)
      await press('#next')
      await page.reload()
      assert.equal(await sync.textContent(),'Synced')
      assert.match(await sync.evaluate(el=>getComputedStyle(el,'::before').content),/✓/)
      await press('#reset')
      assert.match(await text(page,'#position'),/1 \//i)
      await page.context().close()
      console.log(where,'cases passed')
    }

    // Every control in a simulation is reachable by Tab and shows focus.
    const keys=await open()
    for(const [route,controls] of [['lab/','#dispatch :is(button,select,input)'],['lab/rydex/','.bench button'],
      ['lab/snapcart/','#demo :is(button,select,summary)'],['lab/graph/','#app :is(button,select,summary)'],['system-design.html','#player button']]){
      await keys.goto(base+route,{waitUntil:'networkidle'})
      const want=await keys.locator(controls).evaluateAll(all=>all.filter(el=>!el.disabled&&el.checkVisibility()).length)
      const seen=new Set()
      for(let i=0;i<70;i++){
        await keys.keyboard.press('Tab')
        const hit=await keys.evaluate(selector=>{
          const index=[...document.querySelectorAll(selector)].indexOf(document.activeElement)
          return index<0?null:{index,outline:getComputedStyle(document.activeElement).outlineStyle}
        },controls)
        if(!hit) continue
        assert.notEqual(hit.outline,'none',route+' focus')
        seen.add(hit.index)
      }
      assert.equal(seen.size,want,route+' reachable by Tab')
    }
    await keys.context().close()
    console.log('Keyboard passed')

    // Controls, diagram, explanation and reset fit on one desktop screen below the header.
    for(const [width,height] of [[1440,900],[1280,800],[1280,720]]){
      const page=await open({viewport:{width,height}})
      for(const [route,parts] of [['lab/',['#reset','.plot','.result']],['lab/rydex/?x=10',['#reset','#city','.summary']],
        ['lab/snapcart/?scenario=offline',['#replay','.scene','#update','#panels']],['lab/graph/?case=missing',['#reset','#graph','#why','#inspector']],
        ['system-design.html?scenario=retry&step=4',['#scenarios','#components','#explain','#player #reset']]]){
        await page.goto(base+route,{waitUntil:'networkidle'})
        const span=await page.evaluate(parts=>{
          const boxes=parts.map(s=>document.querySelector(s).getBoundingClientRect())
          return Math.max(...boxes.map(r=>r.bottom))-Math.min(...boxes.map(r=>r.top))
        },parts)
        assert(span<=height-88,width+'x'+height+' '+route+' needs '+Math.round(span)+' px')
      }
      await page.context().close()
    }
    console.log('One-screen layout passed')

    // Touch: a swipe that starts on the Rydex map scrolls the page; dragging the pin does not.
    const phone=await open({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
    await phone.goto(base+'lab/rydex/')
    await phone.waitForSelector('#settings:visible')
    const client=await phone.context().newCDPSession(phone)
    let box=await phone.locator('#city').boundingBox()
    await client.send('Input.synthesizeScrollGesture',{x:Math.round(box.x+60),y:Math.round(box.y+box.height-40),yDistance:-260,gestureSourceType:'touch',speed:600})
    await phone.waitForFunction(()=>scrollY>100)
    assert.equal(phone.url(),base+'lab/rydex/','a swipe moved the pickup')
    assert.equal(await text(phone,'#count'),'1 scooter available')
    await phone.evaluate(()=>scrollTo(0,0))
    await phone.waitForFunction(()=>scrollY===0)
    const pin=await phone.locator('#pin circle').boundingBox()
    const from={x:pin.x+pin.width/2,y:pin.y+pin.height/2}
    const finger=(type,point)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
    await finger('touchStart',from)
    for(let i=1;i<=8;i++) await finger('touchMove',{x:from.x+i*3,y:from.y-i*8})
    await finger('touchEnd')
    await phone.waitForURL(/[?&]y=-/)
    assert.equal(await phone.evaluate(()=>scrollY),0,'dragging the pin scrolled the page')
    for(const width of [320,390]) for(const scheme of ['light','dark']){
      await phone.setViewportSize({width,height:700})
      await phone.emulateMedia({colorScheme:scheme})
      for(const route of cases){
        await phone.goto(base+route,{waitUntil:'networkidle'})
        assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' '+route+' overflows')
        await phone.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}))
        await phone.waitForFunction(()=>scrollY+innerHeight>=document.documentElement.scrollHeight-2)
      }
    }
    await phone.context().close()
    console.log('Touch scrolling passed')

    // Ambient motion is suspended only while a used simulation is on screen. The Lab's own is still
    // mostly visible at the foot of a 900 px window; the others are down to a strip or gone.
    const motion=await open({reducedMotion:'no-preference'})
    const quiet=()=>motion.evaluate(()=>document.documentElement.hasAttribute('data-sim'))
    const until=on=>motion.waitForFunction(on=>document.documentElement.hasAttribute('data-sim')===on,on)
    for(const [route,control,atFoot] of [['lab/','#reset',true],['lab/rydex/','[data-km="15"]',false],['lab/snapcart/','#next',false],
      ['lab/graph/','#toggle',false],['system-design.html','#player #next',false]]){
      await motion.goto(base+route,{waitUntil:'networkidle'})
      assert.equal(await quiet(),false,route+' before use')
      await motion.locator(control).click()
      await until(true)
      assert.equal(await motion.evaluate(()=>document.documentElement.dataset.still),'')
      await motion.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}))
      await motion.waitForFunction(()=>scrollY+innerHeight>=document.documentElement.scrollHeight-2)
      await motion.waitForTimeout(300)
      await until(atFoot).catch(()=>{ throw Error(route+' at the foot of the page: expected data-sim '+atFoot) })
      assert.equal(await motion.locator('footer.city-footer.compact').count(),1,route+' compact footer')
    }
    await motion.goto(base+'lab/rydex/?x=10')
    await until(true)
    // The footer city from #71 animates groups marked data-part. A simulation in use holds them still.
    await motion.evaluate(()=>{
      const probe=document.createElement('div')
      probe.dataset.part='probe'
      document.querySelector('.city-art').append(probe)
      probe.animate([{transform:'translateX(20px)'},{transform:'translateX(20px)'}],{duration:60000})
    })
    const probe=()=>motion.locator('[data-part=probe]').evaluate(el=>getComputedStyle(el).transform)
    assert.equal(await probe(),'none')
    await motion.evaluate(()=>document.documentElement.removeAttribute('data-sim'))
    assert.notEqual(await probe(),'none')
    // Its Replay button releases the footer even with the simulation still in view.
    await motion.locator('[data-km="15"]').click()
    await until(true)
    await motion.evaluate(()=>{
      const replay=document.createElement('button')
      replay.className='city-replay'
      document.querySelector('footer.city-footer').append(replay)
      replay.click()
    })
    await until(false)
    await motion.context().close()
    console.log('Motion suspension passed')

    // Nothing jumps when a script arrives after the page has painted.
    for(const [width,height] of [[320,568],[412,823],[850,900],[1440,900]]){
      for(const route of routes){
        const page=await open({viewport:{width,height},isMobile:width<800})
        await page.route('**/*.{js,mjs}',async request=>{ await new Promise(done=>setTimeout(done,600)); await request.continue() })
        await page.addInitScript(()=>{
          window.shift=0
          new PerformanceObserver(list=>{ for(const entry of list.getEntries()) window.shift+=entry.value }).observe({type:'layout-shift',buffered:true})
        })
        await page.goto(base+route,{waitUntil:'networkidle'})
        await page.waitForTimeout(300)
        const shift=await page.evaluate(()=>window.shift)
        assert(shift<0.05,width+' '+route+' shifts '+shift.toFixed(3))
        await page.context().close()
      }
    }
    console.log('Late scripts passed')

    // Source links stay, and every diagram has words without scripts.
    const plain=await open({javaScriptEnabled:false,viewport:{width:320,height:700}})
    for(const [route,sources,description] of [['lab/',1,'.map .diagram-note'],['lab/rydex/',1,'.city .diagram-note'],
      ['lab/snapcart/',4,'#fallback'],['lab/graph/',2,'#example'],['system-design.html',1,'details.sequence-notes']]){
      await plain.goto(base+route)
      assert.equal(await plain.locator('main a[href^="https://github.com/VairagPatel/"]').count(),sources,route+' source links')
      assert.equal(await plain.locator(description).count(),route==='system-design.html'?4:1,route)
      for(const element of await plain.locator(description).all()) assert(await element.isVisible(),route+' description')
    }
    await plain.context().close()
    console.log('Static descriptions passed')

    // Accessibility of each case in both themes. Gradients are dropped so contrast can be measured.
    const found=[]
    for(const scheme of ['light','dark']) for(const width of [390,1440]){
      const page=await open({axe:true,colorScheme:scheme,viewport:{width,height:900}})
      for(const route of routes.concat(cases)){
        await page.goto(base+route,{waitUntil:'networkidle'})
        for(const summary of await page.locator('main summary').all()) await summary.click()
        await page.addStyleTag({content:'*,*::before,*::after{background-image:none!important}'})
        await page.addScriptTag({content:axe})
        found.push(...await page.evaluate(async where=>(await window.axe.run(document)).violations
          // The compact header's logo sits outside a landmark on every page (#69), not only these.
          .filter(v=>!(v.id==='region'&&v.nodes.every(n=>n.target.join()==='.bar-logo')))
          .map(v=>where+' '+v.id+' '+v.nodes.slice(0,3).map(n=>n.target.join(' ')).join(', ')),scheme+' '+width+' '+route))
      }
      await page.context().close()
    }
    assert.deepEqual(found,[])
    console.log('axe passed')
    assert.deepEqual(errors,[])
    console.log('Simulation checks passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
