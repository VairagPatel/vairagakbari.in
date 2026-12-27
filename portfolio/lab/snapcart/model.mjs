// A local, ordered simulation. Only tracking packets depend on the viewer's connection.
export const stops=['Market','Bridge','Park','Home']
const stages=['Checkout','Paid','Offer sent','Assigned','On the way','On the way','At the door','Delivered']
const steps=['Verify payment','Find a courier','Accept offer','Ride to bridge','Ride to park','Arrive at home','Confirm handoff']
export function panels(s){
  const assigned=s.stage>=3
  const payment=s.stage?'Paid':'Pending'
  const location=s.seen<0?'No location':stops[s.seen]
  const tracking=assigned ? (s.online?'Last update':'Stale')+' · '+location : 'Awaiting pickup'
  return {
    customer:payment+(s.handoffs?' · Delivered':'')+' · '+tracking,
    admin:(s.waiting?'No courier available':stages[s.stage])+' · '+s.handoffs+' handoff'+(s.handoffs===1?'':'s'),
    partner:assigned?(s.handoffs?'Complete':'Mira')+' · '+stops[s.position]:s.stage===2?'Offer received':'Unassigned'
  }
}
export function nextLabel(s){
  if(s.waiting) return 'Retry dispatch'
  return steps[s.stage] || 'Delivered'
}
function packet(s,sequence){
  if(!s.online) return 'Tracking offline. Customer location unchanged.'
  if(sequence===s.seen) return 'The map is already current.'
  if(sequence<s.seen) return 'Old update ignored. The map stays at '+stops[s.seen]+'.'
  s.seen=sequence
  return 'Map updated to '+stops[sequence]+'.'
}
function record(s,message){
  s.log.push({message,...panels(s)})
}
export function advance(s,action){
  if(action==='next' || action==='duplicate'){
    const id=action==='next'?s.applied.size:s.applied.size-1
    return applyOrderEvent(s,id)
  }
  return update(s,action)
}
export function applyOrderEvent(s,id){
  if(s.applied.has(id)){
    record(s,'Duplicate event #'+id+' ignored. Order SC-1042 already includes this update.')
    return
  }
  if(id!==s.applied.size || s.stage===7) return
  s.applied.add(id)
  update(s,'next')
}
function update(s,action){
  let message
  if(action==='connection'){
    s.online=!s.online
    message=s.online?'Reconnected. '+(s.position>=0?packet(s,s.position):'Waiting for a courier.'):'Customer tracking disconnected. Order records stay available.'
  }else if(action==='late' && s.position>0 && s.online){
    message='Delayed update from '+stops[s.position-1]+'. '+packet(s,s.position-1)
  }else if(action==='next' && s.stage<7){
    if(s.stage===1 && s.shortage && !s.waiting){
      s.waiting=true
      message='All couriers are busy. Retry when a courier is free.'
    }else{
      s.waiting=false
      s.stage++
      if(s.stage===1) message='The server confirms payment.'
      if(s.stage===2) message='Mira is available. Dispatch sends an offer.'
      if(s.stage>=3 && s.stage<=6){
        s.position=s.stage-3
        message=(s.stage===3?'Mira accepts at the market. ':'Mira reaches '+stops[s.position]+'. ')+packet(s,s.position)
      }
      if(s.stage===7){
        s.handoffs=1
        message='Handoff confirmed separately. The order is complete.'
      }
    }
  }else return
  record(s,message)
}
export function create(scenario='checkout'){
  const s={stage:0,online:true,seen:-1,position:-1,waiting:false,shortage:scenario==='busy',handoffs:0,applied:new Set([0]),log:[]}
  record(s,'One fictional grocery order created.')
  const run=n=>{for(let i=0;i<n;i++) advance(s,'next')}
  if(scenario==='busy') run(2)
  if(scenario==='route'||scenario==='offline') run(4)
  if(scenario==='offline'){advance(s,'connection');run(1)}
  return s
}
