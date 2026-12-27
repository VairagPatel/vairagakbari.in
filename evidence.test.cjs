const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const {index} = require('./scripts/evidence.cjs')
const {load} = require('./scripts/repos.cjs')
const rows = require('./config/project-evidence.json')
const snapshot = require('./config/public-repos.json')
const read = file=>fs.readFileSync('portfolio'+file,'utf8')
const build = (data,reader=read)=>index(data,snapshot,reader)

test('offline GitHub fallback retains three case studies and five pinned citations', async()=>{
  const repos = await load(async()=>{throw Error('offline')})
  const result = index(rows,repos,read)
  assert.deepEqual(result,build(rows))
  assert.deepEqual(result.map(r=>r.id),['rydex','snapcart','graph'])
  assert.equal(result.flatMap(r=>r.sources).length,5)
  for(const entry of result) {
    assert.equal(entry.caseStudy,'/work/'+entry.id+'/#evidence')
    for(const s of entry.sources) assert.match(s.url,/^https:\/\/github.com\/VairagPatel\/[^/]+\/blob\/[0-9a-f]{40}\/.+#L\d+-L\d+$/)
  }
})
test('drafts and unapproved fields are excluded',()=>{
  const data = structuredClone(rows)
  data.push({draft:true,id:'hidden'})
  data[0].privateNotes = 'do not publish'
  data[0].sources[0].internal = true
  assert.deepEqual(build(data),build(rows))
})
test('duplicate IDs, missing anchors and non-public projects fail publication',()=>{
  assert.throws(()=>build([...rows,rows[0]]),/duplicate/)
  assert.throws(()=>build(rows,file=>read(file).replace('id="evidence"','')),/anchor/)
  assert.throws(()=>index(rows,[],read),/repository/)
})
test('reject unreviewed paths, floating versions, invalid ranges and unsupported metrics',()=>{
  for(const [change,pattern] of [
    [r=>r.sources[0].file='private/checkout.ts',/path/],
    [r=>r.sources[0].file='../.env',/path/],
    [r=>r.commit='main',/commit/],
    [r=>r.sources[0].lines=[5,2],/range/],
    [r=>r.decision+=' Reduced latency by 80%.',/metric/],
    [r=>r.decision=r.decision.replace('10 km','15 km'),/metric/]
  ]){
    const data = structuredClone(rows)
    change(data[0])
    assert.throws(()=>build(data),pattern)
  }
})
