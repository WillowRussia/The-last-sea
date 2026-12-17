const films = [
  ['Орбита · фантастика', 10, 16, 14],
  ['Маяк · драма', 10, 13, 10],
  ['Еноты · семья', 13, 16, 11],
  ['Дубль · комедия', 17, 20, 12],
  ['Тень · триллер', 19, 23, 14],
  ['Пульс · боевик', 20, 23, 10],
  ['Лёд · спорт', 15, 19, 16],
  ['Сад · мелодрама', 12, 17, 17],
  ['Зенит · премьера', 17, 23, 20],
  ['Каскад · боевик', 10, 12, 10],
  ['Залив · детектив', 11, 15, 15],
  ['Лиса · семья', 14, 17, 13],
  ['Эхо · драма', 16, 20, 14],
  ['Марс · фантастика', 20, 23, 16],
  ['Север · спорт', 10, 14, 17],
  ['Остров · комедия', 12, 16, 14],
  ['Луна · премьера', 15, 21, 21],
  ['Джаз · музыка', 18, 21, 14],
  ['Рейс · триллер', 21, 23, 13],
]
const halls = (d) => s.openings.filter((x) => x <= d).length
const season = (d) => 1 + Number(d >= 31) + Number(d >= 61)
const upgrades = [
  ['Кресла +8', 1800],
  ['Буфет +9 ₽ за посещение', 2400],
  ['Проектор +1 зритель, защита от поломок', 2200],
  ['Звук +2 вечером', 1400],
  ['Фасад +1 зритель', 1500],
  ['Фойе +5 ₽ за гардероб', 1700],
  ['Команда +4 ч', 900],
  ['Новые щиты +3 зоны', 700],
]
const events = [
  'Обычная неделя',
  'Каникулы · Еноты +6',
  'Ливни · спрос −3',
  'Фестиваль · спрос +3',
  'Конкурент · спрос −2',
  'Премьера · Зенит +7',
  'Износ лампы · показ +90 ₽ без проектора',
  'Скидка прокатчика 50%',
  'Мода на триллеры · Тень +8',
  'Аренда выросла на 180 ₽',
]
const eventAt = (d) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 2, 5, 3][Math.floor((d - 1) / 7) % 13]
const has = (i) => +s.up.includes(i),
  cap = () => 18 + 8 * has(0),
  fee = (d) => 140 + (eventAt(d) === 6 && !has(2) ? 90 : 0),
  rent = (d) => (d >= 64 ? 830 : 650) + 1500 * (halls(d) - 1)
const license = () => (eventAt(s.day) === 7 ? 250 : 500)
const catalog = () =>
  films
    .map((_, i) => i)
    .slice(0, 6 + Math.min(3, s.up.length + Math.floor(s.day / 10)) + 5 * (season(s.day + 1) - 1))
const available = (d) => catalog().filter((i) => s.until[i] >= d)
function demand(i, d, price = s.price, h = startOf(i)) {
  const n = films[i][3],
    family = [2, 11, 15].includes(i)
  const shift = (t) => (family ? (t < 12 ? 1 : t < 17 ? 3 : -4) : t < 12 ? -2 : t < 17 ? 0 : t < 21 ? 3 : 1)
  const timing = shift(h) - shift(films[i][1])
  return Math.min(
    cap(),
    Math.max(
      0,
      n +
        timing +
        trend(i, d) +
        [0, i === 2 ? 6 : 0, -3, 3, -2, i === 8 ? 7 : 0, 0, 0, i === 4 ? 8 : 0, 0][eventAt(d)] +
        has(2) +
        has(4) +
        (h >= 17 ? 2 * has(3) : 0) +
        Math.floor((s.rep - 40) / 24) -
        Math.round((price - 50) * 0.36),
    ),
  )
}
const value = (i, d = s.day + 1) => demand(i, d) * (s.price + 9 * has(1) + 5 * has(5)) - fee(d)
function book(label, sum) {
  s.cash += sum
  s.log.push([s.day, s.tick, label, sum])
}
function buy(i) {
  if (!has(i) && s.cash >= upgrades[i][1]) {
    book(upgrades[i][0], -upgrades[i][1])
    s.up.push(i)
    s.q = null
  }
}
function renew(i) {
  if (catalog().includes(i) && s.cash >= license() && !(s.until[i] > s.day + 7)) {
    book('Прокат ' + films[i][0], -license())
    s.until[i] = Math.max(s.day, s.until[i] || 0) + 7
  }
}

// District programmes rotate independently of weekly events.
function crowd(d) {
  return Math.floor((d - 1) / 3) % 4
}
const groups = [
  'Обычные дни',
  'Киноклуб · длинные фильмы',
  'Семейные выходные · дневные показы',
  'Ночные смены · поздние сеансы',
]
function trend(i, d) {
  return [
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [6, -6, -5, -4, 6, -5, 2, 4, 5],
    [-5, 2, 4, 1, -5, -4, -1, 1, -4],
    [-3, -4, -3, -5, 5, 3, 3, -4, 3],
  ][crowd(d)][i % 9]
}

const buildCost = [0, 12500, 21000]
function construct() {
  const n = s.openings.length
  if (s.end || s.day >= 90 || n >= season(s.day + 1) || halls(s.day) !== n || s.cash < buildCost[n])
    return false
  book('Строительство · зал ' + (n + 1), -buildCost[n])
  s.openings.push(s.day + 1)
  return true
}
