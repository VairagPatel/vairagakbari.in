const assert=require('node:assert/strict')
const test=require('node:test')
const graph=import('./portfolio/lab/graph/evidence.mjs')

test('removing the invoice breaks the proof and restoring it recovers the answer',async()=>{
  const {records,answer,chain,questions}=await graph
  const rows=records('complete')
  const original=answer(rows,'paid')
  assert.equal(original.kind,'verified')
  assert.deepEqual(original.ids,chain)
  const [invoice]=rows.splice(2,1)
  for(const q of questions){
    const result=answer(rows,q)
    assert.equal(result.kind,'unknown')
    assert.match(result.text,/INV-318 is missing/)
    assert(!result.ids.includes(invoice.id))
  }
  rows.push(invoice)
  assert.deepEqual(answer(rows,'paid'),original)
})
test('an invoice can exist even when settlement is disputed',async()=>{
  const {records,answer}=await graph
  const data=records('mismatch')
  assert.equal(answer(data,'billed').kind,'verified')
  for(const q of ['paid','totals'])assert.equal(answer(data,q).kind,'conflict')
})
test('broken references, skipped records and loops do not produce confident answers',async()=>{
  const {records,answer}=await graph
  for(const ref of ['unknown','SO-104','PM-502','JE-421',null]){
    const data=records('complete')
    data[3].parent=ref
    assert.equal(answer(data,'paid').kind,'unknown')
  }
})
test('missing amounts cannot pass as zero or a settled payment',async()=>{
  const {records,answer}=await graph
  for(const i of [0,2,3,4]){
    const data=records('complete')
    delete data[i].amount
    assert.equal(answer(data,'paid').kind,'unknown')
    assert.equal(answer(data,'totals').kind,'unknown')
  }
  const rows=records('complete')
  rows[4].status='Pending'
  assert.equal(answer(rows,'paid').kind,'unknown')
})
