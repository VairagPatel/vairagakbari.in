const test=require('node:test')
const assert=require('node:assert/strict')
const geo=import('./portfolio/lab/rydex/geo.mjs')

test('article example ranks partner distances and excludes the offline scooter',async()=>{
  const {locate,initial}=await geo
  assert.deepEqual(locate(initial).map(p=>[p.id,p.squared,p.status]),[
    ['C',400,'Offline'],['A',6400,'Match'],['B',12100,'Outside']])
})
test('10 km cutoff is inclusive and uses unrounded distances',async()=>{
  const {locate,initial}=await geo
  for(const [x,y,expected] of [[9,0,'Outside'],[10,0,'Match'],[11,0,'Match'],[10,1,'Outside']]){
    assert.equal(locate({...initial,x,y}).find(p=>p.id==='B').status,expected)
  }
})
test('ties use partner ID and radius changes allow zero or two matches',async()=>{
  const {locate,initial}=await geo
  const [,a,b]=locate({...initial,x:15,y:5})
  assert.equal(a.squared,b.squared)
  assert.deepEqual([a.id,b.id],['A','B'])
  for(const [km,count] of [[5,0],[10,1],[15,2]])
    assert.equal(locate({...initial,km}).filter(p=>p.status==='Match').length,count)
})
test('only supported radius and bounded integer pickups survive reload',async()=>{
  const {parse,initial}=await geo
  for(const invalid of ['?x=NaN','?x=2&km=6','?x=191','?y=-136','?km=5&km=15','?x=2.8'])
    assert.deepEqual(parse(invalid),initial)
  assert.deepEqual(parse('?x=-17&y=9&km=15'),{x:-17,y:9,km:15})
})
