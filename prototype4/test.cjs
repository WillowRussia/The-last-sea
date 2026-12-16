const assert = require('node:assert/strict')
eval(
  ['optimization', 'economy', 'engine']
    .map((x) => require('fs').readFileSync(__dirname + '/' + x + '.js', 'utf8'))
    .join('\n') +
    '\n(' +
    tests.toString() +
    ')()',
)
function tests() {
  const run = (n) => clock()(n * 50, 1)
  fresh()
  const start = encode()
  clock()(20000, 0)
  assert.equal(start, encode())
  run(200)
  const mid = encode()
  run(200)
  const end = encode()
  restore(mid)
  run(200)
  assert.equal(encode(), end)
  for (const speed of [0.5, 1, 2, 4]) {
    restore(start)
    const advance = clock()
    for (let n = 0; n < 1000; n++) advance(20 / speed, speed)
    assert.equal(encode(), end)
  }
  assert.equal(s.visits, s.sales)
  assert.equal(s.sales, s.log.filter((r) => r[2].startsWith('Билет')).length)
  assert(!compatible([0, 2]) && compatible([1, 2]))
  fresh()
  s.plan = [1, 2]
  assert.equal(s.shows[0].i, 0)
  run(400)
  assert.equal(s.shows[0].i, 1)
  run(2400)
  assert.equal(s.shows.length, 0)
  fresh()
  buy(1)
  run(60)
  assert.equal(s.cash, 2600 + s.sales * 59 - 140)
  fresh()
  s.price = 35
  run(470)
  assert(s.shows[0].sold <= 18)
  fresh()
  s.q = move(quote(3), 1)
  run(400)
  assert(s.shows[1].extra > 0)
  for (let i = 0; i < 9; i++) {
    fresh()
    const q = quote(i),
      seen = new Set(),
      rows = q.m
        .map((r) => [r[0], r[1], r[6]])
        .concat([
          [-1, 0, 0],
          [0, -1, 0],
        ])
    let ref = 0,
      actual = 0
    const score = (x, y) => (50 * q.rates[0] - 12) * x + (50 * q.rates[1] - 28) * y
    for (const [a, b, c] of rows)
      for (const [d, e, f] of rows) {
        const det = a * e - b * d
        if (!det) continue
        const x = (c * e - b * f) / det,
          y = (a * f - c * d) / det
        if (rows.every(([u, v, w]) => u * x + v * y <= w + 1e-6)) ref = Math.max(ref, score(x, y))
      }
    function visit(z) {
      if (!z || seen.has(String(z.base))) return
      seen.add(String(z.base))
      const [x, y] = amounts(z)
      assert(rows.every(([u, v, w]) => u * x + v * y <= w + 1e-6))
      actual = Math.max(actual, score(x, y))
      for (let j = 0; j < 6; j++) visit(move(z, j))
    }
    visit(q)
    assert(Math.abs(ref - actual) < 1e-5)
    assert(Math.abs(ref - adBest(q, 50)) < 1.01)
  }
  assert.deepEqual(splicePlan([0, 3], [1, 2], 16), [1, 2, 3])
  assert.equal(splicePlan([0, 3], [1], 13), null)
  assert.equal(splicePlan([1, 2], [0], 13), null)
  fresh()
  assert.equal(s.review.change.gap, 210)
  assert.equal(s.review.change.h, 16)
  const mixed = move(move(quote(2), 0), 1)
  assert.deepEqual(amounts(mixed).slice(0, 2), [3, 2])
  assert.equal(impact(mixed).cost, 92)
  assert(Math.abs(impact(mixed).reach - 6.4) < 1e-6)
  assert(value(0, 4) > value(1, 4) + value(2, 4))
  const long = quote(0),
    bad = impact(move(long, 1))
  assert(bad.reach * 50 < bad.cost)
  s.saved = [[0, 3]]
  restore(encode())
  assert.deepEqual(s.saved, [{ h: 20, ids: [0, 3] }])
  for (let day = 1; day <= 90; day++) {
    const ids = films.map((_, i) => i),
      rv = recap(ids, [0, 3], day)
    assert(compatible(rv.optimal))
    assert.equal(
      rv.optimal.reduce((n, i) => n + rv.weights[i], 0),
      best(ids, (i) => value(i, day)),
    )
  }
  assert.equal(
    best(available(1), (i) => value(i, 1)),
    1230,
  )
  fresh()
  s.plan = [1, 2, 3]
  s.q = move(move(quote(2), 0), 1)
  run(400)
  const stored = encode()
  run(400)
  const day2 = encode()
  assert.equal(s.reports[0].review.invest, 0)
  assert.equal(s.reports[0].review.ad.cost, 92)
  restore(stored)
  run(400)
  assert.equal(day2, encode())
  fresh()
  run(36000)
  assert.equal(s.end, 'Банкротство')
  const plans = Array.from({ length: 64 }, (_, m) => [0, 1, 2, 3, 4, 5].filter((i) => (m >> i) & 1)).filter(
    compatible,
  )
  for (const mode of [
    'random',
    'greedy',
    'calculated',
    'calculated-random-ad',
    'calculated-ad',
    'calculated-high-price',
  ]) {
    let cash = 0,
      wins = 0
    for (let seed = 1; seed <= 20; seed++) {
      fresh(seed)
      let r = seed
      while (!s.end) {
        if (s.day === 2) buy(1)
        if (s.day === 5) buy(4)
        if (mode.endsWith('price')) s.price = 80
        for (let i = 0; i < 6; i++) if (!(s.until[i] > s.day) && s.day < 90) renew(i)
        const ids = available(s.day + 1),
          score = (a) => a.reduce((n, i) => n + value(i), 0)
        const options = plans
          .filter((a) => a.every((i) => ids.includes(i)))
          .sort((a, b) => score(b) - score(a))
        assert.equal(
          best(ids, (i) => value(i)),
          score(options[0]),
        )
        if (mode.startsWith('calculated')) s.plan = options[0]
        else {
          const order = ids
            .map((i) => [i, mode === 'random' ? (r = (r * 16807) % 2147483647) : value(i)])
            .sort((a, b) => b[1] - a[1])
          s.plan = []
          for (const [i] of order) if (compatible([...s.plan, i])) s.plan.push(i)
        }
        if (mode.endsWith('-ad') && s.plan.length) {
          let gain = 0
          if (mode.includes('random')) {
            const i = s.plan[(r = (r * 16807) % 2147483647) % s.plan.length]
            s.q = move(quote(i), (r = (r * 16807) % 2147483647) % 2)
          } else
            for (const i of s.plan) {
              const seen = new Set()
              function explore(q, depth) {
                if (!q || depth > 4 || seen.has(String(q.base))) return
                seen.add(String(q.base))
                const ad = impact(q),
                  n = ad.reach * (s.price + 9 * has(1)) - ad.cost
                if (n > gain) {
                  s.q = q
                  gain = n
                }
                for (let j = 0; j < 6; j++) explore(move(q, j), depth + 1)
              }
              explore(quote(i), 0)
            }
        }
        run(400)
      }
      assert.equal(s.cash, 5000 + s.log.reduce((n, a) => n + a[3], 0))
      wins += +(s.end === 'Аренда продлена')
      cash += s.cash
    }
    console.log(mode, cash / 20, wins)
    if (mode === 'calculated-ad') assert(wins > 0)
  }
}
