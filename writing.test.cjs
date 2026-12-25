const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const publish=require('./scripts/writing.cjs')
function fixture(t){
  const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'writing-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const post=require('./content/writing/rydex.json')
  fs.writeFileSync(dir+'/sitemap.xml','<urlset></urlset>')
  const save=(props,name='sample')=>fs.writeFileSync(dir+'/'+name+'.json',JSON.stringify({...post,...props}))
  fs.copyFileSync('content/writing/rydex.html',dir+'/sample.html')
  return {save,build:()=>publish(dir,dir),dir}
}
test('reject duplicate slugs and incomplete metadata',t=>{
  const {save,build}=fixture(t)
  for(const key of ['title','slug','summary','topic','status','date']){
    save({[key]:''})
    assert.throws(build,/missing/)
  }
  save({})
  save({status:'draft'},'duplicate')
  assert.throws(build,/Duplicate slug/)
})
test('drafts never reach generated pages, filters, sitemap or RSS',t=>{
  const {save,build,dir}=fixture(t)
  save({})
  save({slug:'hidden-story',topic:'Hidden',status:'draft'},'draft')
  build()
  assert.ok(!fs.existsSync(dir+'/writing/hidden-story'))
  for(const file of ['sitemap.xml','writing/index.html','writing/feed.xml','writing/topic/engineering/index.html']){
    const text=fs.readFileSync(dir+'/'+file,'utf8')
    assert.match(text,/rydex-nearby-search/)
    assert.doesNotMatch(text,/hidden-story|Hidden/)
  }
})
