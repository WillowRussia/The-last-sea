let blockedFilm = null
function morningTimeline(part) {
  const ticks = Array.from(
    { length: 7 },
    (_, k) => '<span style="left:' + (k * 100) / 6 + '%">' + (10 + k) + ':00</span>',
  ).join('')
  const rows = [[0], [1, 2]]
    .map(
      (row) =>
        '<div class="lane">' +
        row
          .map((i) => {
            const [, start, end] = films[i]
            const selected = part.includes(i)
            const conflicts = part.filter((j) => !compatible([i, j]) && i !== j)
            const stripes = conflicts
              .map((j) => {
                const from = Math.max(start, films[j][1]),
                  to = Math.min(end, films[j][2])
                return (
                  '<i style="left:' +
                  ((from - start) * 100) / (end - start) +
                  '%;width:' +
                  ((to - from) * 100) / (end - start) +
                  '%"></i>'
                )
              })
              .join('')
            const action = selected ? '−' : conflicts.length ? '×' : '+'
            return (
              '<button data-a="film ' +
              i +
              '" aria-pressed="' +
              selected +
              '" aria-label="' +
              (selected ? 'Убрать ' : conflicts.length ? 'Почему пересечение · ' : 'Добавить ') +
              label(i) +
              '" class="' +
              (selected ? 'chosen' : conflicts.length ? 'busy' : 'free') +
              '" style="grid-column:' +
              (start - 9) +
              ' / ' +
              (end - 9) +
              '">' +
              stripes +
              '<span>' +
              action +
              ' ' +
              title(i) +
              ' · ' +
              demand(i, 2) +
              ' чел.</span></button>'
            )
          })
          .join('') +
        '</div>',
    )
    .join('')
  let note = 'Один зал. Нажмите «+», чтобы добавить показ, или «−», чтобы снять.'
  if (part.includes(0))
    note = '«Орбита» занимает зал с 10:00 до 16:00. Чтобы поставить короткие фильмы, снимите её.'
  else if (part.length === 2)
    note =
      'В 13:00 «Маяк» заканчивается и начинаются «Еноты». Они совместимы. «Орбита» заняла бы оба интервала.'
  else if (part.length)
    note =
      'Штриховка показывает, где «Орбита» пересекается с фильмом «' +
      title(part[0]) +
      '». Остальные три часа свободны.'
  if (blockedFilm !== null) {
    const [, a, b] = films[blockedFilm]
    const clashes = part.filter((j) => j !== blockedFilm && !compatible([j, blockedFilm]))
    if (clashes.length)
      note =
        '«' +
        title(blockedFilm) +
        '» поставить нельзя. Зал уже занят · ' +
        clashes
          .sort((x, y) => films[x][1] - films[y][1])
          .map(
            (j) =>
              '«' +
              title(j) +
              '» с ' +
              Math.max(a, films[j][1]) +
              ':00 до ' +
              Math.min(b, films[j][2]) +
              ':00',
          )
          .join(', ') +
        '. Снимите занятые показы кнопкой «−».'
  }
  return (
    '<div class="morning"><div class="ticks">' +
    ticks +
    '</div>' +
    rows +
    '</div><small>− В афише　 + Добавить　 × Пересечение</small><p role="status">' +
    note +
    '</p>'
  )
}
// The first two days use the actual campaign, including sales and expenses.
function welcome() {
  fresh()
  s.lesson = 'intro'
  speed = 0
}
function lessonView() {
  const stage = s.lesson
  const primary = (id, label) => btn(id, label, true)
  let body = ''
  if (stage === 'intro') {
    body =
      '<h2>Откройте кинотеатр</h2><p>Я Анна, ваш администратор. У нас один зал и 5 000 ₽. За 90 дней нужно заработать на продление аренды.</p><p>Сегодня в программе «Орбита» и «Дубль». Зрители сами купят билеты. Ваша первая задача — сделать завтрашнее утро прибыльнее.</p>' +
      primary('doors', 'Открыть двери →')
  } else if (stage === 'sales') {
    body =
      '<h2>Билеты продаются</h2><p>Красные фигурки идут в кассу. Каждый билет приносит 50 ₽.</p><b>Продано ' +
      s.sales +
      ' · получено ' +
      s.sales * 50 +
      ' ₽</b><p>Когда начнётся фильм, время остановится.</p>'
  } else if (stage === 'edit') {
    const part = prefix(s.plan, 16),
      amount = sum(part)
    body =
      '<h2>Завтра с 10 до 16</h2><p>Сегодня продано ' +
      s.sales +
      ' бил. × 50 ₽ − 140 ₽ за показ = ' +
      (s.cash - 5000) +
      ' ₽. Попробуйте превысить прогноз «Орбиты» в 560 ₽.</p>' +
      morningTimeline(part) +
      '<p>Прогноз за утро <b>' +
      amount +
      ' ₽ (' +
      signed(amount - 560) +
      ' ₽)</b><br><small>За каждый показ платим 140 ₽. Вечером остаётся «Дубль».</small></p>' +
      btn('runplan', 'Проверить мою афишу →', true, !part.length)
  } else if (stage === 'watch') {
    body =
      '<h2>Кинотеатр работает · 4×</h2><p>' +
      (s.day === 1
        ? 'Заканчиваем сегодняшний день. Завтра заработает ваша афиша.'
        : 'Ваша афиша в действии. ' + s.shows.map((f) => title(f.i) + ' · ' + f.sold + ' бил.').join(', ')) +
      '</p><p>После второго дня сравним кассу за оба дня.</p>'
  } else {
    const [today, yesterday] = s.reports
    const gain = today.base - yesterday.base
    body =
      '<h2>Итоги вашей афиши</h2><p>День 1 · ' +
      signed(yesterday.net) +
      ' ₽<br>День 2 · <b>' +
      signed(today.net) +
      ' ₽</b> после аренды</p><p>' +
      (gain > 0
        ? 'Два коротких фильма дали прогноз на ' + gain + ' ₽ выше.'
        : gain === 0
          ? 'Вы сохранили прежнюю афишу. Два коротких фильма вместе могли принести на 210 ₽ больше.'
          : 'Часть утра пустовала. Сочетание «Маяка» и «Енотов» даёт 770 ₽ по прогнозу.') +
      ' По факту разница за день составила ' +
      signed(today.net - yesterday.net) +
      ' ₽. На неё также повлияло число пришедших зрителей.</p><p>Теперь вы управляете кинотеатром. В афише нажмите «Время», чтобы перенести сеанс. В разделе «Реклама» задайте общие лимиты. Ваш брат Лев владеет 49,9% кинотеатра и проверяет завтрашнюю афишу по Беллману. При большом отставании он остановит игру перед закрытием.</p>' +
      primary('own', 'Открыть афишу на день 4')
  }
  return '<small>АННА · ПЕРВЫЕ ДВА ДНЯ</small>' + body + '<hr>' + btn('skip', 'Играть самостоятельно')
}
function guideAction(a, i) {
  if (a === 'skip' || a === 'own') {
    delete s.lesson
    speed = 0
    save()
    show(a === 'own' ? 1 : -1)
    return
  }
  if (a === 'doors' && s.lesson === 'intro') {
    s.lesson = 'sales'
    speed = 1
  }
  if (a === 'film' && s.lesson === 'edit' && [0, 1, 2].includes(i)) {
    blockedFilm = null
    if (s.plan.includes(i)) s.plan = s.plan.filter((j) => j !== i)
    else if (compatible([...s.plan, i])) s.plan.push(i)
    else blockedFilm = i
  }
  if (a === 'runplan' && s.lesson === 'edit' && prefix(s.plan, 16).length) {
    s.lesson = 'watch'
    speed = 4
  }
  if (a === 'resume' && ['sales', 'watch'].includes(s.lesson)) speed = s.lesson === 'watch' ? 4 : 1
  if (a === 'pause') speed = 0
  last = performance.now()
  save()
  render()
}
function renderGuide() {
  panel.hidden = false
  anna.hidden = true
  const body = lessonView()
  if (panel.dataset.v !== body) panel.innerHTML = panel.dataset.v = body
  const moving = ['sales', 'watch'].includes(s.lesson)
  const controls =
    '<div>' +
    (speed ? 'Время идёт' : 'Ⅱ Пауза') +
    '</div>' +
    (moving
      ? btn(speed ? 'pause' : 'resume', speed ? 'Пауза' : '▶ Продолжить', !speed)
      : '<small>Время остановлено. Вы можете спокойно выбрать действие.</small>')
  if (nav.dataset.v !== controls) nav.innerHTML = nav.dataset.v = controls
}
