// Layout-shift entries with their sources. Args: url... ; VW and VH set the window, DELAY holds scripts and data back (ms).
const {chromium}=require('playwright-core')
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  for(const url of process.argv.slice(2)){
    const context=await browser.newContext({viewport:{width:Number(process.env.VW||1440),height:Number(process.env.VH||900)}})
    const page=await context.newPage()
    await page.addInitScript(()=>{window.__shifts=[]
      new PerformanceObserver(list=>{for(const e of list.getEntries()) window.__shifts.push({t:Math.round(e.startTime),value:+e.value.toFixed(4),input:e.hadRecentInput,
        sources:e.sources.map(s=>{const n=s.node,el=n&&(n.nodeType===1?n:n.parentElement);return (el?el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.className&&typeof el.className==='string'?'.'+el.className.trim().replace(/\s+/g,'.'):''):'?')
          +' '+JSON.stringify([s.previousRect.x,s.previousRect.y,s.previousRect.width,s.previousRect.height].map(Math.round))+'>'+JSON.stringify([s.currentRect.x,s.currentRect.y,s.currentRect.width,s.currentRect.height].map(Math.round))})})
      }).observe({type:'layout-shift',buffered:true})})
    if(process.env.DELAY) await page.route(/\.(js|json)(\?.*)?$/,async r=>{await new Promise(s=>setTimeout(s,Number(process.env.DELAY)));r.continue().catch(()=>{})})
    await page.goto(url,{waitUntil:'networkidle'});await page.waitForTimeout(2000)
    console.log(url);console.log(JSON.stringify(await page.evaluate(()=>window.__shifts),null,1))
    await context.close()
  }
  await browser.close()
})()
