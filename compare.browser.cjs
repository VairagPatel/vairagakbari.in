const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const compare=base+'work/compare/'
const names={rydex:'Rydex',snapcart:'SnapCart',graph:'SAP Graph Explorer'}
const scenarios={rydex:'x=9',snapcart:'scenario=offline',graph:'case=missing'}

async function checkPage(browser,width){
  const page=await browser.newPage({viewport:{width,height:900},isMobile:width===320,hasTouch:width===320})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.setDefaultTimeout(12000)
  const rows=page.locator('#answers section')
  async function pair(left,right){
    await rows.nth(8).waitFor()
    assert.equal(await rows.count(),9)
    for(const [id,value,other] of [['left',left,right],['right',right,left]]){
      assert.equal(await page.inputValue('#'+id),value)
      assert.ok(await page.locator('#'+id+' option[value="'+other+'"]').evaluate(option=>option.disabled))
    }
    const headings=await rows.evaluateAll(list=>list.map(row=>Array.from(row.querySelectorAll('h3'),h=>h.textContent.trim())))
    for(const titles of headings) assert.deepEqual(titles,[names[left],names[right]])
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+'px overflow')
    const stacked=await rows.evaluateAll(list=>list.every(row=>{
      const [first,second]=Array.from(row.querySelectorAll('h3'),h=>h.getBoundingClientRect())
      return second.top>first.bottom
    }))
    assert.equal(stacked,width<=760)
    const query=new URL(page.url()).searchParams
    assert.equal(query.get('left'),left)
    assert.equal(query.get('right'),right)
  }

  await page.goto(base+'work/')
  await page.locator('a[href="/work/compare/"]').first().click()
  await pair('rydex','snapcart')
  await page.click("#swap")
  await pair("snapcart","rydex")
  await page.click("#swap")
  await pair("rydex","snapcart")
  await page.selectOption('#right','graph')
  await pair('rydex','graph')
  await page.selectOption('#left','snapcart')
  await pair('snapcart','graph')
  await page.click('#swap')
  await pair('graph','snapcart')
  await page.goBack()
  await pair('snapcart','graph')
  await page.reload()
  await pair('snapcart','graph')

  for(const [left,right] of [['graph','rydex'],['rydex','snapcart'],['snapcart','graph']]){
    await page.goto(compare+'?'+new URLSearchParams({left,right}))
    await pair(left,right)
    const shared=page.url()
    const demo=base+'lab/'+left+'/?'+scenarios[left]
    await rows.nth(7).locator('a[href*="/lab/'+left+'/"]').first().click()
    await page.waitForURL(demo)
    await page.goBack()
    assert.equal(page.url(),shared)
    await pair(left,right)
  }
  for(const query of ['left=graph&right=graph','left=unknown&right=graph','left=graph&right=constructor']){
    await page.goto(compare+'?'+query)
    await pair('rydex','snapcart')
  }
  assert.deepEqual(errors,[])
  await page.close()
  console.log(width,'passed')
}

// The footer must stay below the window while the comparison is still loading, or it jumps when the rows arrive.
async function checkLoading(browser){
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  let release
  const held=new Promise(done=>{release=done})
  await page.route('**/work/evidence.json',async route=>{await held;await route.continue()})
  await page.goto(compare,{waitUntil:'domcontentloaded'})
  assert.ok(await page.locator('footer.city-footer').evaluate(footer=>footer.getBoundingClientRect().top>=innerHeight),'footer in view while loading')
  release()
  await page.locator('#answers section').nth(8).waitFor()
  await page.close()
  console.log('loading passed')
}

async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try {
    // 640 CSS pixels represents a 1280px desktop at 200% zoom for reflow.
    for(const width of [1440,640,320]) await checkPage(browser,width)
    await checkLoading(browser)
  } finally {await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
