const filters=new URLSearchParams(location.search)
if(['q','tech','category'].some(key=>filters.has(key))){
  for(const link of document.querySelectorAll('a[href^="/work/"]')) link.search=filters
}
