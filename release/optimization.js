// Assign the earliest free room. Adjacent intervals can share a room.
function rooms(ids, d = s.day + 1) {
  const end = Array(halls(d)).fill(0),
    result = {}
  for (const i of ids.slice().sort((a, b) => startOf(a) - startOf(b))) {
    if (!Number.isInteger(startOf(i)) || startOf(i) < 10 || endOf(i) > 24) return null
    const k = end.findIndex((t) => t <= startOf(i))
    if (k < 0 || i in result) return null
    result[i] = k + 1
    end[k] = endOf(i)
  }
  return result
}
function compatible(ids, d = s.day + 1) {
  return !!rooms(ids, d)
}
function best(ids, weight, d = s.day + 1) {
  if (halls(d) > 1) return solve(ids, weight, d).score
  const a = ids.slice().sort((i, j) => endOf(i) - endOf(j)),
    dp = [0]
  a.forEach((i, k) => {
    let p = k
    while (p && endOf(a[p - 1]) > startOf(i)) p--
    dp.push(Math.max(dp[k], dp[p] + weight(i)))
  })
  return dp.at(-1)
}

const media = ['Сети', 'Щиты', 'Листовки', 'Радио'],
  prices = [12, 28, 8, 44],
  hours = [2, 1, 3, 1]
function quote(i, d = s.day + 1) {
  const r = (i + crowd(d)) % 3
  const rates = [
    [2, 0.25],
    [0.25, 2],
    [1.2, 1.4],
  ][r]
    .concat([1.8, 0.7, 1.6][r], [0.8, 2.7, 2.1][r])
    .slice(0, 1 + season(d))
  const n = rates.length
  const limits = [112, 8 + 4 * has(6), 5 + 3 * has(7), cap() - demand(i, d)]
  const m = [prices, hours, Array(n).fill(1), rates].map((row, k) => [
    ...row.slice(0, n),
    ...[0, 1, 2, 3].map((j) => +(j === k)),
    limits[k],
  ])
  return { i, rates, m, base: [n, n + 1, n + 2, n + 3] }
}
function amounts(q) {
  return Array.from({ length: q.rates.length + 4 }, (_, j) => q.m[q.base.indexOf(j)]?.at(-1) || 0)
}
function move(q, j) {
  if (q.base.includes(j)) return
  let k = -1,
    t = Infinity
  q.m.forEach((r, i) => {
    if (r[j] > 1e-8 && r.at(-1) / r[j] < t) {
      k = i
      t = r.at(-1) / r[j]
    }
  })
  if (k < 0) return
  const p = q.m[k].map((x) => x / q.m[k][j]),
    base = q.base.slice()
  base[k] = j
  return { ...q, base, m: q.m.map((r, i) => (i === k ? p : r.map((x, h) => x - r[j] * p[h]))) }
}
function impact(q) {
  const a = amounts(q)
  return {
    cost: Math.round(q.rates.reduce((v, r, k) => v + prices[k] * a[k], 0)),
    reach: q.rates.reduce((v, r, k) => v + r * a[k], 0),
  }
}
const adjusted = (i, d = s.day + 1) =>
  Math.round(slotScore(i, startOf(i), d, d >= 3 ? allocate(s.plan, d).by[i] : null))
// Splice an authored prefix into the current suffix, never discarding a crossing show.
const prefix = (plan, h) => plan.filter((i) => endOf(i) <= h)
function splicePlan(plan, part, h) {
  if (!part.length || !part.every((i) => endOf(i) <= h)) return null
  const merged = [...part, ...plan.filter((i) => endOf(i) > h)]
  return compatible(merged) ? merged : null
}

// Bellman state: next candidate and sorted availability times of interchangeable rooms.
function solve(ids, weight, d) {
  const order = ids.slice().sort((a, b) => startOf(a) - startOf(b)),
    memo = new Map()
  function visit(k, end) {
    if (k === order.length) return { score: 0, ids: [] }
    const key = k + '|' + end.join()
    if (memo.has(key)) return memo.get(key)
    let result = visit(k + 1, end)
    const i = order[k]
    if (end[0] <= startOf(i)) {
      const tail = visit(
        k + 1,
        [...end.slice(1), endOf(i)].sort((a, b) => a - b),
      )
      const score = tail.score + weight(i)
      if (score > result.score) result = { score, ids: [i, ...tail.ids] }
    }
    memo.set(key, result)
    return result
  }
  return visit(0, Array(halls(d)).fill(0))
}
// Film metadata supplies a suggested slot. Only the running time is binding.
const lengthOf = (i) => films[i][2] - films[i][1]
const startOf = (i) => s.times?.[i] ?? films[i][1]
const endOf = (i) => startOf(i) + lengthOf(i)
const unitIncome = () => s.price + 9 * has(1) + 5 * has(5)
const limitsFor = () =>
  [112, 8 + 4 * has(6), 5 + 3 * has(7)].map((max, k) => Math.min(max, s.limits?.[k] ?? max))
// One column per film/channel, shared budget, hours, zones and one seat constraint per film.
// Slack basis is feasible. Bland's rule resolves degeneracy.
function allocate(ids, d, times = s.times) {
  const limits = limitsFor(),
    channels = 1 + season(d),
    cols = []
  const seats = ids.map((i) => cap() - demand(i, d, s.price, times?.[i] ?? startOf(i)))
  ids.forEach((i, k) => quote(i, d).rates.forEach((r, j) => cols.push({ i, k, j, r })))
  const rhs = limits.concat(seats),
    n = cols.length
  const rows = rhs.map((b, k) => [
    ...cols.map((c) =>
      k === 0 ? prices[c.j] : k === 1 ? hours[c.j] : k === 2 ? 1 : k === 3 + c.k ? c.r : 0,
    ),
    ...rhs.map((_, j) => +(j === k)),
    b,
  ])
  const obj = cols
    .map((c) => prices[c.j] - c.r * unitIncome())
    .concat(
      rhs.map(() => 0),
      0,
    )
  const base = rhs.map((_, k) => n + k)
  for (;;) {
    const j = obj.findIndex((v, l) => l < obj.length - 1 && v < -1e-8)
    if (j < 0) break
    let k = -1,
      min = Infinity
    rows.forEach((row, l) => {
      if (row[j] <= 1e-9) return
      const ratio = row.at(-1) / row[j]
      if (ratio < min - 1e-9 || (Math.abs(ratio - min) < 1e-9 && base[l] < base[k])) {
        k = l
        min = ratio
      }
    })
    if (k < 0) throw Error('Unbounded promotion')
    const p = rows[k].map((x) => x / rows[k][j])
    for (const row of [...rows, obj]) {
      const factor = row[j]
      if (factor) for (let l = 0; l < p.length; l++) row[l] -= factor * p[l]
    }
    rows[k] = p
    base[k] = j
  }
  const by = {},
    used = [0, 0, 0],
    mix = Array(channels).fill(0)
  for (const i of ids) by[i] = { cost: 0, reach: 0, mix: mix.slice() }
  base.forEach((v, k) => {
    if (v >= n) return
    const { i, j, r } = cols[v],
      x = Math.max(0, rows[k].at(-1))
    by[i].cost += x * prices[j]
    by[i].reach += x * r
    by[i].mix[j] += x
    mix[j] += x
    used[0] += x * prices[j]
    used[1] += x * hours[j]
    used[2] += x
  })
  return { by, used, limits, mix, cost: Math.round(used[0]), gain: Math.round(obj.at(-1)) }
}
const slotScore = (i, h, d, ad) => {
  const n = demand(i, d, s.price, h)
  return (n + Math.min(cap() - n, ad?.reach || 0)) * unitIncome() - fee(d) - (ad?.cost || 0)
}
// D(mask,t): best value of exactly this set of films in one hall by hour t.
// Merge disjoint schedules using an upper bound from the sorted single-room scores.
function flexible(ids, d, by = {}) {
  const menu = [{ mask: 0, score: 0, slots: [] }],
    dp = new Map()
  const weights = films.map((_, i) => Array.from({ length: 25 }, (_, h) => slotScore(i, h, d, by[i])))
  function build(mask, t) {
    if (!mask) return menu[0]
    const key = mask * 25 + t
    if (dp.has(key)) return dp.get(key)
    let best = null
    for (let bits = mask; bits; bits &= bits - 1) {
      const bit = bits & -bits,
        i = 31 - Math.clz32(bit),
        h = t - lengthOf(i)
      if (h < 10) continue
      const prev = build(mask ^ bit, h)
      if (prev && (!best || prev.score + weights[i][h] > best.score))
        best = { mask, score: prev.score + weights[i][h], slots: [...prev.slots, [i, h]] }
    }
    if (t > 10) {
      const earlier = build(mask, t - 1)
      if (earlier && (!best || earlier.score >= best.score)) best = earlier
    }
    dp.set(key, best)
    return best
  }
  function subsets(k, mask, left) {
    if (mask) menu.push(build(mask, 24))
    for (let a = k; a < ids.length; a++) {
      const i = ids[a]
      if (lengthOf(i) <= left) subsets(a + 1, mask | (1 << i), left - lengthOf(i))
    }
  }
  subsets(0, 0, 14)
  menu.sort((a, b) => b.score - a.score)
  let result = { score: 0, slots: [] }
  function merge(k, from, mask, score, slots) {
    for (let j = from; j < menu.length; j++) {
      const m = menu[j]
      if (score + k * m.score <= result.score + 1e-7) break
      if (mask & m.mask) continue
      const sum = score + m.score
      if (sum > result.score) result = { score: sum, slots: slots.concat(m.slots) }
      if (k === 1) break
      merge(k - 1, j + 1, mask | m.mask, sum, slots.concat(m.slots))
    }
  }
  merge(halls(d), 0, 0, 0, [])
  return {
    score: Math.round(result.score),
    ids: result.slots.map((x) => x[0]),
    times: Object.fromEntries(result.slots),
  }
}
let lastDecision
function evaluatePlan(d) {
  const ids = available(d),
    times = Object.fromEntries(s.plan.map((i) => [i, startOf(i)]))
  const key = JSON.stringify([
    d,
    ids,
    s.plan,
    times,
    s.price,
    s.up,
    Math.floor((s.rep - 40) / 24),
    halls(d),
    limitsFor(),
  ])
  if (lastDecision?.key === key) return lastDecision
  const empty = { by: {}, cost: 0, gain: 0, mix: [], used: [0, 0, 0], limits: limitsFor() }
  const ad = d >= 3 ? allocate(s.plan, d) : empty
  const score = (a, t, p) => Math.round(a.reduce((v, i) => v + slotScore(i, t[i], d, p.by[i]), 0))
  const base = score(s.plan, times, ad)
  const alt = flexible(ids, d, ad.by)
  const next = d >= 3 ? allocate(alt.ids, d, alt.times) : empty
  const total = score(alt.ids, alt.times, next)
  const gap = total - base
  const penalty = d >= 4 && gap > Math.max(150, total * 0.2) ? Math.min(300, Math.round(gap * 0.25)) : 0
  return (lastDecision = { key, ad, base, times, alt, total, gap, penalty })
}
function adopt() {
  const a = evaluatePlan(s.day + 1)
  s.plan = a.alt.ids.slice()
  s.times = { ...s.times, ...a.alt.times }
}
