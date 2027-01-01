// Add the shared theme and motion to every built page. The toggle is in the HTML so headers do not shift.
const fs=require('node:fs')
const path=require('node:path')
const button='<button type="button" class="theme-toggle" aria-label="Dark theme" aria-pressed="true"></button>'
module.exports=function install(output){
  const css=fs.readFileSync(path.join(output,'theme.css'),'utf8')
  for(const file of fs.readdirSync(output,{recursive:true}).filter(f=>f.endsWith('.html'))){
    const target=path.join(output,file)
    let html=fs.readFileSync(target,'utf8')
    // Tokens go first so page styles can override them.
    html=html.replace(/<head>|<meta charset="utf-8">/,m=>m+'<meta name="color-scheme" content="dark light"><link rel="preload" href="/fonts/inter-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin><style>'+css+'</style><script src="/theme.js"></script><script type="module" src="/motion.js"></script>')
    // The system design header lays out an inner wrapper.
    if(/<header>\s*<div class="wrap">/.test(html)) html=html.replace(/<\/nav>\s*<\/div>\s*<\/header>/,m=>m.replace('</nav>','</nav>'+button))
    // The 3D home keeps Ask last, so the tab order matches the wide pill.
    else if(html.includes('<a class="ask-link"')) html=html.replace('<a class="ask-link"',m=>button+m)
    else if(html.includes('</header>')) html=html.replace('</header>',button+'</header>')
    else html=html.replace(/<body[^>]*>/,m=>m+button.replace('theme-toggle"','theme-toggle floating"'))
    fs.writeFileSync(target,html)
  }
}
