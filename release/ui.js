const tabs = ['Кинотеатр', 'Афиша', 'Лицензии', 'Реклама', 'Развитие', 'Отчёты', 'Район', 'Задания']
const btn = (a, t, on = false, off = false) =>
  '<button data-a="' +
  a +
  '" class="' +
  (on ? 'on' : '') +
  '" ' +
  (off ? 'disabled' : '') +
  '>' +
  t +
  '</button>'
const title = (i) => films[i][0].split(' ·')[0],
  label = (i) => title(i) + ' ' + films[i][1] + '–' + films[i][2]
const list = (a, fn) => a.map(fn).join(''),
  sum = (a) => a.reduce((n, i) => n + adjusted(i), 0)
let tab = -1,
  speed = 1,
  msg = '',
  last = performance.now(),
  advance = clock(),
  storage = true
const params = new URLSearchParams(location.search)
const training = params.has('learn')
const demo = [15, 30, 31, 61].includes(+params.get('demo')) ? +params.get('demo') : 0
const key = demo
  ? 'release-demo-' + demo
  : training
    ? 'cinemaRelease-practice'
    : params.has('test')
      ? 'cinemaRelease-test'
      : 'cinemaRelease'
try {
  const data = training || demo ? null : localStorage.getItem(key)
  if (demo) {
    fresh()
    s.openings = [1, 31, 61].filter((x) => x <= demo)
    s.day = demo === 30 ? 30 : demo - 1
    s.cash = 20000
    s.until = films.map(() => demo + 5)
    openDay()
    speed = 0
    tab = demo === 30 ? 4 : 1
    s.saved = [
      { h: 16, ids: [1, 2] },
      { h: 16, ids: [0] },
    ]
    msg =
      demo === 30
        ? 'У вас 20 000 ₽. Постройте зал, добавьте одновременный сеанс в афишу и нажмите «Играть».'
        : demo === 15
          ? 'Сравните утро до 16:00. В рекламе выберите «Орбиту», увеличьте сети и вернитесь к афише.'
          : 'Добавьте пересекающиеся показы. Игра распределит их по залам.'
  } else if (data) {
    restore(data)
    speed = 0
  } else if (params.has('test')) fresh()
  else welcome()
} catch {
  welcome()
  storage = false
}
function save() {
  try {
    localStorage.setItem(key, encode())
  } catch {
    storage = false
  }
}
function show(i) {
  if (!s.lesson) {
    if (i === 5 && s.reports.length) s.actions.report = true
    if (i === 6) s.actions.area = true
    if (i >= 0 && i !== tab && !s.end && !s.actions['tab' + i]) {
      s.actions['tab' + i] = true
      speed = 0
    }
  }
  tab = i
  msg = ''
  panel.scrollTop = 0
  render()
}
const queue = () => s.people.filter((p) => p.state === 'queue').length
function cinema() {
  return (
    'Строительство доступно в «Развитии» с 30-го и 60-го дня. Каждый новый зал добавляет 1 500 ₽ аренды в день.<p>Очередь ' +
    queue() +
    ' · вышли после фильма ' +
    s.visits +
    '<p>Сегодня</p>' +
    list(
      s.shows,
      (f) =>
        'Зал ' +
        f.room +
        ' · ' +
        label(f.i) +
        ' · ' +
        f.sold +
        '/' +
        f.seats +
        ' · ' +
        (s.tick >= f.b ? 'завершён' : s.tick >= f.a ? 'в зале' : 'продажа') +
        '<meter max="' +
        f.seats +
        '" value="' +
        f.sold +
        '"></meter>',
    ) +
    '<p>Завтра · билет</p>' +
    list([35, 50, 65, 80], (p) => btn('price ' + p, p + ' ₽', s.price === p)) +
    '<p>' +
    btn('tab 1', 'Править афишу') +
    btn('tab 2', 'Прокат') +
    btn('tab 4', 'Улучшения') +
    '</p>' +
    feedback()
  )
}
function feedback() {
  return (
    '<b>Отзывы</b><p>' +
    (s.shows.some((f) => f.count > f.seats)
      ? '«Мне не хватило места!»'
      : s.shows[0]?.price >= 65
        ? '«С семьёй слишком дорого».'
        : !s.shows.some((f) => f.a >= 225)
          ? '«После работы нет показов».'
          : s.shows.length < 3
            ? '«Хочется больше выбора».'
            : '«Загляну ещё!»') +
    '</p>'
  )
}
let boundary = 16
const namesOf = (a) => a.map(title).join(' + ') || 'пусто'
const signed = (n) => (n > 0 ? '+' + n : String(n))
function board() {
  const a = s.plan,
    d = s.day + 1,
    part = prefix(a, boundary)
  const options = available(d).sort((i, j) => films[i][1] - films[j][1])
  const assigned = rooms(a, d)
  const bar = (i) =>
    '<span style="left:' +
    (films[i][1] - 8) * 6.25 +
    '%;width:' +
    (films[i][2] - films[i][1]) * 6.25 +
    '%">' +
    title(i) +
    '</span>'
  return (
    (demo ? '<small>Демонстрация · отдельная партия</small><br>' : '') +
    '<b>Завтра, день ' +
    d +
    ' · ' +
    groups[crowd(d)] +
    '</b><br>' +
    events[eventAt(d)] +
    ' · билет ' +
    s.price +
    ' ₽ · показ ' +
    fee(d) +
    ' ₽<p>Завтра залов: ' +
    halls(d) +
    ' · аренда ' +
    rent(d) +
    ' ₽</p><div class=hours>08 <span>12</span><span>16</span><span>20</span>24</div>' +
    Array.from(
      { length: halls(d) },
      (_, k) =>
        '<div class=track>' +
        list(
          a.filter((i) => assigned[i] === k + 1),
          bar,
        ) +
        '<i style="left:' +
        (boundary - 8) * 6.25 +
        '%"></i></div>',
    ).join('') +
    '<small>Повтор до конца прав · нажмите фильм, чтобы добавить или снять</small><div class=cards>' +
    list(options, (i) =>
      btn(
        'film ' + i,
        (a.includes(i) ? '− ' : '+ ') + label(i) + '<br>' + demand(i, d) + ' чел. · ' + adjusted(i, d) + ' ₽',
        a.includes(i),
      ),
    ) +
    '</div>' +
    btn('tab 2', '+ Прокат') +
    btn('tab 3', 'Реклама') +
    btn('clear', 'Снять всё') +
    (s.q ? btn('tab 3', title(s.q.i) + ' · охват +' + round(impact(s.q).reach)) : '') +
    '<p>Прогноз после аренды и рекламы <b>' +
    signed(sum(a) - rent(d)) +
    ' ₽</b></p><hr><b>Сравнить варианты до выбранного часа</b><br>' +
    list(
      [...new Set(options.map((i) => films[i][2]))].sort((a, b) => a - b),
      (h) => btn('until ' + h, h + ':00', boundary === h),
    ) +
    '<p>' +
    namesOf(part) +
    ' · ' +
    sum(part) +
    ' ₽ до аренды, с учётом рекламы</p>' +
    btn('keep', 'Запомнить до ' + boundary + ':00', false, !part.length) +
    btn('wipe', 'Снять эту часть', false, !part.length) +
    '<p><small>Анна · Меняйте утро. Вечер сохранится.</small></p>' +
    list(s.saved, (x, j) => {
      const h = x.h,
        ids = x.ids,
        diff = sum(ids) - sum(prefix(a, h))
      return (
        '<div>' +
        btn('load ' + j, 'До ' + h + ' · ' + namesOf(ids) + ' · ' + sum(ids) + ' ₽ (' + signed(diff) + ')') +
        btn('drop ' + j, '×') +
        '</div>'
      )
    })
  )
}
function licenses() {
  return (
    'Права на 7 дней с завтрашнего дня · ' +
    license() +
    ' ₽' +
    list(
      catalog(),
      (i) =>
        '<p>' +
        films[i][0] +
        ' · ' +
        films[i][1] +
        '–' +
        films[i][2] +
        '<br>' +
        btn(
          'renew ' + i,
          s.until[i] > s.day ? 'Продлить · до дня ' + s.until[i] : 'Купить',
          false,
          s.until[i] > s.day + 7 || s.cash < license(),
        ) +
        ' спрос ' +
        demand(i, s.day + 1) +
        ' чел.</p>',
    ) +
    btn('tab 1', 'К афише')
  )
}
const round = (x) => Math.round(x * 100) / 100
function ads() {
  const q = s.q
  let html =
    'Каналов завтра: ' +
    (1 + season(s.day + 1)) +
    '. Выберите показ. При смене цели или цены заказ сбросится.<p>' +
    list(s.plan, (i) =>
      btn('target ' + i, label(i) + ' · свободно ' + (cap() - demand(i, s.day + 1)), q?.i === i),
    ) +
    '</p>'
  if (!q) return html + (s.plan.length ? 'Выберите фильм.' : btn('tab 1', 'Сначала добавьте показ'))
  const a = amounts(q),
    names = [...media.slice(0, q.rates.length), 'Бюджет ₽', 'Часы', 'Зоны', 'Места']
  return (
    html +
    list(q.rates, (r, j) => media[j] + ' · ' + prices[j] + ' ₽ / ' + hours[j] + ' ч / ' + r + ' чел.<br>') +
    '<p>Изменение вклада в афише <b>' +
    signed(bonus(q.i, s.day + 1)) +
    ' ₽</b></p>' +
    btn('tab 1', 'Сравнить афишу') +
    '<p>Заказ · ' +
    impact(q).cost +
    ' ₽ · охват +' +
    round(impact(q).reach) +
    '</p>' +
    '<div class=cards>' +
    list(
      a,
      (x, i) =>
        '<div>' + names[i] + ' <b>' + round(x) + '</b> ' + (x < 1e-6 && i > 1 ? '· предел' : '') + '</div>',
    ) +
    '</div>' +
    '<p>Анна · Увеличьте охват или освободите ресурс. Ходов ' +
    (4 - s.moves) +
    '</p>' +
    list(names, (name, j) => {
      const next = move(q, j)
      if (!next) return ''
      const changes = amounts(next)
        .map((v, k) => round(v - a[k]))
        .map((v, k) => (v ? names[k] + (v > 0 ? ' +' : ' ') + v : ''))
        .filter(Boolean)
      return btn(
        'pivot ' + j,
        '↑ ' + name + ' · ' + (changes.join(' / ') || 'смена ограничения'),
        false,
        s.moves >= 4,
      )
    }) +
    btn('cancel', 'Отменить заказ')
  )
}
function audit(r) {
  if (!r) return 'После закрытия здесь появится разбор дня.'
  const a = r.review,
    ad = a?.ad,
    g = a?.change
  const constraints = ['деньги', 'часы', 'зоны', 'места']
  let out = '<p><b>День ' + r.day + ' · ' + signed(r.net) + ' ₽</b> · ' + r.sold + ' бил.</p>'
  if (!a) return out
  out +=
    'Поступления ' +
    (r.net + r.expenses) +
    ' ₽ · расходы ' +
    r.expenses +
    ' ₽<hr><b>Афиша · ' +
    r.base +
    ' из ' +
    r.ref +
    ' ₽</b><p>' +
    namesOf(a.plan) +
    '</p>'
  if (g && r.ref > r.base) {
    out +=
      'До ' +
      g.h +
      ':00 вместо «' +
      namesOf(g.chosen) +
      '» можно было поставить «' +
      namesOf(g.alt) +
      '» и получить ещё ' +
      g.gap +
      ' ₽ за день.'
  } else out += 'Вы собрали лучший прогноз при этих правах и цене.'
  out +=
    '<details><summary>Как сравнивал Беллман</summary>Для каждого фильма сравниваем два пути. Оставить прежнюю афишу или присоединить фильм к лучшему варианту до его начала. Вчера лучший набор был ' +
    a.optimal.map((i) => title(i) + ' (' + a.weights[i] + ' ₽)').join(' + ') +
    '. Учитываем заказ только если фильм остался в афише. Аренду не вычитаем.</details><hr>'
  if (ad) {
    const tight = ad.rest.map((v, k) => (v < 1e-6 ? constraints[k] : '')).filter(Boolean)
    out +=
      '<b>Продвижение · ' +
      title(ad.i) +
      '</b><br>' +
      ad.channels.map((v, k) => media[k] + ' ' + round(v)).join(' · ') +
      ' · потрачено ' +
      ad.cost +
      ' ₽. Ограничили ' +
      tight.join(', ') +
      '.<p>Прогноз ' +
      r.ads +
      ' ₽ · предел ' +
      r.limit +
      ' ₽ · эффект ' +
      signed(r.actual) +
      ' ₽.</p>' +
      (ad.extra < ad.reach
        ? 'Спрос вырос, часть охвата упёрлась в места. '
        : r.limit > r.ads
          ? 'Другой обмен ресурсов мог дать ещё ' + (r.limit - r.ads) + ' ₽. '
          : 'План достиг расчётного предела. ') +
      '<details><summary>Как оценивали рекламу</summary>Симплекс-переход увеличивает выбранный ресурс до первой границы. Предел вычислен по вершинам для того же фильма. Эффект сравнивает продажи с тем же спросом без заказа за вычетом расходов на рекламу. Услуги оценены на момент открытия.</details>'
  } else out += 'Рекламу не заказывали.'
  return (
    out +
    '<p>Спрос, аншлаги и округление · ' +
    signed(r.noise) +
    ' зр. к прогнозу.</p>' +
    (r.net < 0
      ? r.ref < r.review.rent
        ? 'Даже лучшая афиша по текущей цене без рекламы не окупала аренду. Проверьте стоимость билета и репертуар.'
        : r.review.invest > -r.net
          ? 'Минус дня связан с покупками прав и улучшений на ' + r.review.invest + ' ₽.'
          : 'Расходы превысили поступления. Сверьте покупки и аренду в журнале.'
      : '')
  )
}
let reportDay = 0
function reports() {
  const r = s.reports.find((x) => x.day === reportDay) || s.reports[0]
  return (
    (s.end
      ? '<h3>' +
        s.end +
        '</h3>Касса ' +
        s.cash +
        ' / 100 000 ₽ · репутация ' +
        s.rep +
        ' / 60 · улучшения ' +
        s.up.length +
        ' / 2<br>'
      : '') +
    list(s.reports.slice(0, 7), (x) => btn('report ' + x.day, x.day, x === r)) +
    audit(r) +
    '<details><summary>Журнал дня</summary>' +
    list(
      s.log.filter((x) => x[0] === (r?.day || s.day)),
      (x) => x[2] + ' ' + signed(x[3]) + ' ₽<br>',
    ) +
    '</details><p>Репутация +1 от 22 билетов, −1 ниже 12.</p>' +
    btn('new', 'Новая партия')
  )
}
function area() {
  return (
    'Спрос на ближайшие дни' +
    list(
      [1, 2, 3, 4, 5, 6].filter((n) => s.day + n <= 90),
      (n) =>
        '<p><b>День ' +
        (s.day + n) +
        '</b> · ' +
        groups[crowd(s.day + n)] +
        '<br>' +
        events[eventAt(s.day + n)] +
        '</p>',
    ) +
    btn('tab 1', 'Изменить афишу')
  )
}
function render() {
  const mins = Math.floor(s.tick * 2.4)
  hud.innerHTML =
    '<strong>ПОСЛЕДНИЙ СЕАНС</strong> М' +
    Math.ceil(s.day / 30) +
    ' · день ' +
    s.day +
    '/90 · ' +
    (8 + Math.floor(mins / 60)) +
    ':' +
    String(mins % 60).padStart(2, '0') +
    ' <b>' +
    s.cash +
    ' ₽</b> ★ ' +
    s.rep +
    '/60 · ' +
    s.sales +
    ' бил. <span>Билет ' +
    (s.shows[0]?.price ?? s.price) +
    ' ₽ · показ ' +
    (s.shows[0]?.cost ?? fee(s.day)) +
    ' ₽ · ' +
    (s.shows[0]?.seats ?? cap()) +
    ' мест в зале · залов ' +
    halls(s.day) +
    '</span><small>Цель 100 000 ₽ · ★60 · ремонт ' +
    s.up.length +
    '/2</small>'
  if (s.lesson) return renderGuide()
  checkAwards()
  anna.hidden = false
  anna.innerHTML =
    '<b>' +
    (demo ? 'Демо · ' : '') +
    events[eventAt(s.day)] +
    '</b> · в очереди ' +
    queue() +
    '<br>Анна · ' +
    (!storage
      ? 'Сохранение недоступно'
      : s.end ||
        (!s.plan.length
          ? 'Завтра пусто! Купите права и добавьте показы.'
          : s.shows.some((f) => s.until[f.i] === s.day) || s.plan.some((i) => s.until[i] <= s.day + 1)
            ? 'Пора продлить лицензии.'
            : s.day === 1
              ? s.sales
                ? 'Откройте афишу и сравните варианты до 16:00. Пробел — пауза.'
                : 'Красные фигурки идут за билетами. Нажмите на кинотеатр.'
              : s.day === 2
                ? 'Вчерашняя афиша · резерв ' +
                  (s.reports[0].ref - s.reports[0].base) +
                  ' ₽. Разбор в отчётах.'
                : s.day === 3
                  ? 'На щите можно привлечь зрителей на один показ.'
                  : s.day === 4
                    ? 'Буфет приносит доход с каждого билета.'
                    : 'Завтра ' +
                      groups[crowd(s.day + 1)] +
                      ' · ' +
                      s.plan.map(title).join(', ') +
                      ' · аренда ' +
                      rent(s.day + 1) +
                      ' ₽'))
  if (!speed && !s.end)
    anna.innerHTML = '<b>Ⅱ Пауза</b> · Настройте завтрашний день и нажмите «▶ Играть».<br>' + anna.innerHTML
  anna.innerHTML += coach()
  const navText =
    '<div>' +
    list([0, 0.5, 1, 2, 4, ...(key.endsWith('test') ? [40] : [])], (x) =>
      btn('speed ' + x, x === 1 ? '▶ Играть' : x ? x + '×' : 'Ⅱ Пауза', speed === x),
    ) +
    '</div><div>' +
    list(tabs, (t, i) => btn('tab ' + i, t, i === tab)) +
    (training || demo ? btn('return', 'Моя партия') : btn('learn', 'Как играть?')) +
    '</div>'
  if (nav.dataset.v !== navText) {
    nav.innerHTML = nav.dataset.v = navText
  }
  panel.hidden = tab < 0
  if (tab < 0) return
  const content =
    btn('close', '×') +
    '<h3>' +
    tabs[tab] +
    '</h3>' +
    instruction(tab) +
    (msg ? '<p><b>' + msg + '</b></p>' : '') +
    [
      cinema,
      board,
      licenses,
      ads,
      () =>
        expansion() +
        'Зал изменится завтра. Услуги доступны сразу.' +
        list(
          upgrades,
          ([name, cost], i) =>
            '<p>' +
            btn('buy ' + i, name + ' · ' + (has(i) ? '✓' : cost + ' ₽'), false, !!has(i) || s.cash < cost) +
            '</p>',
        ),
      reports,
      area,
      tasks,
    ][tab]()
  if (panel.dataset.v !== content) {
    const detail = [...panel.querySelectorAll('details')].map((d) => d.open)
    panel.innerHTML = panel.dataset.v = content
    panel.querySelectorAll('details').forEach((el, k) => (el.open = !!detail[k]))
  }
}
document.onclick = (e) => {
  const button = e.target.closest('button[data-a]')
  if (!button) return
  const [a, v] = button.dataset.a.split(' '),
    i = +v
  msg = ''
  if (a === 'learn' || a === 'return') {
    save()
    location.href = a === 'learn' ? '?learn=1' : '?v=32'
    return
  }
  if (a === 'sound') return toggleAudio(button)
  if (s.lesson) return guideAction(a, i)
  if (a === 'zoom') scaleMap(i)
  if (a === 'tab') {
    reportDay = 0
    return show(i)
  }
  if (a === 'close') return show(-1)
  if (a === 'new' && confirm('Начать заново? Текущая партия будет заменена.')) {
    lastSale = 0
    untilTime = 0
    welcome()
    boundary = 16
    reportDay = 0
    advance = clock()
    last = performance.now()
    show(-1)
  }
  if (a === 'report') {
    reportDay = i
    render()
    return
  }
  if (s.end) return
  if (a === 'speed') {
    last = performance.now()
    speed = i
  }
  if (a === 'price' && s.price !== i) {
    s.actions.price = true
    s.price = i
    if (s.q) msg = 'Цена изменилась. Рекламный заказ снят.'
    s.q = null
  }
  if (a === 'build' && construct()) {
    msg =
      'Зал оплачен. Откройте афишу, добавьте параллельный показ и запустите время.' + btn('tab 1', 'К афише')
    chime([196, 294, 392, 587], 0.07, 0.23, 0.13)
  }
  if (a === 'buy') {
    if (s.q) msg = 'Условия изменились. Обновите рекламный заказ.'
    buy(i)
    chime([196, 294, 392])
  }
  if (a === 'renew') {
    renew(i)
    s.actions.renew = true
    msg = 'Права на «' + title(i) + '» до дня ' + s.until[i] + '. Добавьте показ в афишу.'
  }
  if (a === 'until') boundary = i
  if (a === 'keep') {
    const part = prefix(s.plan, boundary)
    if (
      !s.saved.some(
        (x) => x.h === boundary && x.ids.length === part.length && x.ids.every((k) => part.includes(k)),
      )
    )
      s.saved.unshift({ h: boundary, ids: part })
    msg = 'Сохранено. Теперь можно заменить эту часть, не меняя вечер.'
  }
  if (a === 'wipe') s.plan = s.plan.filter((j) => films[j][2] > boundary)
  if (a === 'drop') s.saved.splice(i, 1)
  if (a === 'clear') s.plan = []
  if (a === 'load') {
    boundary = s.saved[i].h
    const next = splicePlan(s.plan, s.saved[i].ids, boundary)
    if (!next) msg = 'Поздний сеанс пересекает границу. Снимите его вручную.'
    else if (s.saved[i].ids.every((j) => available(s.day + 1).includes(j))) s.plan = next
    else msg = 'Сначала продлите права'
  }
  if (a === 'film') {
    if (s.plan.includes(i)) s.plan = s.plan.filter((j) => j !== i)
    else if (compatible([...s.plan, i])) s.plan.push(i)
    else msg = 'Все залы заняты в этот интервал. Снимите пересекающийся показ.'
  }
  if (a === 'target' && s.q?.i !== i) {
    s.q = quote(i)
    msg = 'Сравните отклик и затраты. Выберите канал со стрелкой ↑. Заказ спишется завтра.'
  }
  if (s.q && (a === 'cancel' || !s.plan.includes(s.q.i))) {
    s.q = null
    msg = 'Рекламный заказ снят.'
  }
  if (a === 'pivot' && s.moves < 4 && s.q) {
    const next = move(s.q, i)
    if (next) {
      next.turns = (s.q.turns || 0) + 1
      s.actions.pivot = true
      if (next.turns >= 2) s.actions.exchange = true
      s.q = next
      s.moves++
      const limits = amounts(next)
        .slice(s.q.rates.length)
        .map((v, k) => (v < 1e-6 ? ['бюджет', 'часы', 'зоны', 'места'][k] : ''))
        .filter(Boolean)
      msg = 'Предел · ' + limits.join(', ') + '.'
    }
  }
  save()
  render()
}
document.onkeydown = (e) => {
  if (s.lesson) {
    if (e.code === 'Space' && !e.repeat && e.target === document.body) guideAction(speed ? 'pause' : 'resume')
    return
  }
  if (e.key === 'Escape') show(-1)
  if (e.code === 'Space' && !e.repeat && !s.end && e.target.tagName !== 'SUMMARY') {
    e.preventDefault()
    last = performance.now()
    speed = speed ? 0 : 1
    render()
  }
}
document.onvisibilitychange = () => {
  last = performance.now()
  if (document.hidden) {
    speed = 0
    save()
  }
}
window.onpagehide = save
let update = 0,
  stored = 0
function frame(now) {
  const ended = s.end,
    d = s.day
  if (!document.hidden) {
    const limit =
      s.lesson === 'sales' ? 50 - s.tick : s.lesson === 'watch' ? (3 - s.day) * 400 - s.tick : Infinity
    advance(Math.min(Math.max(0, now - last), (limit * 50) / (speed || 1)), speed)
    if ((s.lesson === 'sales' && s.tick >= 50) || (s.lesson === 'watch' && s.day >= 3)) {
      speed = 0
      s.lesson = s.day === 3 ? 'result' : 'edit'
      save()
      render()
    }
  }
  last = now
  soundtrack(now)
  if (s.day !== d && !s.lesson && !demo && !s.end && !s.plan.length && !s.actions.empty) {
    s.actions.empty = true
    speed = 0
    show(2)
    msg = 'Завтра нет сеансов. Продлите права и добавьте показы в афишу.'
    render()
  }
  if (s.day !== d) {
    if (s.plan.length) msg = ''
    if (s.day % 3 === 1) chime([392, 523])
  }
  if (s.day !== d && [30, 60].includes(s.day)) {
    speed = 0
    show(4)
    msg = 'Можно построить дополнительный зал. Новые фильмы и каналы доступны даже без строительства.'
    render()
    save()
  }
  if (!ended && s.end) {
    speed = 0
    show(5)
    save()
  }
  if (now - update > 150 || s.day !== d) {
    render()
    update = now
  }
  if (now - stored > 3000 && speed) {
    save()
    stored = now
  }
  draw(0)
  requestAnimationFrame(frame)
}
render()
requestAnimationFrame(frame)
