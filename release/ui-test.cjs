const vm = require('node:vm'),
  fs = require('node:fs'),
  assert = require('node:assert/strict')
for (const d of [15, 30, 31, 61]) {
  const el = () => ({ dataset: {}, querySelectorAll: () => [] })
  const env = vm.createContext({
    document: {},
    window: {},
    location: { search: '?demo=' + d },
    URLSearchParams,
    performance,
    localStorage: { setItem() {} },
    requestAnimationFrame() {},
    city: { getContext: () => ({}) },
    panel: el(),
    anna: el(),
    hud: el(),
    nav: el(),
  })
  const run = (c) => vm.runInContext(c, env)
  for (const f of ['optimization', 'economy', 'engine', 'map', 'guide', 'studio', 'ui'])
    run(fs.readFileSync(__dirname + '/' + f + '.js', 'utf8'))
  const click = (a) => env.document.onclick({ target: { closest: () => ({ dataset: { a } }) } })
  if (d === 30) {
    click('build')
    assert.equal(run('s.cash'), 7500)
    click('tab 1')
    click('film 1')
    assert(run('s.plan.includes(1)'))
    run('clock()(20000,1)')
    click('tab 7')
    assert(run('s.awards[11]'))
    console.log('Build and awards OK')
    continue
  }
  assert.equal((env.panel.innerHTML.match(/class=track/g) || []).length, d === 15 ? 1 : d === 31 ? 2 : 3)
  click('tab 3')
  click('target 0')
  click('pivot 0')
  click('tab 1')
  if (d === 15) {
    assert(env.panel.innerHTML.includes('718 ₽'))
    click('load 0')
    assert(!run('s.q'))
    assert(env.panel.innerHTML.includes('470 ₽'))
  } else {
    click('film 1')
    assert(run('s.plan.includes(1)'))
    click('tab 3')
    click('pivot ' + (d === 31 ? 2 : 3))
  }
  run('clock()(40000,1)')
  for (let i = 0; i < 8; i++) click('tab ' + i)
  console.log('UI OK', d)
}
