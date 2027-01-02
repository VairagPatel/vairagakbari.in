// Touch target size, WebGL failure, scripts off and the printed résumé.
// Needs playwright-core, axe-core, CHROME_PATH and a served build at PORTFOLIO_URL. Prints one JSON object.
const {chromium}=require('playwright-core')
const fs=require('node:fs')
const base=process.env.PORTFOLIO_URL||'http://127.0.0.1:8101/'
const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8')
const routes=['/','/?tour=recruiter&step=1','/home/','/work/','/work/snapcart/','/work/rydex/','/work/graph/',
  '/work/compare/?left=rydex&right=snapcart','/lab/','/lab/rydex/','/lab/snapcart/','/lab/graph/','/system-design.html',
  '/ask/','/experience/','/resume/','/life/','/writing/','/writing/topic/engineering/','/writing/topic/product/',
  '/writing/jobs-to-be-done/','/writing/rydex-nearby-search/','/404.html']
const out={targets:{checked:0,small:[]},webgl:[],noScript:[],print:[]}
const visit=async(browser,options,route,work)=>{
  const context=await browser.newContext({reducedMotion:'reduce',...options})
  const page=await context.newPage()
  page.errors=[]
  page.on('pageerror',e=>page.errors.push(e.message))
  await page.route('**/.netlify/scripts/cdp*',r=>r.abort())
  try{
    if(options.init) await page.addInitScript(options.init)
    await page.goto(new URL(route,base).href,{waitUntil:'networkidle'})
    await page.waitForTimeout(600)
    return await work(page)
  }finally{await context.close()}
}
const phone={viewport:{width:390,height:844},hasTouch:true,isMobile:true}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try{
    // WCAG 2.5.8: 24 by 24, or enough space around a smaller target. axe leaves this rule off by default.
    for(const route of routes) await visit(browser,phone,route,async page=>{
      await page.evaluate(axe) // A script tag would be refused by the site's CSP.
      const found=await page.evaluate(async()=>{
        const r=await window.axe.run(document,{runOnly:{type:'rule',values:['target-size']}})
        return r.violations.flatMap(v=>v.nodes.map(n=>n.target.join(' ')))
      })
      out.targets.checked++
      if(found.length) out.targets.small.push({route,count:found.length,nodes:found.slice(0,4)})
    })
    // A browser that cannot give a WebGL context still shows every scene as a readable page.
    const noGL=()=>{const real=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...rest){return /webgl/.test(type)?null:real.call(this,type,...rest)}}
    for(const size of [phone,{viewport:{width:1440,height:900}}])
      await visit(browser,{...size,init:noGL},'/home/',async page=>{
        const state=await page.evaluate(()=>({live:document.body.classList.contains('live'),
          headings:[...document.querySelectorAll('main section')].filter(s=>{
            const h=s.querySelector('h1,h2');return h&&h.getClientRects().length&&getComputedStyle(h).visibility!=='hidden'}).length,
          overflow:document.documentElement.scrollWidth-innerWidth}))
        out.webgl.push({width:size.viewport.width,...state,errors:page.errors})
      })
    // Without scripts every page still offers a way out and does not scroll sideways.
    for(const route of routes.filter(r=>!r.includes('?tour'))) await visit(browser,{...phone,javaScriptEnabled:false},route,async page=>{
      const state=await page.evaluate(()=>({
        links:[...document.querySelectorAll('a[href^="/"]')].filter(a=>a.getClientRects().length&&getComputedStyle(a).visibility!=='hidden').length,
        overflow:document.documentElement.scrollWidth-innerWidth,
        text:(document.querySelector('main')||document.body).innerText.trim().length}))
      if(!state.links||state.overflow>0||state.text<40) out.noScript.push({route,...state})
      else out.noScript.push({route,ok:true})
    })
    // The printed résumé, in both themes: page count, and no site chrome on paper.
    for(const colorScheme of ['light','dark']) await visit(browser,{viewport:{width:1440,height:900},colorScheme},'/resume/',async page=>{
      const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true})
      await page.emulateMedia({media:'print'})
      const shown=await page.evaluate(()=>['#site-bar','body > header','footer.city-footer','.theme-toggle','.site-links','.site-search']
        .filter(s=>[...document.querySelectorAll(s)].some(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden')))
      const ink=await page.evaluate(()=>({text:getComputedStyle(document.querySelector('main')).color,page:getComputedStyle(document.body).backgroundColor}))
      out.print.push({colorScheme,pages:(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length,chromeShown:shown,...ink})
    })
  }finally{
    await browser.close()
    console.log(JSON.stringify(out,null,1))
  }
})().catch(e=>{console.error(e);process.exitCode=1})
