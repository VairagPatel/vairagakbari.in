const button=document.querySelector('#copy-email')
const email=document.querySelector('#contact .mail').textContent.trim()
const status=document.querySelector('#copy-status')
const fallback=document.querySelector('#manual-email')
let reset
button.hidden=false
button.onclick=async()=>{
  clearTimeout(reset)
  fallback.hidden=true
  try{
    await navigator.clipboard.writeText(email)
    status.textContent='Email copied'
    reset=setTimeout(()=>{status.textContent=''},3000)
  } catch {
    status.textContent='Select and copy the address below.'
    fallback.value=email
    fallback.hidden=false
    fallback.focus({preventScroll:true})
    fallback.select()
  }
}

const clock=document.querySelector('#local-time')
const format=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:true})
let timer
function update(){
  clearTimeout(timer)
  if(document.hidden) return
  const now=new Date()
  clock.dateTime=now.toISOString()
  clock.textContent=' · '+format.format(now)+' IST'
  timer=setTimeout(update,60000-now.getSeconds()*1000-now.getMilliseconds())
}
document.addEventListener('visibilitychange',update)
update()
