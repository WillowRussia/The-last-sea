// Assign the earliest free room. Adjacent intervals can share a room.
function rooms(ids, d = s.day + 1) {
  const end = Array(halls(d)).fill(0),
    result = {}
  for (const i of ids.slice().sort((a, b) => films[a][1] - films[b][1])) {
    const k = end.findIndex((t) => t <= films[i][1])
    if (k < 0 || i in result) return null
    result[i] = k + 1
    end[k] = films[i][2]
  }
  return result
}
function compatible(ids, d = s.day + 1) {
  return !!rooms(ids, d)
}
function best(ids, weight, d = s.day + 1) {
  if (halls(d) > 1) return solve(ids, weight, d).score
  const a = ids.slice().sort((i, j) => films[i][2] - films[j][2]),
    dp = [0]
  a.forEach((i, k) => {
    let p = k
    while (p && films[a[p - 1]][2] > films[i][1]) p--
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
function bonus(i, d) {
  if (s.q?.i !== i) return 0
  const ad = impact(s.q)
  return Math.round(Math.min(cap() - demand(i, d), ad.reach) * (s.price + 9 * has(1) + 5 * has(5)) - ad.cost)
}
const adjusted = (i, d = s.day + 1) => value(i, d) + bonus(i, d)
function adBest(q, unit, seen = new Set()) {
  const id = q.base.join()
  if (seen.has(id)) return 0
  seen.add(id)
  let result = impact(q).reach * unit - impact(q).cost
  for (let j = 0; j < q.rates.length + 4; j++) {
    const next = move(q, j)
    if (next) result = Math.max(result, adBest(next, unit, seen))
  }
  return Math.round(result)
}

// Splice an authored prefix into the current suffix, never discarding a crossing show.
const prefix = (plan, h) => plan.filter((i) => films[i][2] <= h)
function splicePlan(plan, part, h) {
  if (!part.length || !part.every((i) => films[i][2] <= h)) return null
  const merged = [...part, ...plan.filter((i) => films[i][2] > h)]
  return compatible(merged) ? merged : null
}

// Bellman state: next candidate and sorted availability times of interchangeable rooms.
function solve(ids, weight, d) {
  const order = ids.slice().sort((a, b) => films[a][1] - films[b][1]),
    memo = new Map()
  function visit(k, end) {
    if (k === order.length) return { score: 0, ids: [] }
    const key = k + '|' + end.join()
    if (memo.has(key)) return memo.get(key)
    let result = visit(k + 1, end)
    const i = order[k]
    if (end[0] <= films[i][1]) {
      const tail = visit(
        k + 1,
        [...end.slice(1), films[i][2]].sort((a, b) => a - b),
      )
      const score = tail.score + weight(i)
      if (score > result.score) result = { score, ids: [i, ...tail.ids] }
    }
    memo.set(key, result)
    return result
  }
  return visit(0, Array(halls(d)).fill(0))
}
function recap(ids, plan, d) {
  const weights = films.map((_, i) => adjusted(i, d))
  const optimal = solve(ids, (i) => weights[i], d).ids
  const gap = (a) => a.reduce((n, i) => n + weights[i], 0)
  const change = { h: 24, chosen: plan.slice(), alt: optimal, gap: gap(optimal) - gap(plan) }
  return { weights, optimal, plan: plan.slice(), change }
}
