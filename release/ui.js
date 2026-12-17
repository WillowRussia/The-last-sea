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
  label = (i) => title(i) + ' ' + startOf(i) + '–' + endOf(i)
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
    s.limits = [0]
    s.cash = 20000
    s.until = films.map(() => demo + 5)
    openDay()
    if (demo !== 15) s.limits = []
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
          ? 'Сравните утро до 16:00. Задайте бюджет 42 ₽ в рекламе и вернитесь к афише.'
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
        title(f.i) +
        ' ' +
        (8 + f.a / 25) +
        '–' +
        (8 + f.b / 25) +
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
let editing = -1
function lineup(ids, times) {
  return (
    ids
      .slice()
      .sort((i, j) => times[i] - times[j])
      .map((i) => title(i) + ' ' + times[i] + '–' + (times[i] + lengthOf(i)))
      .join(', ') || 'нет показов'
  )
}
function explain(v) {
  const d = s.day + 1
  const moved = v.alt.ids.find(
    (i) =>
      s.plan.includes(i) &&
      startOf(i) !== v.alt.times[i] &&
      demand(i, d, s.price, v.alt.times[i]) > demand(i, d),
  )
  if (moved !== undefined)
    return (
      'Сдвинь «' +
      title(moved) +
      '» с ' +
      startOf(moved) +
      ':00 на ' +
      v.alt.times[moved] +
      ':00. Без рекламы придут ' +
      demand(moved, d, s.price, v.alt.times[moved]) +
      ' вместо ' +
      demand(moved, d) +
      '.'
    )
  const add = v.alt.ids.find((i) => !s.plan.includes(i))
  if (add !== undefined)
    return (
      'Поставь «' +
      title(add) +
      '» в ' +
      v.alt.times[add] +
      ':00. Прогноз без рекламы — ' +
      demand(add, d, s.price, v.alt.times[add]) +
      ' чел. Я уже проверил пересечения.'
    )
  return 'Если переставить сеансы, можно лучше использовать часы высокого спроса.'
}
function partner(v) {
  const issue = v.penalty && s.consent !== v.key
  return (
    '<div class="partner"><b>Лев · брат и совладелец 49,9%</b><p>' +
    (issue
      ? 'Не согласен. Теряем ' + v.gap + ' ₽. '
      : v.penalty
        ? 'Ты берёшь риск на себя. '
        : 'Я согласен. ') +
    'Твой прогноз ' +
    v.base +
    ' ₽, мой ' +
    v.total +
    ' ₽ до аренды.</p>' +
    (v.gap > 0
      ? '<p>' +
        explain(v) +
        '</p><p>' +
        lineup(v.alt.ids, v.alt.times) +
        '</p>' +
        btn('adopt', 'Принять афишу Льва · +' + v.gap + ' ₽', true)
      : 'Лучше при текущих условиях не нашёл.') +
    (issue ? btn('insist', 'Оставить свою · −' + v.penalty + ' ₽') : '') +
    (s.debate && !issue ? btn('resumeDay', 'Закрыть день', true) : '') +
    '<details><summary>Как договориться?</summary>С 4-го дня я останавливаю закрытие, если разница больше 150 ₽ и 20% моего прогноза. Исправь время, рекламу или состав. Если настаиваешь, при открытии спишем четверть разницы, до 300 ₽. По Беллману я сравниваю все часы и доступные фильмы при текущем распределении рекламы, затем пересчитываю рекламу для своей афиши.</details></div>'
  )
}
function optionsFor(i, d) {
  const selected = s.plan.includes(i)
  const slots = Array.from({ length: 15 - lengthOf(i) }, (_, k) => 10 + k)
  const pick =
    editing === i
      ? '<div class="schedule">' +
        list(slots, (h) => {
          const prev = s.times[i]
          s.times[i] = h
          const ok = compatible(selected ? s.plan : [...s.plan, i], d)
          if (prev === undefined) delete s.times[i]
          else s.times[i] = prev
          return btn(
            'slot ' + (100 * i + h),
            h +
              '–' +
              (h + lengthOf(i)) +
              '<br>' +
              demand(i, d, s.price, h) +
              ' чел.' +
              (ok ? '' : ' · занято'),
            h === startOf(i) && selected,
            !ok,
          )
        }) +
        '</div>'
      : ''
  return (
    '<div class="slot">' +
    btn('film ' + i, (selected ? '− ' : '+ ') + label(i), selected) +
    btn('edit ' + i, 'Время · ' + lengthOf(i) + ' ч', editing === i) +
    '<br><small>' +
    demand(i, d) +
    ' чел. без рекламы · ' +
    adjusted(i, d) +
    ' ₽</small>' +
    pick +
    '</div>'
  )
}
function board() {
  if (s.day >= 90) return 'Последний день. Все сеансы уже назначены.'
  const d = s.day + 1,
    a = s.plan,
    v = evaluatePlan(d),
    assigned = rooms(a, d),
    part = prefix(a, boundary)
  return (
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
    ' ₽<br>Залов: ' +
    halls(d) +
    ' · аренда ' +
    rent(d) +
    ' ₽' +
    Array.from({ length: halls(d) }, (_, k) => {
      const row = a.filter((i) => assigned[i] === k + 1).sort((i, j) => startOf(i) - startOf(j))
      return (
        '<div class="room"><b>Зал ' + (k + 1) + '</b>' +
        '<div class=hours><span>08</span><span>12</span><span>16</span><span>20</span><span>24</span></div>' +
        '<div class=track>' +
        list(row, (i, n) =>
          '<span title="' + label(i) + '" style="left:' + (startOf(i) - 8) * 6.25 +
          '%;width:' + lengthOf(i) * 6.25 + '%">' + (n + 1) + '</span>',
        ) +
        '</div><div class="legend">' +
        (list(row, (i, n) => '<span><em>' + (n + 1) + '</em> ' + label(i) + '</span>') || 'Свободно') +
        '</div></div>'
      )
    }).join('') +
    '<b>После аренды и рекламы ' +
    signed(v.base - rent(d)) +
    ' ₽</b>' +
    (d >= 4 ? partner(v) : '<p>Лев проверяет расписание с 4-го дня.</p>') +
    btn('tab 3', 'Реклама · ' + v.ad.cost + ' ₽') +
    btn('tab 2', 'Лицензии') +
    btn('clear', 'Снять всё') +
    '<p>Нажмите «Время», чтобы выбрать час и сразу поставить фильм. «+» добавляет сеанс в предложенное время, «−» снимает его. Вечером растёт спрос на взрослые фильмы, днём на семейные.</p>' +
    list([...a, ...available(d).filter((i) => !a.includes(i))], (i) => optionsFor(i, d)) +
    '<hr><b>Сохранить часть афиши</b><br>' +
    list(
      [...new Set(a.map(endOf).concat(16))].sort((a, b) => a - b),
      (h) => btn('until ' + h, h + ':00', boundary === h),
    ) +
    '<p>' +
    namesOf(part) +
    ' · ' +
    sum(part) +
    ' ₽</p>' +
    btn('keep', 'Запомнить до ' + boundary + ':00', false, !part.length) +
    btn('wipe', 'Снять эту часть', false, !part.length) +
    list(
      s.saved,
      (x, j) =>
        '<p>' +
        btn(
          'load ' + j,
          'До ' +
            x.h +
            ' · ' +
            lineup(x.ids, x.times || Object.fromEntries(x.ids.map((i) => [i, films[i][1]]))),
        ) +
        btn('drop ' + j, '×') +
        '</p>',
    )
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
        lengthOf(i) +
        ' ч' +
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
function breakdown(ad) {
  return Object.entries(ad.by)
    .map(
      ([id, a]) =>
        '<p><b>' +
        title(+id) +
        '</b> · +' +
        round(a.reach) +
        ' зр. · ' +
        round(a.cost) +
        ' ₽<br>' +
        a.mix
          .map((x, j) => (x > 1e-6 ? media[j] + ' × ' + round(x) : ''))
          .filter(Boolean)
          .join(', ') +
        '</p>',
    )
    .join('')
}
function ads() {
  if (s.day >= 90) return 'Кампания завершается сегодня.'
  if (s.day < 2) return 'Продвижение доступно для показов с 3-го дня.'
  const ad = evaluatePlan(s.day + 1).ad
  return (
    '<b>Общая кампания на день ' +
    (s.day + 1) +
    '</b><p>Задайте пределы. Симплекс сам распределяет ресурсы между всеми показами, учитывая свободные места. Лимиты сохраняются. Списание при открытии.</p>' +
    list(['Бюджет, ₽', 'Часы', 'Зоны'], (name, k) => {
      const max = [112, 8 + 4 * has(6), 5 + 3 * has(7)][k]
      return (
        '<div class="slot">' +
        name +
        ' · ' +
        round(ad.used[k]) +
        ' из ' +
        ad.limits[k] +
        '<br>' +
        list(
          [
            ...new Set(
              [
                0,
                Math.floor(max / 2),
                max,
                ad.limits[k] - 1,
                ad.limits[k] + 1,
                ...(k ? [] : [42, 84]),
              ].filter((v) => v >= 0 && v <= max),
            ),
          ].sort((a, b) => a - b),
          (x) => btn('limit ' + (k * 1000 + x), x === max ? 'Макс. ' + x : String(x), x === ad.limits[k]),
        ) +
        '</div>'
      )
    }) +
    '<p><b>Расход ' +
    ad.cost +
    ' ₽ · прирост ' +
    signed(ad.gain) +
    ' ₽</b></p>' +
    btn('tab 1', 'К расписанию') +
    (s.plan.length ? breakdown(ad) : 'Сначала добавьте сеансы.') +
    '<hr>' +
    media
      .slice(0, ad.mix.length)
      .map((m, j) => m + ' · ' + prices[j] + ' ₽ / ' + hours[j] + ' ч · заказ ' + round(ad.mix[j]))
      .join('<br>') +
    '<p>Ноль означает, что выгоднее направить ресурс другому фильму или оставить его в запасе.</p>'
  )
}
function audit(r) {
  if (!r) return 'После закрытия здесь появится разбор дня.'
  const a = r.review
  let out =
    '<p><b>День ' +
    r.day +
    ' · ' +
    signed(r.net) +
    ' ₽</b> · ' +
    r.sold +
    ' бил.</p>Поступления ' +
    (r.net + r.expenses) +
    ' ₽ · расходы ' +
    r.expenses +
    ' ₽'
  if (!a?.times) return out
  return (
    out +
    '<hr>Ваша афиша · ' +
    r.base +
    ' ₽<p>' +
    lineup(a.plan, a.times) +
    '</p><b>Лев · ' +
    r.ref +
    ' ₽</b><p>' +
    lineup(a.optimal, a.altTimes) +
    '</p>Компенсация за риск ' +
    a.penalty +
    ' ₽<hr>Реклама · расход ' +
    a.ad.cost +
    ' ₽, прогноз ' +
    signed(r.ads) +
    ' ₽, факт ' +
    signed(r.actual) +
    ' ₽' +
    breakdown(a.ad) +
    '<small>Отклонение от ожидаемого числа продаж ' +
    signed(r.noise) +
    ' зр.</small>'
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
                  ? 'Задайте общие лимиты рекламы и согласуйте афишу с братом Львом.'
                  : s.day === 4
                    ? 'Буфет приносит доход с каждого билета.'
                    : 'Завтра ' +
                      groups[crowd(s.day + 1)] +
                      ' · ' +
                      s.plan.map(title).join(', ') +
                      ' · аренда ' +
                      rent(s.day + 1) +
                      ' ₽'))
  if (s.debate) anna.innerHTML = btn('tab 1', 'Лев ждёт согласования афиши', true)
  if (!speed && !s.end && !s.debate)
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
    editing = -1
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
    msg = 'Цена изменилась. Реклама пересчитана.'
  }
  if (a === 'build' && construct()) {
    msg =
      'Зал оплачен. Откройте афишу, добавьте параллельный показ и запустите время.' + btn('tab 1', 'К афише')
    chime([196, 294, 392, 587], 0.07, 0.23, 0.13)
  }
  if (a === 'buy') {
    buy(i)
    chime([196, 294, 392])
  }
  if (a === 'renew') {
    renew(i)
    s.actions.renew = true
    msg = 'Права на «' + title(i) + '» до дня ' + s.until[i] + '. Добавьте показ в афишу.'
  }
  if (a === 'edit') {
    editing = editing === i ? -1 : i
    speed = 0
    msg = ''
  }
  if (a === 'slot') {
    const id = Math.floor(i / 100),
      h = i % 100,
      old = { ...s.times }
    s.times[id] = h
    const plan = s.plan.includes(id) ? s.plan : [...s.plan, id]
    if (available(s.day + 1).includes(id) && compatible(plan)) {
      s.plan = plan
      editing = -1
      msg = label(id) + ' · время сохранено'
    } else {
      s.times = old
      msg = 'Это время занято'
    }
  }
  if (a === 'limit') {
    s.limits[Math.floor(i / 1000)] = i % 1000
    s.actions.exchange = !!s.actions.pivot
    s.actions.pivot = true
    speed = 0
  }
  if (a === 'adopt' || a === 'insist' || a === 'resumeDay') {
    if (a === 'adopt') adopt()
    const v = evaluatePlan(s.day + 1)
    if (a === 'insist') s.consent = v.key
    msg =
      a === 'adopt'
        ? 'Расписание Льва принято. Реклама пересчитана.'
        : a === 'insist'
          ? 'Лев уступил. При открытии спишем ' + v.penalty + ' ₽.'
          : ''
    if (s.debate && (!v.penalty || s.consent === v.key)) {
      s.debate = false
      speed = 1
      last = performance.now()
    }
    panel.scrollTop = 0
  }
  if (a === 'until') boundary = i
  if (a === 'keep') {
    const part = prefix(s.plan, boundary)
    const times = Object.fromEntries(part.map((j) => [j, startOf(j)]))
    s.saved.unshift({ h: boundary, ids: part, times })
    msg = 'Сохранено. Теперь можно заменить эту часть, не меняя вечер.'
  }
  if (a === 'wipe') s.plan = s.plan.filter((j) => endOf(j) > boundary)
  if (a === 'drop') s.saved.splice(i, 1)
  if (a === 'clear') s.plan = []
  if (a === 'load') {
    boundary = s.saved[i].h
    const old = s.times,
      rest = s.plan.filter((j) => endOf(j) > boundary)
    s.times = {
      ...s.times,
      ...(s.saved[i].times || Object.fromEntries(s.saved[i].ids.map((j) => [j, films[j][1]]))),
    }
    const next = rest.some((j) => s.saved[i].ids.includes(j))
      ? null
      : splicePlan(rest, s.saved[i].ids, boundary)
    if (!next || !s.saved[i].ids.every((j) => available(s.day + 1).includes(j))) s.times = old
    if (!next) msg = 'Поздний сеанс пересекает границу. Снимите его вручную.'
    else if (s.saved[i].ids.every((j) => available(s.day + 1).includes(j))) s.plan = next
    else msg = 'Сначала продлите права'
  }
  if (a === 'film') {
    if (s.plan.includes(i)) s.plan = s.plan.filter((j) => j !== i)
    else if (compatible([...s.plan, i])) s.plan.push(i)
    else {
      editing = i
      msg = 'Зал занят. Выберите другой час под названием фильма.'
    }
  }
  save()
  render()
  if (editing >= 0 && (a === 'edit' || a === 'film'))
    panel.querySelector?.('.schedule')?.scrollIntoView?.({ block: 'nearest' })
  if (a === 'slot' || a === 'adopt') panel.scrollTop = 0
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
    if (!s.lesson && s.debate && speed) {
      const v = evaluatePlan(s.day + 1)
      if (!v.penalty || v.key === s.consent) s.debate = false
    }
    advance(Math.min(Math.max(0, now - last), (limit * 50) / (speed || 1)), speed)
    if (s.debate && speed) {
      speed = 0
      show(1)
      msg = 'Лев приостановил закрытие. Прими предложение, исправь афишу или возьми риск на себя.'
      render()
      save()
    }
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
