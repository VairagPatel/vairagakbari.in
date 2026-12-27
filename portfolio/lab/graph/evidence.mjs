// Fictional one-to-one document chain. Amounts use whole rupees throughout.
export const chain=['SO-104','DL-206','INV-318','JE-421','PM-502']
export const names=['Order','Delivery','Invoice','Journal','Payment']
export const cases=['complete','missing','mismatch']
export const questions=['paid','billed','totals']
export const money=n=>Number.isSafeInteger(n)?'₹'+n.toLocaleString('en-IN'):'Unknown'
export function records(scenario){
  const rows=chain.map((id,i)=>({
    id,type:names[i],parent:chain[i-1]??null,
    amount:i===1?null:scenario==='mismatch' && (i===2||i===3)?13500:12000,
    status:['Placed','Delivered','Issued','Posted','Cleared'][i]
  }))
  return rows.filter(row=>scenario!=='missing'||row.type!=='Invoice')
}

// Walk backwards from the requested evidence. Never jump over an absent document.
export function trace(rows,end){
  const byId=new Map(rows.map(row=>[row.id,row]))
  const visited=new Set(),path=[]
  let id=end
  while(id!==null){
    if(visited.has(id))return {path,error:'Circular reference at '+id+'.'}
    visited.add(id)
    const row=byId.get(id)
    if(!row)return {path,error:id==='INV-318'?'Invoice INV-318 is missing.':'Missing reference '+id+'.'}
    path.unshift(row)
    id=row.parent
  }
  const expected=chain.indexOf(end)+1
  if(!expected || path.length!==expected || path.some((row,i)=>row.id!==chain[i]||row.type!==names[i]))
    return {path,error:'The references do not form a complete path to order SO-104.'}
  return {path,error:null}
}

export function answer(rows,question){
  const billed=question==='billed'
  const {path,error}=trace(rows,billed?chain[2]:chain[4])
  const ids=path.map(row=>row.id)
  const unknown=text=>({kind:'unknown',title:'Insufficient evidence',text,ids})
  if(error){
    if(!rows.some(row=>row.id===chain[2]) && rows.some(row=>row.id===chain[1])){
      if(!ids.includes(chain[1]))ids.unshift(chain[1])
      return unknown(error+' Delivery DL-206 has no matching bill in these records. That alone cannot prove it was never billed.')
    }
    return unknown(error)
  }
  const [order,delivery,invoice,journal,payment]=path
  if(billed){
    if(invoice.status!=='Issued')return unknown('The linked invoice is not confirmed as issued.')
    return {kind:'verified',title:'Yes, an invoice exists',text:invoice.id+' refers to delivery '+delivery.id+', which belongs to '+order.id+'.',ids}
  }
  const missing=[order,invoice,journal,payment].find(row=>!Number.isSafeInteger(row.amount)||row.amount<0)
  if(missing)return unknown('Check the missing or invalid amount on '+missing.id+'.')
  if([invoice,journal,payment].some(row=>row.amount!==order.amount)){
    return {kind:'conflict',title:'Amounts disagree',ids,
      text:'The order is '+money(order.amount)+', the invoice is '+money(invoice.amount)+', the journal shows '+money(journal.amount)+' and the payment is '+money(payment.amount)+'. Review the difference before confirming settlement.'}
  }
  if(question==='paid' && (payment.status!=='Cleared'||journal.status!=='Posted'||invoice.status!=='Issued'))
    return unknown('The invoice, journal and payment must show confirmed states.')
  return {kind:'verified',title:question==='paid'?'Yes, payment cleared':'All four amounts agree',ids,
    text:question==='paid'?'The cleared payment of '+money(payment.amount)+' links back to SO-104 through the posted journal, invoice and delivery.':'Each financial record shows '+money(order.amount)+'. The delivery record carries no monetary amount.'}
}
