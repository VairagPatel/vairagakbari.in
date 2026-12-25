const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const read = file => fs.readFileSync('portfolio/' + file, 'utf8')
test('preview excludes legacy site trees', () => {
  for (const name of ['dist', 'engineering-portfolio-v1'])
    assert.equal(fs.existsSync('portfolio/' + name), false)
})
test('entrance links to a separate home with working anchors', () => {
  const entry = read('index.html'), home = read('home/index.html')
  assert.match(entry, /href="\/home\/"/)
  assert.notEqual(entry, home)
  for (const [,id] of (entry + home).matchAll(/href="[^"]*#([^"]+)"/g))
    assert.ok(home.includes('id="' + id + '"'))
})
test('reduced motion starts paused and can be toggled', () => {
  const button = {hidden:true}
  const classes = new Set()
  const stage = {
    querySelector: () => button, style:{removeProperty(){}},
    classList:{toggle:(key,on)=>on?classes.add(key):classes.delete(key), contains:key=>classes.has(key)}
  }
  require('node:vm').runInNewContext(read('scene.js'), {
    document:{querySelector:()=>stage},
    matchMedia:()=>({matches:true,addEventListener(){}})
  })
  assert.equal(button.hidden,false)
  assert.ok(classes.has('paused'))
  button.onclick()
  assert.ok(!classes.has('paused'))
  button.onclick()
  assert.ok(classes.has('paused'))
})
