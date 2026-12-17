let s
function fresh(seed = 12) {
  s = {
    seed,
    world: seed,
    times: {},
    limits: [],
    openings: [1],
    awards: {},
    actions: {},
    day: 1,
    tick: 0,
    price: 50,
    cash: 5000,
    rep: 40,
    up: [],
    until: [7, 7, 7, 7],
    plan: [0, 3],
    saved: [],
    log: [],
    reports: [],
    visits: 0,
    sales: 0,
  }
  openDay()
}
function random() {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0
  return s.seed / 4294967296
}
function openDay() {
  const d = s.day
  s.flash = null
  s.tick = 0
  s.start = s.cash
  s.moves = 0
  s.plan = s.plan.filter((i) => available(d).includes(i))
  const vote = evaluatePlan(d)
  const { alt, ad } = vote
  s.ref = vote.total
  s.review = {
    plan: s.plan.slice(),
    times: vote.times,
    optimal: alt.ids,
    altTimes: alt.times,
    ad: { ...ad, channels: ad.mix },
    penalty: s.risk || 0,
  }
  if (s.risk) book('Лев · компенсация риска', -s.risk)
  delete s.risk
  delete s.consent
  s.debate = false
  const assignment = rooms(s.plan, d)
  s.base = vote.base
  s.adCost = ad.cost
  s.adGain = 0
  s.adActual = 0
  s.adRef = ad.gain
  s.shows = s.plan.map((i) => {
    const a = startOf(i),
      b = endOf(i),
      n = demand(i, d)
    const extra = Math.min(cap() - n, ad.by[i]?.reach || 0)
    s.adGain += extra * unitIncome()
    const noise = ((Math.imul((s.world + d * 7919 + i * 137) >>> 0, 2654435761) >>> 0) % 5) - 2
    const tickets = (x) => Math.min(cap(), Math.max(0, Math.round(n + x + noise)))
    s.adActual += (tickets(extra) - tickets(0)) * unitIncome()
    return {
      i,
      room: assignment[i],
      a: (a - 8) * 25,
      b: (b - 8) * 25,
      n,
      extra,
      price: s.price,
      seats: cap(),
      cost: fee(d),
      sold: 0,
      count: Math.max(0, Math.round(n + extra + noise)),
      tickets: [],
    }
  })
  s.adActual -= s.adCost
  if (s.adCost) book('Реклама', -s.adCost)
  s.plan = s.plan.filter((i) => s.until[i] > d)
  s.q = null
  s.people = s.shows.flatMap((f, k) =>
    Array.from({ length: f.count }, (_, j) => ({
      k,
      j,
      arrival: f.a - 30 + Math.floor(random() * 29),
      home: Math.floor(random() * 4),
      state: 'walk',
    })),
  )
}
function step() {
  if (s.end) return
  if (s.tick === 399 && s.day >= 3 && s.day < 90) {
    const vote = evaluatePlan(s.day + 1)
    if (vote.penalty && s.consent !== vote.key) {
      s.debate = true
      return
    }
    s.risk = vote.penalty
  }
  const t = ++s.tick
  for (const p of s.people) {
    const f = s.shows[p.k]
    if (t === p.arrival - 19) p.state = 'queue'
    if (t === p.arrival && p.state === 'queue') {
      if (f.sold >= f.seats) {
        p.state = 'full'
        continue
      }
      f.sold++
      s.sales++
      p.state = 'inside'
      f.tickets.push(p.j)
      book('Билет ' + films[f.i][0], f.price)
      if (has(1)) book('Буфет', 9)
      if (has(5)) book('Гардероб', 5)
      s.flash = t
    }
    if (t === f.b && p.state === 'inside') {
      s.visits++
      p.state = 'left'
    }
  }
  for (const f of s.shows) if (t === f.a) book('Показ ' + films[f.i][0], -f.cost)
  if (t === 400) {
    book('Аренда', -rent(s.day))
    const sold = s.shows.reduce((n, f) => n + f.sold, 0)
    s.rep = Math.max(0, Math.min(100, s.rep + (sold >= 22 ? 1 : sold < 12 ? -1 : 0)))
    if (s.review) {
      s.review.rent = rent(s.day)
      s.review.invest =
        s.start -
        s.cash +
        s.log.filter((x) => x[0] === s.day && x[3] > 0).reduce((n, x) => n + x[3], 0) -
        rent(s.day) -
        s.adCost -
        (s.review.penalty || 0) -
        s.shows.reduce((n, f) => n + f.cost, 0)
    }
    s.reports.unshift({
      review: s.review,
      expenses: s.log.filter((r) => r[0] === s.day && r[3] < 0).reduce((n, r) => n - r[3], 0),
      day: s.day,
      net: s.cash - s.start,
      sold,
      ref: s.ref,
      base: s.base,
      actual: s.adActual,
      limit: s.adRef,
      ads: s.adRef,
      noise: Math.round(sold - s.shows.reduce((n, f) => n + f.n + f.extra, 0)),
    })
    if (s.day === 90)
      s.end = s.cash >= 100000 && s.rep >= 60 && s.up.length >= 2 ? 'Аренда продлена' : 'Аренда потеряна'
    else if (s.cash >= 0) {
      s.day++
      openDay()
    }
  }
  if (s.cash < 0) s.end = 'Банкротство'
}
function clock() {
  let remainder = 0
  return (ms, speed) => {
    remainder += ms * speed
    while (remainder >= 50) {
      step()
      if (s.debate || s.end) {
        remainder = 0
        break
      }
      remainder -= 50
    }
  }
}
const encode = () => JSON.stringify(s)
function restore(data) {
  s = JSON.parse(data)
  s.openings ??= [1, 31, 61].filter((x) => x <= s.day + 1)
  s.times ??= {}
  s.limits ??= []
  s.q = null
  s.awards ??= {}
  s.actions ??= {}
  s.saved = s.saved.map((x) => (Array.isArray(x) ? { h: Math.max(...x.map((i) => films[i][2])), ids: x } : x))
}
