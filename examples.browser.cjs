const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const demos=[
  ['cutoff','rydex/?x=10','geographic cutoffs','How far does Rydex search?','#why','exactly'],
  ['disconnect','snapcart/?scenario=offline','lost connections','What if the connection is lost?','#network','offline'],
  ['invoice','graph/?case=missing','missing invoice','What happens when an invoice is missing?','#toggle','Restore invoice']
]
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({reducedMotion:'reduce'})
    page.setDefaultTimeout(12000)
    const requests=[]
    page.on('request',r=>requests.push(decodeURIComponent(r.url().replaceAll('+',' '))+' '+(r.postData()||'')+' '+JSON.stringify(r.headers())))
    const question=page.locator('#question')
    const input=page.getByRole('combobox',{name:/Search portfolio destinations|Portfolio command/})
    async function ask(text){
      await question.fill(text)
      await question.press('Enter')
      await page.waitForSelector('#cancel',{state:'hidden'})
    }
    for(const [command,path,query,variant,selector,expected] of demos){
      const url=base+'lab/'+path
      async function check(){
        await page.waitForURL(url)
        await page.locator(selector).filter({hasText:expected}).waitFor()
        await page.goBack()
      }
      await page.goto(base+'ask/')
      for(const text of [query,variant]){
        await ask(text)
        const link=page.locator('#result a').last()
        assert.equal(await link.getAttribute('href'),'/lab/'+path)
        assert.equal(await link.textContent(),'Try this example')
        assert.match(await page.locator('#result a').first().getAttribute('href'),/#evidence$/)
      }
      await page.locator('#result a').last().click()
      await check()
      // Back returns to the link that was followed (#76).
      await page.waitForSelector('#result a[href="/lab/'+path+'"]:focus')
      await page.goto(base+'home/')
      await page.locator('#launch').fill(query)
      await input.press('Enter')
      await check()
      await page.locator('dialog input:focus').waitFor()
      // The words that found the example come back with it (#76).
      assert.equal(await input.inputValue(),query)
      await input.press('Escape')
      await page.keyboard.press('Control+k')
      await page.locator('#terminal').click()
      await input.fill(command)
      await input.press('Enter')
      await check()
      await page.locator('dialog input:focus').waitFor()
      assert.equal(await input.inputValue(),command)
      console.log(command,'passed')
    }
    await page.goto(base+'ask/')
    const marker='unpublished-query-55239'
    for(const prompt of ['Rydex or SnapCart?', 'Who won Wimbledon?', 'SnapCart uptime SLA?',marker]){
      await ask(prompt)
      assert.match(await page.textContent('#result'),/verify/)
    }
    await page.keyboard.press('Control+k')
    await question.blur()
    await page.keyboard.press('Control+k')
    await input.fill(marker)
    await input.press('Enter')
    await input.press('Escape')
    const probes=[marker,...demos.flatMap(d=>d.slice(2,4))]
    assert.ok(requests.every(r=>probes.every(q=>!r.includes(q))))
    console.log('Unknown prompts and privacy passed across',requests.length,'requests')
    // Check the actual selected project or pair, including script-driven routes.
    await page.setViewportSize({width:390,height:850})
    const links=await page.locator('[id^=example-] a:last-child').evaluateAll(as=>as.map(a=>a.href))
    assert.equal(links.length,11)
    for(const href of links.slice(3)){
      const q=new URL(href).searchParams
      assert.equal((await page.goto(href)).status(),200)
      if(q.has('architecture'))assert.equal(await page.inputValue('.flow select'),q.get('architecture'))
      if(q.has('tour'))await page.locator('body.tour').waitFor()
      if(q.has('left')){
        await page.locator('#answers section').nth(6).waitFor()
        for(const k of ['left','right'])assert.equal(await page.inputValue('#'+k),q.get(k))
      }
      console.log(href)
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
