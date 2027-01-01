// Add the compact phone and tablet header to every page that has a header.
const fs=require('node:fs')
const path=require('node:path')
module.exports=function install(output){
  const css=fs.readFileSync(path.join(output,'header.css'),'utf8')
  for(const file of fs.readdirSync(output,{recursive:true}).filter(f=>f.endsWith('.html'))){
    const target=path.join(output,file)
    const html=fs.readFileSync(target,'utf8')
    if(!/<header[\s>]/.test(html)) continue
    fs.writeFileSync(target,html.replace('</head>',()=>'<style>'+css+'</style><script src="/header.js" defer></script></head>'))
  }
}
