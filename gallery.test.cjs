const test=require('node:test')
const assert=require('node:assert/strict')
const {collect,load}=require('./scripts/repos.cjs')
const snapshot=require('./config/public-repos.json')
const gallery=require('./scripts/gallery.cjs')
test('follows pagination and omits forks, private data and unknown fields',async()=>{
  const repo={name:'Rydex',owner:{login:'VairagPatel'},private:false,fork:false,html_url:'https://github.com/VairagPatel/Rydex',extra:'secret'}
  const result=await collect(async url=>url.endsWith('page=1')?
    Response.json([{...repo,private:true},{...repo,fork:true}],{headers:{link:'<next>; rel="next"'}}):Response.json([repo]))
  assert.deepEqual(result.map(r=>r.name),['Rydex'])
  assert.ok(!JSON.stringify(result).includes('secret'))
})
test('rate limits and offline builds retain reviewed push dates',async()=>{
  for(const request of [async()=>new Response(null,{status:429}),async()=>{throw Error('Offline')}]){
    const data=await load(request)
    assert.deepEqual(data,snapshot)
    const html=gallery(data)
    assert.ok(html.includes(snapshot.find(r=>r.name==='Rydex').pushed.slice(0,10)))
    assert.equal((html.match(/class="case-link"/g)||[]).length,3)
    assert.match(html,/Planning/)
    // The command palette parses this exact opening tag.
    assert.equal((html.match(/<article data-category="[^"]+" data-stack="[^"]*" data-repo="[^"]+">/g)||[]).length,(html.match(/<article/g)||[]).length)
  }
})
