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
  s.q = move(move(quote(2), 0), 1)
  assert.equal(adjusted(2), 638)
  s.plan = [1, 2, 3]
  clock()(20000, 1)
  assert.equal(s.base, 1458)
  assert.equal(s.log.filter((r) => r[2] === 'Реклама').length, 1)
  let snapshot = encode()
  clock()(20000, 1)
  let actual = encode()
  restore(snapshot)
  clock()(20000, 1)
  assert.equal(encode(), actual)
  fresh()
  const before = best([0, 1, 2], (i) => adjusted(i, 15), 15)
  assert.equal(before, 470)
  s.q = move(quote(0, 15), 0)
  assert.equal(adjusted(0, 15), 718)
  assert.equal(
    best([0, 1, 2], (i) => adjusted(i, 15), 15),
    718,
  )
  assert.equal(impact(s.q).cost, 42)
  fresh()
  clock()(1800000, 1)
  assert.equal(s.end, 'Банкротство')
  fresh()
  while (!s.end) {
    if ([30, 60].includes(s.day)) construct()
    if (s.day === 3) buy(1)
    if (s.day === 7) buy(4)
    for (const i of catalog()) if (!(s.until[i] > s.day) && s.cash > 1400 && s.day < 90) renew(i)
    s.plan = solve(available(s.day + 1), (i) => value(i), s.day + 1).ids
    if (s.plan.length) s.q = move(quote(s.plan[0]), 0)
    assert(s.shows.every((f) => f.seats >= f.sold))
    clock()(20000, 1)
  }
  console.log(s.day, s.end, s.cash)
  assert.equal(s.sales, s.visits)
  assert.equal(s.cash, 5000 + s.log.reduce((n, x) => n + x[3], 0))
  assert.equal(s.end, 'Аренда продлена')
}
