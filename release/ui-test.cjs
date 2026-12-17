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
  click('limit 42')
  click('tab 1')
  if (d === 15) {
    assert(env.panel.innerHTML.includes('718 ₽'))
    click('load 0')
    assert(run('s.plan.includes(2)'))
    click('limit 0')
    assert(env.panel.innerHTML.includes('470 ₽'))
    click('edit 2')
    click('slot 214')
    assert.equal(run('startOf(2)'), 14)
    click('slot 210')
    assert.equal(run('startOf(2)'), 14)
    click('clear')
    run('clock()(20000,1)')
    assert(run('s.debate'))
    click('adopt')
    assert(run('s.plan.length && !s.debate'))
  } else {
    click('film 1')
    assert(run('s.plan.includes(1)'))
    click('tab 3')
    click('limit 1004')
    assert(run('evaluatePlan(s.day+1).ad.used[1]<=4.000001'))
  }
  run('clock()(40000,1)')
  for (let i = 0; i < 8; i++) click('tab ' + i)
  console.log('UI OK', d)
}
