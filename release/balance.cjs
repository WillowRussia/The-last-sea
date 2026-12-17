const fs = require('fs')
eval(
  ['economy', 'optimization', 'engine']
    .map((f) => fs.readFileSync(__dirname + '/' + f + '.js', 'utf8'))
    .join('\n') +
    '\n(' +
    simulate.toString() +
    ')()',
)
function simulate() {
  for (const mode of ['random', 'greedy', 'fixed', 'select', 'one', 'expand', 'ads']) {
    let results = [],
      wins = 0
    for (let seed = 1; seed <= 10; seed++) {
      fresh(seed)
      let rand = seed
      while (!s.end) {
        if (s.day === 3) buy(1)
        if (s.day === 7) buy(4)
        if (mode !== 'one' && mode !== 'select' && s.cash > buildCost[s.openings.length] + 5000) construct()
        const d = s.day + 1
        const pool = mode === 'fixed' ? [1, 2, 3, 5] : mode === 'select' ? [0, 1, 2, 3, 4, 5] : catalog()
        for (const i of pool) if (!(s.until[i] >= d) && s.cash > 1500 && d <= 90) renew(i)
        let ids = available(d)
        if (mode === 'random' || mode === 'greedy') {
          ids = ids
            .map((i) => [i, mode === 'random' ? (rand = (rand * 16807) % 2147483647) : value(i)])
            .sort((a, b) => b[1] - a[1])
          s.plan = []
          for (const [i] of ids) if (compatible([...s.plan, i])) s.plan.push(i)
        } else if (mode === 'fixed') s.plan = pool.filter((i) => ids.includes(i))
        else if (d <= 90) {
          s.limits = mode === 'expand' ? [0] : []
          adopt()
        }
        if (s.day >= 3 && d <= 90) s.consent = evaluatePlan(d).key
        clock()(20000, 1)
      }
      results.push(s.cash)
      wins += +(s.end === 'Аренда продлена')
    }
    console.log(mode, Math.round(results.reduce((a, b) => a + b) / results.length), wins)
  }
}
