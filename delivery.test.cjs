const test=require('node:test')
const assert=require('node:assert/strict')
const model=import('./portfolio/lab/snapcart/model.mjs')
test('a tracking outage preserves payment while the courier moves',async()=>{
  const {create,panels,advance}=await model
  const s=create('route')
  advance(s,'connection')
  advance(s,'next')
  assert.equal(panels(s).customer,'Paid · Stale · Bridge')
  assert.equal(panels(s).partner,'Mira · Park')
  assert.equal(s.handoffs,0)
  advance(s,'connection')
  assert.equal(panels(s).customer,'Paid · Last update · Park')
  advance(s,'late')
  assert.equal(s.seen,2)
  assert.match(s.log.at(-1).message,/ignored/)
})
test('a failed dispatch leaves the paid order unassigned until retry',async()=>{
  const {create,panels,advance}=await model
  const s=create('busy')
  assert.equal(s.stage,1)
  assert.equal(s.waiting,true)
  assert.equal(panels(s).partner,'Unassigned')
  advance(s,'next')
  assert.equal(s.stage,2)
  assert.equal(s.waiting,false)
  advance(s,'next')
  assert.equal(s.position,0)
})
test('duplicate events cannot repeat checkout, delivery or handoff',async()=>{
  const {create,advance,applyOrderEvent,panels}=await model
  const s=create()
  for(let stage=0;stage<=7;stage++){
    const before=panels(s)
    advance(s,'duplicate')
    assert.deepEqual(panels(s),before)
    assert.equal(s.stage,stage)
    advance(s,'next')
  }
  for(const id of [0,1,7,8]) applyOrderEvent(s,id)
  assert.equal(s.handoffs,1)
  assert.equal(s.applied.size,8)
  assert.match(panels(s).customer,/Delivered/)
  assert.deepEqual(create().log,[s.log[0]])
})
test('interrupted preset and manual steps produce identical transcripts',async()=>{
  const {create,advance,panels}=await model
  const s=create()
  for(const action of ['next','next','next','next','connection','next']){
    advance(s,action)
    const {message,...views}=s.log.at(-1)
    assert.ok(message)
    assert.deepEqual(views,panels(s))
  }
  assert.deepEqual(s,create('offline'))
  advance(s,'next')
  advance(s,'next')
  assert.equal(s.handoffs,1)
  assert.equal(s.seen,1)
  advance(s,'connection')
  assert.equal(s.seen,3)
  assert.equal(s.handoffs,1)
})
