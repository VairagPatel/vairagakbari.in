// Connected journeys (#76): both tours by keyboard and touch, each project from search to a live
// example and back, misses, Escape and restored focus, grouped Ask answers, and axe on each surface.
// Needs playwright-core, axe-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8')

// Project, live example in search, its address, and what proves the example loaded.
const projects=[
  ['SnapCart','SnapCart · Lost connection','lab/snapcart/?scenario=offline','#network','offline','work/snapcart/'],
  ['Rydex','Rydex · Geographic cutoff','lab/rydex/?x=10','#why','exactly','work/rydex/'],
  ['SAP Graph Explorer','SAP Graph Explorer · Missing invoice','lab/graph/?case=missing','#toggle','Restore invoice','work/graph/']
]
const groups=['SnapCart','Rydex','SAP Graph Explorer','Experience and résumé','Tours and comparisons']

async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try{
    for(const width of [1440,390,320]){
      const touch=width<600
      const page=await browser.newPage({viewport:{width,height:width===320?568:844},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      page.setDefaultTimeout(10000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      const use=target=>touch?target.tap():target.press('Enter')
      const focused=selector=>page.waitForFunction(s=>document.activeElement?.matches(s),selector)
      const input=page.getByRole('combobox',{name:'Search portfolio destinations'})
      const selected=page.locator('#results [aria-selected=true] span')
      // Whichever search control this page and width shows.
      const control=()=>page.locator('.guide-search:visible, #site-bar .bar-search:visible, .site-search:visible').first()
      const controlFocused=()=>focused('.guide-search, .bar-search, .site-search')
      const noOverflow=async where=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),where+' overflows')
      // Keyboard visitors reach Next by tabbing from the new heading.
      async function next(){
        if(touch) return page.locator('#next').tap()
        for(let i=0;i<12;i++){
          await page.keyboard.press('Tab')
          if(await page.evaluate(()=>document.activeElement.id==='next')) return page.keyboard.press('Enter')
        }
        assert.fail('Next is not reachable by Tab')
      }

      for(const [tour,total] of [['recruiter',5],['engineering',4]]){
        const step=n=>base+'?tour='+tour+'&step='+n
        await page.goto(base)
        await use(page.locator('.tour-links a[href="/?tour='+tour+'"]'))
        for(let i=1;i<=total;i++){
          await page.waitForSelector('#progress [aria-current=step]')
          assert.equal(await page.locator('#progress a').count(),total)
          assert.equal(await page.locator('#progress .done').count(),i)
          assert.match(await page.locator('#progress [aria-current]').innerText(),/\S/)
          assert.match(await page.locator('small').innerText(),new RegExp(i+' / '+total,'i'))
          assert.equal(await page.locator('.guide h1 .accent').count(),1)
          // A new step starts at its heading, and stays there until asked.
          if(i>1){
            await focused('.guide h1')
            await page.waitForTimeout(700)
            assert.equal(page.url(),step(i))
          }
          await noOverflow(width+' '+tour+' '+i)
          const small=await page.$$eval('.guide a, .guide button',nodes=>nodes.map(n=>{
            const r=n.getBoundingClientRect()
            return {text:n.textContent.trim()||n.getAttribute('aria-label'),w:Math.round(r.width),h:Math.round(r.height)}
          }).filter(t=>t.h<44||t.w<44))
          assert.deepEqual(small,[],width+' '+tour+' '+i+' targets')
          await next()
        }
        await page.waitForURL(base)

        // Skip ahead, go back, and leave.
        await page.goto(step(1))
        await use(page.locator('#progress a').nth(total-1))
        await page.waitForURL(step(total))
        assert.equal(await page.locator('#next').textContent(),'Finish ✓')
        assert.equal(await page.locator('#upnext').textContent(),'Last step')
        await use(page.locator('#back'))
        await page.waitForURL(step(total-1))
        await use(page.locator('#exit'))
        await page.waitForURL(base)

        // The evidence and back: same step, focus on the link that was followed.
        await page.goto(step(2))
        const target=await page.locator('#evidence').evaluate(a=>a.href)
        await use(page.locator('#evidence'))
        await page.waitForURL(target)
        await page.goBack()
        await page.waitForURL(step(2))
        await focused('#evidence')

        // Search from the tour bar: Escape returns to it, and Back returns to the search.
        assert.equal(await page.locator('#launch:visible').count(),0)
        await use(control())
        await input.fill('zzz')
        await page.getByText(/No matches/).waitFor()
        await input.press('Escape')
        await controlFocused()
        await use(control())
        await input.fill('résumé')
        await input.press('Enter')
        await page.waitForURL(base+'resume/')
        await page.goBack()
        await input.waitFor()
        assert.equal(await input.inputValue(),'résumé')
        await input.press('Escape')
        await controlFocused()

        // Opened from another page, Exit goes back there.
        await page.goto(base+'work/')
        await use(control())
        await input.fill(tour)
        await input.press('Enter')
        await page.waitForURL(url=>url.searchParams.get('tour')===tour)
        assert.equal(await page.locator('#exit').getAttribute('href'),'/work/')
        await use(page.locator('#next'))
        await page.waitForURL(step(2)+'&from=/work/')
        await use(page.locator('#exit'))
        await page.waitForURL(base+'work/')
      }
      console.log(width,touch?'touch':'keyboard','tours passed')

      for(const [name,example,address,proof,text,study] of projects){
        await page.goto(base+'work/')
        await use(control())
        await input.fill(name)
        assert.equal(await page.locator('#results .group').first().textContent(),name)
        const kinds=await page.locator('#results [role=group]').first().locator('[role=option] small').allTextContents()
        for(const kind of ['Case study','Evidence','Lab','Scenario','Architecture']) assert.ok(kinds.includes(kind),name+' '+kind)
        assert.equal(await selected.textContent(),name)
        const row=page.locator('#results [role=option]',{hasText:example})
        if(touch) await row.tap()
        else {
          for(let i=0;i<12 && await selected.textContent()!==example;i++) await input.press('ArrowDown')
          assert.equal(await selected.textContent(),example)
          await input.press('Enter')
        }
        await page.waitForURL(base+address)
        await page.locator(proof).filter({hasText:text}).waitFor()
        await page.goBack()
        await input.waitFor()
        await focused('body > div')
        assert.equal(await input.inputValue(),name)
        assert.equal(await selected.textContent(),example)
        await page.waitForTimeout(500)
        assert.equal(page.url(),base+'work/')
        await input.press('Escape')
        await controlFocused()
        assert.equal(await page.evaluate(()=>history.state?.paletteReturn),undefined)

        await use(control())
        await input.fill(name+' evidence')
        await input.press('Enter')
        await page.waitForURL(base+study+'#evidence')
        assert.ok(await page.locator('aside#evidence').isVisible())
        await page.goBack()
        await input.waitFor()
        await input.press('Escape')
      }
      console.log(width,'project searches passed')

      // Back keeps the place on the page, behind the reopened search and after closing it.
      for(const path of ['work/','home/']){
        await page.goto(base+path)
        await page.evaluate(()=>scrollTo({top:900,behavior:'instant'}))
        const y=await page.evaluate(()=>scrollY)
        assert.ok(y>800,path+' scrolls')
        await page.keyboard.press('Control+k')
        await input.fill('snapcart')
        await input.press('Enter')
        await page.waitForURL(base+'work/snapcart/')
        await page.goBack()
        await input.waitFor()
        await input.press('Escape')
        await page.waitForFunction(y=>Math.abs(scrollY-y)<4,y)
      }
      console.log(width,'return position passed')

      // A miss selects nothing, offers places to go and is never stored.
      await page.goto(base+'work/')
      await use(control())
      await input.fill('unpublished-words')
      assert.deepEqual(await page.locator('#results .group').allTextContents(),['Browse instead'])
      assert.equal(await page.locator('#results [role=option]').count(),4)
      assert.equal(await input.getAttribute('aria-activedescendant'),null)
      await input.press('Enter')
      await page.waitForTimeout(400)
      assert.equal(page.url(),base+'work/')
      assert.ok(await input.isVisible())
      await input.press('ArrowUp')
      assert.equal(await selected.textContent(),'Contact')
      await input.press('ArrowDown')
      assert.equal(await selected.textContent(),'Projects')
      await input.press('ArrowDown')
      assert.equal(await selected.textContent(),'Ask Vairag')
      await input.press('Enter')
      await page.waitForURL(base+'ask/')
      await page.goBack()
      await input.waitFor()
      assert.equal(await input.inputValue(),'')
      assert.equal(await selected.textContent(),'Ask Vairag')
      await input.press('Escape')
      await controlFocused()
      // The typed words never reach history.
      assert.ok(!(await page.evaluate(()=>JSON.stringify(history.state))||'').includes('unpublished'))
      console.log(width,'misses passed')

      await page.goto(base+'ask/')
      assert.deepEqual(await page.locator('#faq .group h3').allTextContents(),groups)
      assert.equal(await page.locator('#faq .group details').count(),await page.locator('#faq details').count())
      assert.deepEqual(await page.locator('.jumps a').allTextContents(),groups)
      for(const href of await page.locator('.jumps a').evaluateAll(as=>as.map(a=>a.hash))) assert.equal(await page.locator(href).count(),1)
      await noOverflow(width+' ask')
      const question=page.locator('#question'),result=page.locator('#result')
      const ask=async text=>{
        await question.fill(text)
        await question.press('Enter')
        await page.waitForSelector('#cancel',{state:'hidden'})
      }
      for(const [words,message] of [['Who won Wimbledon?',/verify/],['Give me private tracker data',/Private details/]]){
        await ask(words)
        assert.match(await result.textContent(),message)
        assert.deepEqual(await result.locator('a').allTextContents(),[...groups,'Contact Vairag ↗'])
      }
      // From an answer and back: the same answer, focus on the link that was followed.
      await ask('How far does Rydex search?')
      assert.equal(await result.locator('small').textContent(),'Rydex')
      await use(result.getByRole('link',{name:'Try this example'}))
      await page.waitForURL(base+'lab/rydex/?x=10')
      await page.goBack()
      await focused('#result a[href="/lab/rydex/?x=10"]')
      assert.equal(await question.inputValue(),'What happens at the 10 km cutoff?')
      // From the list and back: the answer is open again.
      await page.goto(base+'ask/')
      await page.locator('#example-invoice summary').click()
      await use(page.locator('#example-invoice a').first())
      await page.waitForURL(base+'work/graph/#evidence')
      await page.goBack()
      await focused('#example-invoice a')
      assert.ok(await page.locator('#example-invoice').evaluate(el=>el.open))
      assert.equal(await page.evaluate(()=>history.state?.faqId),undefined)
      console.log(width,'ask passed')
      assert.deepEqual(errors,[])
      await page.close()
    }

    for(const scheme of ['light','dark']){
      const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:scheme,bypassCSP:true,reducedMotion:'reduce'})
      const page=await context.newPage()
      const check=async where=>{
        await page.addScriptTag({content:axe})
        const found=await page.evaluate(async()=>(await window.axe.run(document)).violations
          .filter(v=>v.id!=='region')
          .map(v=>v.id+' '+v.nodes.map(n=>n.target.join(' ')).slice(0,3).join(', ')))
        assert.deepEqual(found,[],scheme+' '+where)
      }
      await page.goto(base+'?tour=recruiter&step=2')
      await check('tour')
      await page.goto(base+'ask/')
      await page.locator('#question').fill('Who won Wimbledon?')
      await page.locator('#question').press('Enter')
      await page.locator('#result nav').waitFor()
      await check('ask')
      for(const words of ['rydex','zzz']){
        await page.goto(base+'work/')
        await page.keyboard.press('Control+k')
        await page.getByRole('combobox',{name:'Search portfolio destinations'}).fill(words)
        await check('search '+words)
      }
      await context.close()
    }
    console.log('axe passed')

    // Without scripting the grouped answers and their evidence links still work.
    const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:640}})
    await plain.goto(base+'ask/')
    assert.deepEqual(await plain.locator('#faq .group h3').allTextContents(),groups)
    await plain.locator('#faq-rydex .group-head a',{hasText:'Review evidence'}).click()
    assert.equal(plain.url(),base+'work/rydex/#evidence')
    console.log('Connected journeys passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
