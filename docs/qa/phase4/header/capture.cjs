// Desktop evidence for #68. Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium}=require('playwright-core')
const fs=require('node:fs')
const path=require('node:path')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  const rows=[]
  const shot=async page=>'data:image/png;base64,'+(await page.screenshot({clip:{x:0,y:0,width:page.viewportSize().width,height:190}})).toString('base64')
  for(const theme of ['light','dark']){
    const page=await browser.newPage({viewport:{width:1440,height:760},colorScheme:theme})
    await page.goto(base+'work/',{waitUntil:'networkidle'})
    for(const [label,y] of [['top',0],['scrolled, pill',600],['back at top',0]]){
      await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y)
      await page.waitForTimeout(400)
      rows.push([`${theme} · /work/ · ${label}`,await shot(page)])
    }
    await page.goto(base+'system-design.html#walkthrough',{waitUntil:'networkidle'})
    await page.waitForTimeout(400)
    rows.push([`${theme} · direct entry at #walkthrough`,await shot(page)])
    await page.setViewportSize({width:1024,height:760})
    await page.goto(base+'resume/',{waitUntil:'networkidle'})
    await page.keyboard.press('Tab')
    rows.push([`${theme} · 1024 px · résumé, keyboard focus on the logo`,await shot(page)])
    await page.close()
  }
  const sheet=await browser.newPage({viewport:{width:1000,height:600}})
  await sheet.setContent('<body style="margin:0;padding:12px;background:#8b8d94;font:600 13px Arial">'+
    rows.map(([label,src])=>`<p style="margin:10px 0 4px">${label}</p><img style="display:block;max-width:100%" src="${src}">`).join(''))
  await sheet.screenshot({path:path.join(__dirname,'desktop.jpg'),fullPage:true,type:'jpeg',quality:80})
  await browser.close()
}
run().catch(e=>{console.error(e);process.exit(1)})
