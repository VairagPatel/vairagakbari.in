// Three cold runs per page and profile, alternating the shared base and this branch so drift affects both alike.
// Needs lighthouse 13.9.1 (LIGHTHOUSE, or on PATH), the base build on port BASE_PORT and this branch on PORT.
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const ports = [['base', process.env.BASE_PORT || 8081], ['pages', process.env.PORT || 8080]]
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lh-')), 'run.json')
const rows = ['build,page,profile,run,performance,accessibility,lcp_ms,cls,tbt_ms']
for (const route of ['/experience/', '/resume/', '/writing/', '/writing/rydex-nearby-search/', '/writing/jobs-to-be-done/', '/life/', '/404.html'])
  for (const profile of ['mobile', 'desktop'])
    for (let run = 1; run <= 3; run++) for (const [build, port] of ports) {
      execFileSync(process.env.LIGHTHOUSE || 'lighthouse', ['http://127.0.0.1:' + port + route,
        ...(profile === 'desktop' ? ['--preset=desktop'] : []), '--chrome-flags=--headless=new',
        '--only-categories=performance,accessibility', '--output=json', '--output-path=' + file, '--quiet'])
      const d = JSON.parse(fs.readFileSync(file)), value = id => d.audits[id].numericValue
      rows.push([build, route, profile, run, d.categories.performance.score * 100, d.categories.accessibility.score * 100,
        Math.round(value('largest-contentful-paint')), value('cumulative-layout-shift').toFixed(4),
        Math.round(value('total-blocking-time'))].join(','))
      fs.writeFileSync(path.join(__dirname, 'lighthouse.csv'), rows.join('\n') + '\n')
    }
