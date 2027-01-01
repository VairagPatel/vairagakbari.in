// Secondary pages (#77): the route inventory, a real invalid URL, gallery keyboard and focus return,
// missing images, long articles and print.
// Needs playwright-core, CHROME_PATH and a served site-output (with its redirects) at PORTFOLIO_URL.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const at=route=>new URL(route.replace(/^\//,''),base).href

// The matrix must list every built page and redirect, and every anchor it names must exist.
function inventory(){
  const matrix=fs.readFileSync('docs/qa/phase4/routes.md','utf8')
  const section=name=>matrix.split('\n## ').find(part=>part.startsWith(name))
  const rows=name=>section(name).split('\n').filter(line=>line.startsWith('| `'))
    .map(line=>line.split(/(?<!\\)\|/).slice(1,-1).map(cell=>cell.trim()))
  const code=cell=>[...cell.matchAll(/`([^`]+)`/g)].map(m=>m[1])
  const listed=new Map()
  for(const [route,,,anchors] of rows('Published routes')){
    for(const url of code(route).filter(value=>value.startsWith('/'))){
      const page=url.split(/[?#]/)[0]
      if(!listed.has(page)) listed.set(page,new Set())
      for(const anchor of code(anchors).filter(value=>value.startsWith('#'))) listed.get(page).add(anchor.slice(1))
    }
  }
  const built=fs.readdirSync('site-output',{recursive:true}).map(file=>file.split(path.sep).join('/'))
    .filter(file=>file.endsWith('.html')&&file!=='share-preview.html').map(file=>'/'+file.replace(/index\.html$/,''))
  assert.deepEqual(built.filter(page=>!listed.has(page)),[],'built pages missing from the matrix')
  assert.deepEqual([...listed.keys()].filter(page=>!built.includes(page)),[],'listed pages that are not built')
  for(const [page,anchors] of listed){
    const html=fs.readFileSync('site-output'+page+(page.endsWith('/')?'index.html':''),'utf8')
    for(const anchor of anchors){
      const id=anchor.endsWith('*')?'id="'+anchor.slice(0,-1):'id="'+anchor+'"'
      assert.ok(html.includes(id),page+' has no #'+anchor)
    }
  }
  const documented=rows('Redirects').flatMap(([from])=>code(from)).flatMap(url=>{
    const group=url.match(/\{(.+)\}/)
    return group?group[1].split(',').map(part=>url.replace(group[0],part)):[url]
  })
  const rules=fs.readFileSync('site-output/_redirects','utf8').trim().split('\n').map(line=>line.trim().split(/\s+/))
  assert.deepEqual(rules.map(rule=>rule[0]).filter(from=>!documented.includes(from)),[],'redirects missing from the matrix')
  return {pages:[...listed.keys()],rules}
}

const fits=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
const active=page=>page.evaluate(()=>document.activeElement.closest('figure')?.id+' '+document.activeElement.className)

async function run(){
  const {pages,rules}=inventory()
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  const open=async(width,options={})=>{
    const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce',...options})
    page.setDefaultTimeout(8000)
    page.errors=[]
    page.on('pageerror',e=>page.errors.push(e.message))
    return page
  }
  try{
    // Every listed page answers, and every redirect goes where the matrix says.
    const probe=await open(1440)
    for(const route of pages) assert.equal((await probe.request.get(at(route))).status(),200,route)
    for(const [from,to,status] of rules.filter(rule=>rule[0]!=='/*')){
      const response=await probe.request.get(at(from),{maxRedirects:0})
      assert.equal(response.status(),parseInt(status),from)
      assert.equal(new URL(response.headers().location,base).pathname+new URL(response.headers().location,base).hash,to,from)
    }
    await probe.close()
    console.log('Inventory passed:',pages.length,'pages,',rules.length,'redirect rules')

    // A real invalid address, at any depth, gets the error page with ways out.
    for(const width of [1440,390,320]){
      const page=await open(width)
      for(const route of ['no-such-page','writing/no-such-note/','work/rydex/missing/deeper']){
        const response=await page.goto(at(route),{waitUntil:'networkidle'})
        assert.equal(response.status(),404,route)
        assert.equal(await page.locator('h1').innerText().then(text=>text.replace(/\s+/g,' ')),'Page not found.')
        for(const href of ['/home/','/work/']) assert.ok(await page.locator('main a[href="'+href+'"]').isVisible(),route+' '+href)
        assert.ok(await fits(page),route+' overflows at '+width)
      }
      // The way out is on the first screen, and search hands focus back.
      const search=page.getByRole('main').getByRole('button',{name:'Search'})
      const box=await search.boundingBox()
      assert.ok(box.y+box.height<=844&&box.height>=44,'search on the first screen at '+width)
      await search.press('Enter')
      await page.waitForSelector('dialog[open]')
      await page.keyboard.type('rydex')
      await page.waitForSelector('#results [role=option]')
      await page.keyboard.press('Escape')
      await page.waitForSelector('dialog[open]',{state:'detached'}).catch(()=>{})
      assert.ok(await search.evaluate(el=>el===document.activeElement),'focus returns to search at '+width)
      assert.deepEqual(page.errors,[])
      await page.close()
    }
    const plain=await open(390,{javaScriptEnabled:false})
    await plain.goto(at('no-such-page'))
    assert.ok(await plain.locator('main a[href="/home/"]').isVisible())
    assert.ok(await plain.locator('main button').isHidden(),'no dead search button without scripts')
    await plain.close()
    console.log('Invalid address passed')

    // Gallery: arrow keys in the lightbox, and focus back on the photo that opened it.
    for(const width of [1440,390,320]){
      const page=await open(width,{hasTouch:width<600,isMobile:width<600})
      await page.goto(at('life/'),{waitUntil:'networkidle'})
      const title=()=>page.locator('#caption b').innerText()
      await page.locator('.active .photo').press('Enter')
      await page.waitForSelector('dialog[open] img')
      assert.equal(await title(),'Graduation day')
      await page.keyboard.press('ArrowRight')
      assert.equal(await title(),'Leading the Gujarati Club')
      await page.keyboard.press('ArrowLeft')
      assert.equal(await title(),'Graduation day')
      await page.click('#forward')
      assert.equal(await title(),'Leading the Gujarati Club')
      await page.click('#back')
      assert.equal(await title(),'Graduation day')
      assert.match(await page.locator('#large img').getAttribute('alt'),/convocation/)
      assert.ok(await page.evaluate(()=>{
        const box=document.querySelector('dialog').getBoundingClientRect()
        return box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<=innerHeight
      }),'lightbox fits at '+width)
      await page.keyboard.press('Escape')
      await page.waitForSelector('.photo:focus')
      assert.equal(await active(page),'degree photo')
      // The deck did not move underneath the lightbox.
      assert.equal(await page.locator('.active').getAttribute('id'),'degree')
      // Tab reaches the deck buttons, which work from the keyboard.
      await page.locator('#next').press('Enter')
      assert.equal(await page.locator('.active').getAttribute('id'),'garba')
      assert.equal(await page.locator('[inert]').count(),2)
      assert.ok(await fits(page))
      assert.deepEqual(page.errors,[])
      await page.close()
    }
    console.log('Gallery keyboard and focus passed')

    // Missing images: the description stays, and nothing spills sideways.
    for(const width of [1440,320]){
      const page=await open(width)
      await page.route(url=>/\.(jpe?g|webp|png)$/.test(url.searchParams.get('url')||url.pathname),route=>route.abort())
      await page.goto(at('life/'),{waitUntil:'networkidle'})
      assert.equal(await page.locator('.missing').count(),2)
      assert.match(await page.locator('#degree .missing').innerText(),/Photo unavailable[\s\S]*receiving his B\.Tech degree/)
      assert.ok(await page.locator('#degree .missing').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1))
      await page.locator('#next').press('Enter')
      assert.equal(await page.locator('.active').getAttribute('id'),'garba')
      assert.ok(await fits(page))
      await page.goto(at('experience/'),{waitUntil:'networkidle'})
      assert.ok(await page.locator('.byline').getByText('Vairag Akbari').isVisible())
      assert.equal(await page.locator('.byline img').evaluate(img=>img.getBoundingClientRect().width),42)
      assert.ok(await fits(page))
      assert.deepEqual(page.errors,[])
      await page.close()
    }
    console.log('Missing images passed')

    // Long articles: every contents link lands below the header, and code wraps.
    for(const width of [1440,390,320]){
      const page=await open(width)
      for(const slug of ['jobs-to-be-done','rydex-nearby-search']){
        await page.goto(at('writing/'+slug+'/'),{waitUntil:'networkidle'})
        assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://vairagakbari.in/writing/'+slug+'/')
        const measure=await page.locator('article').evaluate(el=>el.getBoundingClientRect().width)
        assert.ok(measure<=720,'measure at '+width+': '+measure)
        for(const link of await page.locator('article nav a').all()){
          const hash=await link.getAttribute('href')
          await link.click()
          await page.waitForTimeout(100)
          const top=await page.locator(hash+' h2').evaluate(el=>el.getBoundingClientRect().top)
          assert.ok(top>=76&&top<844,slug+' '+hash+' at '+width+' sits at '+top)
        }
        assert.ok(await fits(page),slug+' overflows at '+width)
        assert.ok(await page.evaluate(()=>[...document.querySelectorAll('pre')].every(el=>el.scrollWidth<=el.clientWidth)),'code wraps')
      }
      for(const topic of ['Engineering','Product']){
        await page.goto(at('writing/topic/'+topic.toLowerCase()+'/'))
        assert.equal(await page.locator('h1').innerText().then(text=>text.replace(/\s+/g,' ')),topic+' writing.')
        assert.equal(await page.locator('main>nav [aria-current]').innerText(),topic)
        assert.ok(await fits(page))
      }
      assert.deepEqual(page.errors,[])
      await page.close()
    }
    console.log('Long articles passed')

    // Print from the night theme: no site chrome, dark text on white, nothing wider than the paper.
    for(const route of ['resume/','experience/','writing/','writing/jobs-to-be-done/','writing/rydex-nearby-search/','life/']){
      // About the width of A4 inside its margins.
      const page=await open(673,{colorScheme:'dark'})
      await page.goto(at(route),{waitUntil:'networkidle'})
      await page.emulateMedia({media:'print',colorScheme:'dark'})
      const report=await page.evaluate(()=>{
        const shown=el=>el.checkVisibility({visibilityProperty:true})&&el.getClientRects().length
        const chrome=[...document.querySelectorAll('body>header,.sheet-tools,footer.city-footer,.theme-toggle,#site-bar,.controls,.career aside,article nav')].filter(shown)
        const light=value=>{
          const [r,g,b]=value.match(/[\d.]+/g).map(Number).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
          return .2126*r+.7152*g+.0722*b
        }
        const faint=[...document.querySelectorAll('main *')].filter(el=>shown(el)&&!el.closest('svg,dialog,.sr')&&
          [...el.childNodes].some(node=>node.nodeType===3&&node.textContent.trim()))
          .filter(el=>1.05/(light(getComputedStyle(el).color)+.05)<4.5)
          .map(el=>el.tagName+' '+el.textContent.trim().slice(0,30)+' '+getComputedStyle(el).color)
        return {chrome:chrome.map(el=>el.tagName+' '+el.className),faint,
          paper:getComputedStyle(document.body).backgroundColor,
          wide:document.documentElement.scrollWidth-innerWidth}
      })
      assert.deepEqual(report.chrome,[],route+' chrome in print')
      assert.deepEqual(report.faint,[],route+' faint text in print')
      assert.equal(report.paper,'rgb(255, 255, 255)',route)
      assert.ok(report.wide<=0,route+' is wider than the paper by '+report.wide)
      const pdf=await page.pdf({preferCSSPageSize:true})
      const count=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length
      if(route==='resume/') assert.equal(count,1,'the résumé fits one page')
      console.log('print',route,count,'pages')
      await page.close()
    }

    // The résumé keeps a visible download at every width.
    for(const width of [1440,1199,390]){
      const page=await open(width)
      await page.goto(at('resume/'),{waitUntil:'networkidle'})
      const link=page.locator('a[download]:visible')
      assert.equal(await link.count(),1,'one visible download at '+width)
      const [download]=await Promise.all([page.waitForEvent('download'),link.click()])
      assert.equal(download.suggestedFilename(),'Vairag-Akbari-Resume.pdf')
      await page.click('.sheet-tools a[href="/experience/"]')
      await page.waitForURL(at('experience/'))
      await page.close()
    }
    console.log('Secondary page checks passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
