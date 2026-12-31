// Install before the header renders so even an immediate return keeps the filters.
const params=new URLSearchParams(location.search)
const filters=new URLSearchParams()
for(const key of ['q','tech','category']) if(params.has(key)) filters.set(key,params.get(key))
if(filters.size){
  const update=link=>{
    const next=new URLSearchParams(link.search)
    for(const [key,value] of filters) next.set(key,value)
    link.setAttribute('href',link.pathname+'?'+next+link.hash)
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="/work/"]')
    if(link) update(link)
  },true)
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelectorAll('a[href^="/work/"]').forEach(update)
  })
}
