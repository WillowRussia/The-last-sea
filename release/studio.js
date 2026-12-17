// Earned milestones persist within the campaign. No hidden cash bonuses.
const missions = [
  ['Первая выручка', 'Продайте первый билет. Красные фигурки идут за билетами.', 0, () => s.sales > 0],
  [
    'Свой репертуар',
    'В афише соберите утро до 16:00 и запомните его. Поздние показы останутся при замене утра.',
    1,
    () => s.saved.length > 0,
  ],
  [
    'Киноархив',
    'Купите или продлите права на 7 дней. Добавьте фильм в афишу, если его там нет.',
    2,
    () => s.actions.renew,
  ],
  [
    'Пробный заказ',
    'Выберите завтрашний сеанс в рекламе. Увеличьте один канал и посмотрите, какой ресурс закончился.',
    3,
    () => s.actions.pivot,
  ],
  [
    'Обмен ресурсов',
    'Сделайте второй переход в том же заказе. Попробуйте высвободить часы или занять оставшиеся зоны.',
    3,
    () => s.actions.exchange,
  ],
  [
    'Первый ремонт',
    'Купите улучшение. При пустых креслах полезнее увеличить спрос, чем вместимость.',
    4,
    () => s.up.length > 0,
  ],
  [
    'Ценовой эксперимент',
    'Измените цену билета и проверьте спрос в афише. Смена цены отменяет заказ рекламы.',
    0,
    () => s.actions.price,
  ],
  [
    'Разбор дня',
    'Откройте отчёты после закрытия и сравните свой план с расчётом Беллмана.',
    5,
    () => s.actions.report,
  ],
  ['Прогноз района', 'Откройте календарь района. Спрос меняется каждые три дня.', 6, () => s.actions.area],
  [
    'Аншлаг',
    'Продайте все места хотя бы на один показ. Используйте рекламу или скорректируйте цену.',
    3,
    () => s.shows.some((f) => f.sold === f.seats),
  ],
  [
    'Точная афиша',
    'Завершите день с лучшим прогнозом среди купленных лицензий и минимум тремя показами.',
    1,
    () => s.reports[0]?.base === s.reports[0]?.ref && s.reports[0]?.review.plan.length >= 3,
  ],
  [
    'Второй зал',
    'С 30-го дня постройте второй зал. Оставьте запас на аренду и права.',
    4,
    () => s.openings.length >= 2,
  ],
  [
    'Двойная премьера',
    'Запустите в один день два пересекающихся фильма в разных залах.',
    1,
    () => s.shows.some((f) => f.room === 2 && f.a <= s.tick),
  ],
  ['Новая аудитория', 'С 31-го дня запустите рекламу с листовками.', 3, () => s.review?.ad?.channels[2] > 0],
  [
    'Кинокомплекс',
    'С 60-го дня постройте третий зал и заполните его расписание.',
    4,
    () => s.shows.some((f) => f.room === 3),
  ],
  ['В эфире', 'Закажите радио для показа третьего месяца.', 3, () => s.review?.ad?.channels[3] > 0],
  [
    'Любимец района',
    'Достигните репутации 80. Для роста продавайте от 22 билетов в день.',
    0,
    () => s.rep >= 80,
  ],
  [
    'Аренда продлена',
    'Завершите кампанию со 100 000 ₽, репутацией не ниже 60 и двумя улучшениями.',
    5,
    () => s.end === 'Аренда продлена',
  ],
]
let notice = '',
  untilTime = 0
function notifyPlayer(t) {
  notice = t
  untilTime = performance.now() + 3600
}
function checkAwards() {
  if (s.lesson) return
  const wins = []
  missions.forEach(([name, , , ok], i) => {
    if (!s.awards[i] && ok()) {
      s.awards[i] = s.day
      wins.push(name)
    }
  })
  if (wins.length) {
    notifyPlayer('★ ' + wins.join(' · '))
    chime([523, 659, 784])
  }
}
function tasks() {
  return (
    '<p>Задания Анны · ' +
    Object.keys(s.awards).length +
    ' из ' +
    missions.length +
    '. Выполняйте в любом порядке.</p>' +
    list(missions, ([t, h, k], i) =>
      s.awards[i]
        ? '<p>★ ' + t + ' · день ' + s.awards[i] + '</p>'
        : '<hr><b>' + t + '</b><p>' + h + '</p>' + btn('tab ' + k, tabs[k]),
    )
  )
}
function expansion() {
  const n = s.openings.length
  if (n === 3) return '<b>Три зала · комплекс построен</b><hr>'
  const cost = buildCost[n],
    day = 30 * n
  return (
    '<b>Строительство · зал №' +
    (n + 1) +
    '</b><p>Открытие завтра. Ещё ' +
    cap() +
    ' мест и +1 500 ₽ аренды в день. Параллельные показы требуют разных фильмов.</p>' +
    btn(
      'build',
      s.day < day
        ? 'Доступно с дня ' + day + ' · ' + cost + ' ₽'
        : halls(s.day) < n
          ? 'Дождитесь открытия зала'
          : s.cash < cost
            ? 'Не хватает ' + (cost - s.cash) + ' ₽'
            : 'Построить за ' + cost + ' ₽',
      false,
      s.day < day || halls(s.day) < n || s.cash < cost || s.day >= 90,
    ) +
    '<hr>'
  )
}
function coach() {
  const done = Object.keys(s.awards).length
  const next = missions.findIndex((m, i) => !s.awards[i])
  if (s.end) return ''
  if (performance.now() < untilTime) return '<p><b>' + notice + '</b></p>'
  return (
    '<p>' +
    btn('tab 7', '★ ' + done + '/' + missions.length) +
    ' ' +
    (next >= 0 ? btn('tab ' + missions[next][2], missions[next][0] + ' ›') : '') +
    '</p>' +
    (next >= 0 ? '<small>' + missions[next][1] + '</small>' : '')
  )
}
let audioCtx,
  beat = 0,
  nextBeat = 0,
  lastSale = 0,
  mode = 0
function chime(notes, volume = 0.047, len = 0.28, delay = 0.085) {
  if (!audioCtx || !mode || document.hidden) return
  notes.forEach((hz, i) => {
    const osc = audioCtx.createOscillator(),
      gain = audioCtx.createGain(),
      t = audioCtx.currentTime + i * delay
    osc.frequency.value = hz
    osc.type = 'sine'
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.018)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.start(t)
    osc.stop(t + len + 0.01)
  })
}
function toggleAudio(el) {
  const C = window.AudioContext || window.webkitAudioContext
  if (!C) {
    el.textContent = 'Звук недоступен'
    return
  }
  audioCtx ??= new C()
  mode = (mode + 1) % 3
  if (mode) {
    audioCtx.resume()
    chime([440, 660])
  } else audioCtx.suspend()
  el.textContent = ['♫ Выкл', '♫ Музыка и эффекты', '♪ Только эффекты'][mode]
}
function soundtrack(now) {
  if (!mode || !speed || document.hidden) return
  if (s.sales > lastSale) {
    chime([880, 1320], 0.025, 0.16)
    lastSale = s.sales
  }
  if (mode !== 1 || now < nextBeat) return
  const chords = [
    [48, 55, 59, 64],
    [45, 52, 55, 60],
    [41, 48, 52, 57],
    [43, 50, 53, 59],
  ]
  const chord = chords[Math.floor(beat / 8) % 4],
    note = chord[[0, 2, 1, 3, 2, 1, 3, 2][beat % 8]]
  const hz = (n) => 440 * 2 ** ((n - 69) / 12)
  if (beat % 8 === 0) chime(chord.map(hz), 0.012, 3, 0.04)
  chime([hz(note + 12)], 0.021, 1.3)
  beat++
  nextBeat = now + 410
}
function instruction(k) {
  if (s.end || k === 7) return ''
  const id = missions.findIndex((m, i) => m[2] === k && !s.awards[i])
  if (id < 0) return ''
  return '<div class="tip"><b>Анна · ' + missions[id][0] + '</b><br>' + missions[id][1] + '</div>'
}
