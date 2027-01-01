// Sheets for #76. Needs playwright-core, CHROME_PATH and a served site-output at PORTFOLIO_URL.
const {chromium}=require('playwright-core')
const path=require('node:path')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8092/'

const openSearch=async(page,words)=>{
  await page.locator('.guide-search:visible, #site-bar .bar-search:visible, .site-search:visible').first().click()
  await page.getByRole('combobox',{name:'Search portfolio destinations'}).fill(words)
}
const ask=async(page,words)=>{
  await page.locator('#question').fill(words)
  await page.locator('#question').press('Enter')
  await page.waitForSelector('#cancel',{state:'hidden'})
}
const sheets={
  tours:[
    ['Recruiter, step 2','?tour=recruiter&step=2'],
    ['Engineering, step 4','?tour=engineering&step=4'],
    ['Back from the evidence, focus on its link','?tour=recruiter&step=2',async page=>{
      await page.locator('#evidence').press('Enter')
      await page.waitForURL(/experience/)
      await page.goBack()
      await page.waitForFunction(()=>document.activeElement?.id==='evidence')
    }],
  ],
  search:[
    ['Grouped by destination','work/',page=>openSearch(page,'rydex')],
    ['No match, nothing selected','work/',page=>openSearch(page,'kubernetes')],
    ['Back from a live example','work/',async page=>{
      await openSearch(page,'snapcart')
      await page.locator('#results [role=option]',{hasText:'Lost connection'}).click()
      await page.waitForURL(/lab\/snapcart/)
      await page.goBack()
      await page.getByRole('combobox',{name:'Search portfolio destinations'}).waitFor()
    }],
  ],
  ask:[
    ['Grouped answers','ask/',page=>page.locator('#faq-title').evaluate(el=>el.scrollIntoView())],
    ['A miss still leads somewhere','ask/',async page=>{
      await ask(page,'Who won Wimbledon?')
      await page.locator('#result').evaluate(el=>el.scrollIntoView({block:'center'}))
    }],
    ['An answer with its evidence','ask/',async page=>{
      await ask(page,'How far does Rydex search?')
      await page.locator('#result').evaluate(el=>el.scrollIntoView({block:'center'}))
    }],
  ]
}
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    for(const [name,views] of Object.entries(sheets)){
      const rows=[]
      for(const [width,height,shown] of [[1440,900,560],[390,844,250]]) for(const scheme of ['light','dark']){
        const cells=[]
        for(const [label,route,act] of views){
          const context=await browser.newContext({viewport:{width,height},colorScheme:scheme,isMobile:width<600,hasTouch:width<600,reducedMotion:'reduce'})
          const page=await context.newPage()
          await page.goto(base+route,{waitUntil:'networkidle'})
          await act?.(page)
          await page.waitForTimeout(300)
          cells.push(`<figure style="margin:0;width:${shown}px"><figcaption style="padding:2px 0">${label} · ${width} · ${scheme}</figcaption><img style="width:100%;display:block" src="data:image/png;base64,${(await page.screenshot()).toString('base64')}"></figure>`)
          await context.close()
        }
        rows.push(`<div style="display:flex;gap:12px;margin-bottom:12px">${cells.join('')}</div>`)
      }
      const sheet=await browser.newPage({viewport:{width:3*560+48,height:600}})
      await sheet.setContent('<body style="margin:0;padding:12px;background:#888;font:12px Arial">'+rows.join(''))
      await sheet.screenshot({path:path.join(__dirname,name+'.jpg'),type:'jpeg',quality:80,fullPage:true})
      await sheet.close()
      console.log(name)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
