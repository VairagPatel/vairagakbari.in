// Draws the footer city as pixel art and writes portfolio/city/*.svg. Run after changing the art:
//   node scripts/skyline.cjs
// Every shape below is original; no images or fonts are traced or imported.
const fs = require('node:fs')
const path = require('node:path')
const H = 128

const palettes = {
  day: {orb:'#ff9b54', cloud:'#fffdf8', far:'#a9b6e6', near:'#4b57a8', glass:'#8d9ae0', win:'#fff3c4',
    road:'#2d3156', lane:'#a9b6e6', ink:'#14131a', wall:'#fffdf8', trim:'#a4500c', mint:'#08705c',
    warm:'#e07a1f', blue:'#2945d8', tower:'#2b3270', pane:'#56609f', tyre:'#05060c'},
  night: {orb:'#e9ecff', cloud:'#2a3170', far:'#1b2150', near:'#0e1130', glass:'#1f2654', win:'#ffd27a',
    road:'#05060c', lane:'#3a4272', ink:'#05060c', wall:'#232a5c', trim:'#ffb45e', mint:'#75f5d8',
    warm:'#ffb45e', blue:'#8aa2ff', tower:'#141941', pane:'#2a3168', tyre:'#59639b'}
}

// Where things sit. Phones show the middle 195 columns of the narrow art and desktops the middle 480
// of the wide art, so the three project scenes and the sun stay inside those.
const layouts = {
  '': {width:640, shop:120, scooter:172, car:300, office:452, train:236, orb:522, clouds:[[34,20],[150,12],[392,24],[590,14]]},
  '-narrow': {width:360, shop:86, scooter:131, car:181, office:233, train:126, orb:256, clouds:[[22,16],[112,22],[318,12]]}
}

const font = {
  A:'010101111101101', C:'011100100100011', D:'110101101101110', E:'111100110100111',
  N:'110101101101101', P:'110101110100100', R:'110101110101101', S:'011100010001110',
  T:'111010010010010', X:'101101010101101', Y:'101101010010010'
}

// One cell per art pixel, so overlapping shapes cost nothing in the output.
function canvas(width, colors) {
  const cells = new Array(width * H)
  const dot = (x, y, name) => {
    x = Math.round(x); y = Math.round(y)
    if (x >= 0 && x < width && y >= 0 && y < H) cells[y * width + x] = colors[name]
  }
  const box = (x, y, w, h, name) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, name)
  }
  const line = (x1, y1, x2, y2, name) => {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))
    for (let t = 0; t <= steps; t++) dot(x1 + (x2 - x1) * t / steps, y1 + (y2 - y1) * t / steps, name)
  }
  const text = (x, y, word, name) => [...word].forEach((letter, n) =>
    [...font[letter]].forEach((bit, i) => bit === '1' && dot(x + n * 4 + i % 3, y + (i / 3 | 0), name)))
  // Merge equal horizontal runs on neighbouring rows into one rectangle, then group by colour.
  const paths = () => {
    const done = [], open = new Map(), byColor = new Map()
    for (let y = 0; y <= H; y++) {
      const seen = new Set()
      for (let x = 0; y < H && x < width;) {
        const color = cells[y * width + x]
        let end = x + 1
        while (end < width && cells[y * width + end] === color) end++
        if (color) {
          const key = x + ',' + (end - x) + ',' + color
          seen.add(key)
          if (open.has(key)) open.get(key).h++
          else open.set(key, {x, y, w:end - x, h:1, color})
        }
        x = end
      }
      for (const [key, rect] of open) if (!seen.has(key)) { done.push(rect); open.delete(key) }
    }
    for (const r of done) byColor.set(r.color, (byColor.get(r.color) || '') + `M${r.x} ${r.y}h${r.w}v${r.h}h-${r.w}z`)
    return [...byColor].map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join('')
  }
  return {dot, box, line, text, paths}
}

function draw(theme, layout) {
  const colors = palettes[theme], {width} = layout
  let seed = 7
  const rand = n => (seed = seed * 16807 % 2147483647) % n
  const layers = []
  const layer = (id, paint) => {
    const c = canvas(width, colors)
    paint(c)
    layers.push(`<g id="${id}">${c.paths()}</g>`)
  }

  layer('sky', ({dot, box}) => {
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) {
      if (x * x + y * y > 68) continue
      // The night orb is a crescent.
      if (theme === 'night' && (x - 4) ** 2 + (y + 3) ** 2 <= 48) continue
      dot(layout.orb + x, 22 + y, 'orb')
    }
    if (theme === 'night') for (let i = 0; i < width / 16; i++) dot(rand(width), rand(44), 'orb')
    for (const [x, y] of layout.clouds) {
      box(x, y + 4, 30, 4, 'cloud'); box(x + 5, y + 1, 12, 3, 'cloud'); box(x + 9, y - 1, 6, 2, 'cloud')
      box(x + 17, y + 2, 8, 2, 'cloud'); box(x + 6, y + 8, 18, 1, 'cloud')
    }
  })

  layer('horizon', ({box}) => {
    for (let x = 0; x < width;) {
      const w = 12 + rand(18), h = 30 + rand(30)
      box(x, 108 - h, w, h, 'far')
      if (rand(3) === 0) box(x + (w >> 1), 101 - h, 1, 7, 'far')
      x += w + 1
    }
  })

  layer('blocks', ({box}) => {
    for (let x = 2; x < width;) {
      const w = 18 + rand(20), h = 14 + rand(26)
      box(x, 108 - h, w, h, 'near')
      box(x + 3, 105 - h, 5, 3, 'near')
      for (let yy = 112 - h; yy < 103; yy += 6) for (let xx = x + 3; xx < x + w - 3; xx += 5) {
        box(xx, yy, 2, 3, rand(theme === 'night' ? 3 : 6) === 0 ? 'win' : 'glass')
      }
      x += w + 3 + rand(9)
    }
    box(0, 71, width, 3, 'near'); box(0, 70, width, 1, 'lane')
    for (let x = 18; x < width; x += 46) box(x, 74, 4, 34, 'near')
  })

  layer('metro', ({box}) => {
    for (let i = 0; i < 4; i++) {
      const x = layout.train + i * 25
      box(x + 1, 61, 21, 1, 'mint'); box(x, 62, 23, 8, 'mint')
      for (let k = 0; k < 3; k++) box(x + 3 + k * 7, 64, 4, 3, 'ink')
    }
  })

  layer('road', ({box}) => {
    box(0, 108, width, 20, 'road'); box(0, 108, width, 1, 'lane')
    for (let x = 4; x < width; x += 22) box(x, 119, 9, 1, 'lane')
  })

  // Graph Explorer: an office whose lit windows join up as order, invoice, delivery and payment.
  const nodes = [[5, 90], [12, 69], [26, 83], [33, 62]].map(([x, y]) => [layout.office + x, y])
  layer('office', ({box}) => {
    const x = layout.office
    box(x, 50, 40, 58, 'tower'); box(x - 1, 48, 42, 3, 'tower'); box(x + 18, 40, 2, 8, 'tower'); box(x + 18, 39, 2, 2, 'warm')
    for (let yy = 54; yy < 98; yy += 7) for (let xx = x + 3; xx < x + 36; xx += 7) box(xx, yy, 4, 4, 'pane')
    box(x + 15, 99, 10, 9, 'win'); box(x + 19, 99, 2, 9, 'tower')
  })

  // The graph is split into its links and windows so they can light one after another.
  for (let i = 0; i < 3; i++) layer('link-' + (i + 1), ({line}) => line(...nodes[i], ...nodes[i + 1], 'win'))
  nodes.forEach(([x, y], i) => layer('node-' + (i + 1), ({box}) => box(x - 2, y - 2, 5, 5, i % 2 ? 'warm' : 'mint')))

  // SnapCart: a neighbourhood storefront.
  layer('shop', ({box, text}) => {
    const x = layout.shop
    box(x, 74, 39, 34, 'wall'); box(x - 1, 72, 41, 2, 'trim')
    box(x + 2, 75, 35, 9, 'ink'); text(x + 4, 77, 'SNAPCART', 'win')
    for (let i = 0; i < 39; i += 6) {
      box(x + i, 85, Math.min(6, 39 - i), 5, i % 12 ? 'wall' : 'warm')
      box(x + i + 1, 90, Math.min(4, 38 - i), 1, i % 12 ? 'wall' : 'warm')
    }
    box(x, 84, 39, 1, 'trim')
    box(x + 3, 93, 18, 11, 'win'); box(x + 3, 98, 18, 1, 'trim')
    for (let i = 0; i < 4; i++) { box(x + 4 + i * 4, 95, 3, 3, i % 2 ? 'mint' : 'warm'); box(x + 5 + i * 4, 101, 3, 3, i % 2 ? 'blue' : 'mint') }
    box(x + 25, 93, 10, 15, 'ink'); box(x + 26, 94, 8, 14, 'blue'); box(x + 32, 101, 1, 2, 'win')
  })

  const wheel = ({box}, x, y) => { box(x + 1, y, 3, 5, 'tyre'); box(x, y + 1, 5, 3, 'tyre'); box(x + 2, y + 2, 1, 1, 'wall') }

  layer('scooter', c => {
    const {box} = c, x = layout.scooter
    box(x, 103, 11, 9, 'warm'); box(x + 2, 106, 7, 1, 'ink')
    box(x + 10, 112, 14, 3, 'mint'); box(x + 2, 112, 9, 2, 'mint'); box(x + 21, 102, 2, 11, 'mint'); box(x + 19, 101, 6, 2, 'mint')
    box(x + 13, 103, 5, 7, 'blue'); box(x + 14, 99, 4, 4, 'trim'); box(x + 13, 98, 6, 2, 'wall'); box(x + 17, 104, 5, 2, 'blue')
    wheel(c, x + 2, 114); wheel(c, x + 20, 114)
  })

  // Rydex: a car inside the pickup radius, with its pin.
  layer('pickup', ({box}) => {
    const x = layout.car
    for (let a = 0; a < 360; a += 12) box(x + 26 * Math.cos(a * Math.PI / 180), 117 + 8 * Math.sin(a * Math.PI / 180), 2, 1, 'mint')
  })
  layer('ride', c => {
    const {box, dot} = c, x = layout.car
    box(x - 15, 111, 30, 8, 'blue'); box(x - 9, 105, 17, 6, 'blue')
    box(x - 7, 106, 6, 5, 'win'); box(x + 1, 106, 5, 5, 'win'); box(x + 13, 113, 2, 2, 'win'); dot(x - 15, 113, 'warm')
    wheel(c, x - 12, 116); wheel(c, x + 7, 116)
  })
  layer('pin', c => {
    const {box} = c, x = layout.car
    box(x - 12, 79, 25, 11, 'warm'); box(x - 10, 77, 21, 2, 'warm'); c.text(x - 9, 82, 'RYDEX', 'ink')
    box(x - 3, 90, 7, 2, 'warm'); box(x - 1, 92, 3, 2, 'warm'); box(x, 94, 1, 6, 'warm')
  })

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${H}" width="${width}" height="${H}" shape-rendering="crispEdges">${layers.join('')}</svg>\n`
}

const files = {}
for (const theme of Object.keys(palettes)) for (const [suffix, layout] of Object.entries(layouts)) {
  files[`city-${theme}${suffix}.svg`] = draw(theme, layout)
}

if (require.main === module) {
  const out = path.join(__dirname, '../portfolio/city')
  fs.mkdirSync(out, {recursive:true})
  for (const [name, svg] of Object.entries(files)) fs.writeFileSync(path.join(out, name), svg)
}
module.exports = files
