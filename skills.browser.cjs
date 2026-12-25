const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
async function test(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try {
    await Promise.all([[1440,900],[390,844],[320,568],[768,1024],[375,812,true]].map(async ([width,height,fallback])=>{
      const touch=width<740
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion: fallback?'reduce':'no-preference'})
      page.setDefaultTimeout(10000)
      const errors=[]
      page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
      if(fallback) await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null})
      await page.goto((process.env.PORTFOLIO_URL||'http://127.0.0.1:8080/')+'home/#skills')
      await page.waitForSelector((fallback?'body:not(.live)':'body.live')+' #skills.interactive')
      await page.waitForTimeout(1400)
      if(process.env.CAPTURE) await page.screenshot({path:'/tmp/skills'+width+'.png'})
      const pick=el=>touch?el.tap():el.click()
      const nodes=page.locator('.star-map button')
      assert.equal(await nodes.count(),6)
      for(let i=0;i<6;i++){
        if(touch) await pick(nodes.nth(i))
        else await nodes.nth(i).press('Enter')
        assert.equal(await page.locator('#skills').getAttribute('data-active'),String(i))
        const options=page.locator('.skill-options button')
        assert.equal(await options.count(),3)
        for(let j=0;j<3;j++){
          await pick(options.nth(j))
          assert.equal(await page.locator('.evidence h2').textContent(),await options.nth(j).textContent())
          assert.ok(await page.locator('.evidence a').getAttribute('href'))
          assert.ok(await page.locator('.evidence p').textContent())
        }
      }
      await pick(page.locator('.browse'))
      const rows=page.locator('#directory li')
      assert.equal(await rows.count(),18)
      await page.locator('#directory input').fill('React')
      await page.locator('#directory select').selectOption('AI')
      assert.equal(await rows.count(),0)
      await pick(page.locator('#directory .reset'))
      assert.equal(await rows.count(),18)
      await pick(rows.getByText('Vercel',{exact:true}))
      assert.equal(await page.locator('.evidence h2').textContent(),'Vercel')
      assert.deepEqual(errors,[])
      console.log(width,'passed')
      await page.close()
    }))
  } finally {await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
