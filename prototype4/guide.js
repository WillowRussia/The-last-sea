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
    const original = part.includes(0)
    const help = original
      ? 'Сейчас «Орбита» занимает все шесть часов. Нажмите на неё, чтобы освободить зал.'
      : !part.length
        ? 'Зал свободен. Добавьте фильм кнопкой «+».'
        : part.length === 1
          ? 'Осталось три свободных часа. Какой ещё фильм поместится?'
          : 'Оба фильма поместились. Два показа стоят дороже, зато билетов можно продать больше.'
    body =
      '<h2>Завтра с 10 до 16</h2><p>Сегодня продано ' +
      s.sales +
      ' бил. × 50 ₽ − 140 ₽ за показ = ' +
      (s.cash - 5000) +
      ' ₽. Попробуйте превысить прогноз «Орбиты» в 560 ₽.</p><p>' +
      help +
      '</p>' +
      '<div class=slots>' +
      [10, 13]
        .map(
          (h) =>
            '<div>' + h + ':00 – ' + (h + 3) + ':00<br><b>' + (titleAt(h) || 'Свободно') + '</b></div>',
        )
        .join('') +
      '</div>' +
      list([0, 1, 2], (i) =>
        btn(
          'film ' + i,
          (part.includes(i) ? '− Убрать · ' : '+ ') + label(i) + ' · ' + demand(i, 2) + ' чел.',
          part.includes(i),
          !part.includes(i) && !compatible([...part, i]),
        ),
      ) +
      '<p>Прогноз за утро <b>' +
      amount +
      ' ₽ (' +
      signed(amount - 560) +
      ' ₽)</b><br><small>За каждый показ платим 140 ₽. Вечером остаётся «Дубль».</small></p>' +
      btn('runplan', 'Проверить мою афишу →', true, !part.length)
    function titleAt(h) {
      const id = part.find((i) => films[i][1] <= h && films[i][2] > h)
      return id === undefined ? '' : title(id)
    }
  } else if (stage === 'watch') {
    body =
      '<h2>Кинотеатр работает · 4×</h2><p>' +
      (s.day === 1
        ? 'Заканчиваем сегодняшний день. Завтра заработает ваша афиша.'
        : 'Ваша афиша в действии. ' +
          s.shows.map((f) => title(f.i) + ' · ' + f.sold + ' бил.').join(', ')) +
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
      ' ₽. На неё также повлияло число пришедших зрителей.</p><p>Теперь вы управляете кинотеатром. На четвёртый день придёт киноклуб. Откройте афишу, посмотрите спрос и решите, что показать. Затем нажмите «▶ Играть».</p>' +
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
    if (s.plan.includes(i)) s.plan = s.plan.filter((j) => j !== i)
    else if (compatible([...s.plan, i])) s.plan.push(i)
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
