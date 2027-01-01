const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const zlib = require('node:zlib')
const art = require('./scripts/skyline.cjs')

test('committed footer art matches the generator', () => {
  for (const [name, svg] of Object.entries(art)) {
    assert.equal(fs.readFileSync(path.join(__dirname, 'portfolio/city', name), 'utf8'), svg, name)
  }
})

test('footer art and CSS stay under the 25 KB ceiling', () => {
  // A visitor downloads one picture. Counting all four is the worst case of resizing and switching themes.
  const size = text => zlib.gzipSync(text).length
  const css = fs.readFileSync(path.join(__dirname, 'portfolio/city/footer.css'))
  const total = Object.values(art).reduce((sum, svg) => sum + size(svg), size(css))
  assert(total < 25 * 1024, total + ' bytes')
})
