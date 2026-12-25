const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const read = file => fs.readFileSync('portfolio/' + file, 'utf8')
test('preview excludes legacy site trees', () => {
  for (const name of ['dist', 'engineering-portfolio-v1'])
    assert.equal(fs.existsSync('portfolio/' + name), false)
})
