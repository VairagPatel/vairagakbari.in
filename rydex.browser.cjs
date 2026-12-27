const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
const url=base+'lab/rydex/'
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try {
    for(const width of [1440,390,320,768]){
      const touch=width<800
      const page=await browser.newPage({viewport:{width,height:width===320?568:900},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(8500)
      await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.shared=text}}))
      await page.goto(base+'lab/')
      await page.locator('a[href="/lab/rydex/"]').click()
      await page.waitForSelector('#settings:visible')
      const activate=async query=>{
        const el=page.locator(query)
        if(touch) await el.tap()
        else await el.press('Enter')
      }
      async function check(count,km){
        const state=await page.evaluate(()=>({
          count:document.querySelector('#count').innerText,
          list:[...document.querySelectorAll('li[data-status=Match]')].map(el=>el.textContent[0]).sort(),
          map:[...document.querySelectorAll('#spots .eligible text')].map(el=>el.textContent).sort(),
          radius:document.querySelector('#ring').r.baseVal.value,
          width:document.documentElement.scrollWidth
        }))
        assert.equal(state.width,width)
        assert.equal(parseInt(state.count),count)
        assert.deepEqual(state.list,state.map)
        assert.equal(state.list.length,count)
        assert.equal(state.radius,km*12)
      }
      await check(1,10)
      if(process.env.CAPTURE)await page.screenshot({path:process.env.CAPTURE+'/RydexLab-'+width+'.png',fullPage:true})
      for(const [km,count] of [[5,0],[15,2],[10,1]]){
        await activate('[data-km="'+km+'"]')
        await check(count,km)
      }
      for(const [x,count] of [[9,1],[10,2],[11,2]]){
        await activate('[data-x="'+x+'"]')
        await check(count,10)
        await page.waitForURL(url+'?x='+x)
        assert.equal(await page.locator("#distance").textContent(),"B · "+((110-x)/10)+" km")
      }
      await page.goBack()
      await page.waitForSelector('[data-x="10"][aria-pressed=true]')
      await activate('#share')
      assert.equal(await page.evaluate(()=>window.shared),url+'?x=10')
      await page.reload()
      await page.waitForSelector('[data-x="10"][aria-pressed=true]')
      await check(2,10)
      await activate('#reset')
      await page.waitForURL(url)
      await check(1,10)
      const city=page.locator('#city')
      await city.scrollIntoViewIfNeeded()
      if(touch) await city.tap({position:{x:60,y:100}})
      else {
        const pin=await page.locator('#pin circle').boundingBox()
        await page.mouse.move(pin.x+pin.width/2,pin.y+pin.height/2)
        await page.mouse.down()
        await page.mouse.move(pin.x+80,pin.y+50,{steps:8})
        await page.mouse.up()
      }
      await page.waitForURL(/\?/)
      const moved=page.url()
      const before=await page.locator('#matches').innerText()
      await page.reload()
      await page.waitForSelector('#settings:visible')
      assert.equal(await page.locator('#matches').innerText(),before)
      assert.equal(page.url(),moved)
      assert.deepEqual(errors,[])
      console.log(width,'passed')
      await page.close()
    }
    const plain=await browser.newPage({javaScriptEnabled:false})
    await plain.goto(base+'work/rydex/')
    await plain.locator('a[href="/lab/rydex/"]').click()
    assert.match(await plain.locator('#count').innerText(),/1 scooter/)
    assert(await plain.locator('#settings').isHidden())
    console.log('Static fallback passed')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
