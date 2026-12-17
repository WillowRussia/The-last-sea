const assert = require('node:assert/strict')
eval(
  ['economy', 'optimization', 'engine']
    .map((f) => require('node:fs').readFileSync(__dirname + '/' + f + '.js', 'utf8'))
    .join('\n') +
    '\n(' +
    test.toString() +
    ')()',
)
function test() {
  fresh()
  assert(!construct())
  s.day = 30
  assert(!construct())
  s.cash = 20000
  assert(construct())
  assert(!construct())
  assert.equal(s.cash, 7500)
  assert.equal(halls(30), 1)
  assert.equal(halls(31), 2)
  assert.equal(rent(31) - rent(30), 1500)
  restore(encode())
  assert.equal(halls(31), 2)
  s.day = 60
  s.cash = 30000
  assert(construct())
  assert.equal(halls(61), 3)
  assert.equal(s.cash, 9000)
  assert(!construct())
  fresh()
  const start = encode()
  clock()(2000, 0)
  assert.equal(start, encode())
  clock()(5000, 4)
  let day2 = encode()
  restore(start)
  const tick = clock()
  for (let i = 0; i < 1000; i++) tick(20, 1)
  assert.equal(encode(), day2)
  for (const d of [2, 31, 61]) {
    fresh()
    s.day = d - 1
    s.openings = [1, 31, 61].filter((x) => x <= d)
    const n = halls(d),
      ids = catalog().slice(0, 12)
    assert.equal(catalog().length, [0, 6, 14, 19][n])
    assert.equal(compatible([0, 1]), n >= 2)
    assert.equal(compatible([0, 1, 7]), n >= 3)
    for (let z = 0; z < 4; z++) {
      const weight = (i) => value(i, d) + ((i * 47 + z * 13) % 123)
      let ref = 0
      for (let mask = 0; mask < 2 ** ids.length; mask++) {
        const a = ids.filter((i) => (mask >> i) & 1)
        const ok = a.every(
          (i) => a.filter((j) => films[j][1] <= films[i][1] && films[j][2] > films[i][1]).length <= n,
        )
        assert.equal(compatible(a, d), ok)
        if (ok)
          ref = Math.max(
            ref,
            a.reduce((x, i) => x + weight(i), 0),
          )
      }
      assert.equal(best(ids, weight, d), ref)
    }
    const q = quote(2, d),
      seen = new Set()
    assert.equal(q.rates.length, n + 1)
    function visit(x) {
      if (!x || seen.has(String(x.base))) return
      seen.add(String(x.base))
      const a = amounts(x)
      assert(a.every((v) => v >= -1e-7))
      for (const row of q.m)
        assert(Math.abs(a.reduce((sum, v, j) => sum + row[j] * v, 0) - row.at(-1)) < 1e-6)
      a.forEach((v, j) => visit(move(x, j)))
    }
    visit(q)
    console.log(n, 'rooms', seen.size, 'bases')
  }
  fresh()
  assert.equal(demand(0, 2), 14)
  assert(demand(0, 2, 50, 17) > demand(0, 2, 50, 10))
  assert(demand(2, 2, 50, 13) > demand(2, 2, 50, 18))
  // Independent exhaustive enumeration of all allowed starts, including skipping each film.
  for (const d of [4, 31, 61]) {
    fresh()
    s.day = d - 1
    s.openings = [1, 31, 61].filter((x) => x <= d)
    const ids = [0, 1, 2, 3],
      busy = Array(24).fill(0)
    let top = 0
    function brute(k, score) {
      if (k === ids.length) {
        top = Math.max(top, score)
        return
      }
      brute(k + 1, score)
      const i = ids[k]
      for (let h = 10; h + lengthOf(i) <= 24; h++) {
        const end = h + lengthOf(i)
        if (busy.slice(h, end).some((x) => x >= halls(d))) continue
        for (let t = h; t < end; t++) busy[t]++
        brute(k + 1, score + slotScore(i, h, d))
        for (let t = h; t < end; t++) busy[t]--
      }
    }
    brute(0, 0)
    const alt = flexible(ids, d)
    assert.equal(alt.score, top)
    s.times = alt.times
    assert(compatible(alt.ids, d))
    console.log('Flexible hours', d, top)
  }
  fresh()
  s.day = 14
  s.limits = [42]
  assert.equal(adjusted(0, 15), 718)
  assert.equal(evaluatePlan(15).ad.cost, 42)
  s.limits = [112]
  const pack = allocate([0, 3], 15)
  assert(pack.by[0].reach > 0 && pack.by[3].reach > 0)
  assert.equal(pack.gain, 352)
  for (const d of [4, 15, 31, 61])
    for (const lim of [[0], [42, 4, 2], [112, 8, 5]]) {
      s.limits = lim
      const a = allocate([0, 1, 2, 3], d)
      a.used.forEach((v, k) => assert(v <= a.limits[k] + 1e-6))
      for (const [i, p] of Object.entries(a.by)) assert(p.reach + demand(+i, d) <= cap() + 1e-6)
      assert(a.gain >= 0)
    }
  s.plan = []
  s.until = [20, 20, 20, 20]
  const v = evaluatePlan(15)
  assert(v.penalty > 0)
  clock()(20000, 1)
  assert(s.debate && s.tick === 399)
  const snapshot = encode()
  s.consent = v.key
  clock()(50, 1)
  assert.equal(s.review.penalty, v.penalty)
  restore(snapshot)
  adopt()
  assert(!evaluatePlan(15).penalty)
  clock()(50, 1)
  assert.equal(s.day, 15)
  assert.equal(s.review.penalty, 0)
  assert.equal(s.log.filter((r) => r[2] === 'Реклама').length, 1)
  const before = encode()
  clock()(2000, 1)
  const after = encode()
  restore(before)
  clock()(2000, 1)
  assert.equal(encode(), after)
  fresh()
  while (!s.end) {
    s.consent = evaluatePlan(s.day + 1).key
    clock()(20000, 1)
  }
  assert.equal(s.end, 'Банкротство')
  fresh()
  while (!s.end) {
    if ([30, 60].includes(s.day)) construct()
    if (s.day === 3) buy(1)
    if (s.day === 7) buy(4)
    for (const i of catalog()) if (!(s.until[i] > s.day) && s.cash > 1400 && s.day < 90) renew(i)
    if (s.day < 90) adopt()
    assert(!s.debate)
    assert(s.shows.every((f) => f.seats >= f.sold))
    clock()(20000, 1)
  }
  console.log(s.day, s.end, s.cash)
  assert.equal(s.sales, s.visits)
  assert.equal(s.cash, 5000 + s.log.reduce((n, x) => n + x[3], 0))
  assert.equal(s.end, 'Аренда продлена')
}
