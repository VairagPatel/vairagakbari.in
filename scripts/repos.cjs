const fs=require('node:fs')
const snapshot=__dirname+'/../config/public-repos.json'

async function collect(request=fetch){
  const repos=[]
  for(let page=1;page<=100;page++){
    const response=await request('https://api.github.com/users/VairagPatel/repos?type=owner&per_page=100&page='+page,
      {signal:AbortSignal.timeout(6000),headers:{Accept:'application/vnd.github+json'}})
    if(!response.ok) throw Error('GitHub HTTP '+response.status)
    const batch=await response.json()
    if(!Array.isArray(batch)) throw Error('Invalid GitHub response')
    for(const r of batch){
      if(r.private!==false || r.fork!==false || r.owner?.login!=='VairagPatel' ||
        !/^[\w.-]+$/.test(r.name) || r.html_url!=='https://github.com/VairagPatel/'+r.name) continue
      repos.push({name:r.name,language:r.language,archived:r.archived,pushed:r.size?r.pushed_at:null})
    }
    if(!response.headers.get('link')?.includes('rel="next"')){
      if(!repos.length) throw Error('Empty repository list')
      return repos
    }
  }
  throw Error('Pagination limit')
}
async function load(request){
  try {
    if(process.env.GALLERY_OFFLINE==='1') throw Error('Offline mode')
    return await collect(request)
  } catch(error) {
    console.warn('Using reviewed GitHub snapshot.',error.message)
    return JSON.parse(fs.readFileSync(snapshot,'utf8'))
  }
}
module.exports={collect,load}
if(require.main===module) collect().then(data=>fs.writeFileSync(snapshot,JSON.stringify(data,null,2)+'\n'))
