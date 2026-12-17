const c = city.getContext('2d')
let zoomLevel = 1,
  dx = 0,
  dy = 0,
  drag,
  targets = []
const point = (x, y) => [(x - y) * 132, (x + y) * 68]
function poly(fill, ...pts) {
  c.beginPath()
  pts.forEach((p) => c.lineTo(...p))
  c.closePath()
  c.fillStyle = fill
  c.fill()
}
function tile(x, y, w, d, h, color) {
  const [a, b] = point(x, y)
  poly(color, [a, b - h - d], [a + w, b - h], [a, b - h + d], [a - w, b - h])
}
function box(x, y, w, d, h, color, top) {
  const [a, b] = point(x, y)
  poly(color, [a - w, b], [a, b + d], [a, b + d - h], [a - w, b - h])
  poly('#0003', [a - w, b], [a, b + d], [a, b + d - h], [a - w, b - h])
  poly(color, [a, b + d], [a + w, b], [a + w, b - h], [a, b + d - h])
  tile(x, y, w, d, h, top)
}
function tag(x, y, text, id, bg = '#203941') {
  c.font = 'bold 14px system-ui'
  c.textAlign = 'center'
  const w = c.measureText(text).width / 2 + 10
  c.fillStyle = bg
  c.beginPath()
  c.roundRect(x - w, y - 17, w * 2, 26, 6)
  c.fill()
  c.fillStyle = '#fff5d8'
  c.fillText(text, x, y + 1)
  targets.push([x, y, w, id])
}
function person(x, y, color) {
  c.fillStyle = '#15263055'
  c.fillRect(x - 4, y, 10, 3)
  c.fillStyle = color
  c.fillRect(x - 3, y - 10, 6, 11)
  c.fillStyle = '#ffd2a1'
  c.beginPath()
  c.arc(x, y - 13, 3.8, 0, 7)
  c.fill()
}
function rect(x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function disc(x, y, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}
function tree(x, y, size = 1) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  disc(6, 0, 11, '#315a4040')
  rect(-2, -24, 5, 25, '#835641')
  disc(0, -24, 14, '#22584b')
  disc(-3, -29, 12, '#398668')
  disc(-6, -33, 8, '#75ae66')
  c.restore()
}
function car(x, y, flip, k) {
  c.save()
  c.translate(x, y)
  c.scale(flip, 1)
  c.rotate(0.475)
  rect(-14, -4, 30, 12, '#24384569')
  rect(-11, -7, 4, 15, '#152c38')
  rect(7, -7, 4, 15, '#152c38')
  rect(-14, -6, 28, 12, ['#fcaa47', '#ebebcf', '#278b9b', '#bf5041'][k % 4])
  rect(-8, -6, 15, 10, '#203c48')
  rect(-6, -7, 9, 10, '#e1e4ce')
  rect(12, -5, 2, 3, '#fff5b0')
  rect(12, 2, 2, 3, '#fff5b0')
  c.restore()
}
function windows(x, y, h, w, N, night) {
  for (const side of [-1, 1]) {
    c.save()
    c.transform(side, -0.51, 0, 1, x, y + w * 0.51)
    for (let row = 0; row < N; row++)
      for (let j = 7; j < w - 8; j += 15) {
        const top = 7 - h + row * 18
        rect(j, top, 10, 12, '#ecdbba')
        rect(j + 1, top + 1, 8, 9, night && (row + j + x) % 3 ? '#ffe89a' : '#335361')
        rect(j + 2, top + 1, 2, 8, '#ffffff50')
      }
    c.restore()
  }
}
function cinemaBlock(i, j, n, night) {
  const [x, y] = point(i, j),
    w = n === 1 ? 85 : 63,
    h = n === 1 ? 70 : 51
  const active = n <= halls(s.day),
    pending = !active && n <= s.openings.length
  if (!active) {
    tile(i, j, 77, 40, 0, pending ? '#bd9868' : '#78ad77')
    if (pending) {
      for (let k = -2; k <= 2; k++) rect(x + 19 * k, y - 30, 4, 42, '#eab843')
      rect(x - 43, y - 27, 89, 6, '#ad5840')
    } else {
      tree(x - 38, y, 0.87)
      tree(x + 34, y + 4, 0.72)
    }
    tag(x, y - 32, pending ? 'Зал ' + n + ' · завтра' : '+ Зал ' + n, 4, '#305952')
    return
  }
  tile(i + 0.055, j, 94, 48, 0, '#27434644')
  box(i, j, w, w * 0.51, h, has(4) ? '#e5b34a' : '#bf5043', '#ffe8ab')
  windows(x, y, h, w, n === 1 ? 3 : 2, night)
  tile(i, j, w - 9, (w - 9) * 0.51, h + 2, '#954b43')
  c.save()
  c.translate(x, y)
  if (has(0)) for (let k = -2; k <= 2; k++) rect(k * 10, -h - 12, 7, 9, '#ffb651')
  if (has(2)) {
    rect(-14, -h - 32, 28, 16, '#f9d597')
    disc(-8, -h - 34, 7, '#253541')
    disc(7, -h - 34, 7, '#253541')
    poly('#fff1b455', [14, -h - 29], [56, -h - 49], [56, -h - 20], [14, -h - 19])
  }
  if (has(3))
    for (const m of [-1, 1]) {
      rect(m * 51 - 6, -30, 12, 24, '#1c3038')
      disc(m * 51, -14, 5, '#708080')
      disc(m * 51, -25, 3, '#708080')
    }
  const b = w * 0.51
  rect(-20, b - 33, 40, 28, '#462f36')
  for (let m = -1; m <= 1; m++) rect(m * 12 - 5, b - 30, 10, 22, night ? '#ffcd68' : '#3e6771')
  if (has(5)) {
    rect(-35, b - 28, 70, 21, '#b3e4d7b0')
    rect(-36, b - 30, 72, 4, '#ffe9a8')
  }
  rect(-30, b - 39, 60, 10, '#742b32')
  for (let k = -25; k <= 25; k += 5) disc(k, b - 34, 1.9, '#ffeb9c')
  if (has(1)) {
    rect(-62, 0, 27, 22, '#ffdd8e')
    for (let k = 0; k < 6; k++) rect(-64 + 5 * k, -5, 5, 9, k % 2 ? '#e34236' : '#fff4cb')
    disc(-49, -10, 7, '#fff7ce')
  }
  if (has(6)) {
    rect(29, -h - 36, 3, 33, '#243d49')
    poly('#48c6bc', [32, -h - 35], [56, -h - 28], [32, -h - 21])
  }
  c.restore()
  tag(x, y - h + 5, n === 1 ? '★ ПОСЛЕДНИЙ СЕАНС' : 'ЗАЛ ' + n, 0, '#883533')
  targets.push([x, y, 82, 0])
}
// Only the cinema, its neighbours and a single outer row of blocks.
const district = []
for (let i = -2; i <= 2; i++)
  for (let j = -2; j <= 2; j++) district.push([i, j, ...point(i, j)])
district.sort((a, b) => a[3] - b[3])
const paths = [
  [-2, 0], [-1, -1], [0, -1], [1, -1], [-1, 1], [0, 0],
  [1, 0], [0, 1], [-1, 0], [0, -2], [1, 1], [-2, 1],
]
// In grid coordinates the sidewalk lies between 80/264 and 100/264
// from the block centre. Each straight leg keeps one coordinate on it.
const curb = 0.35
function streetWalker(k, t) {
  const [i, j] = paths[k]
  const w = 2 * curb + (k % 3 === 0 ? 1 : 0)
  const h = 2 * curb + (k % 3 === 1 ? 1 : 0)
  const loop = 2 * (w + h)
  const d = (k * 1.173 + t / (58 + k % 9)) % loop
  const u = k % 2 ? d : loop - d
  const a = Math.min(w, u, Math.max(0, 2 * w + h - u))
  const b = Math.min(h, Math.max(0, u - w), loop - u)
  return point(i - curb + a, j - curb + b)
}

function audiencePosition(room, home, u) {
  const i = room === 2 ? -1 : 0, j = room === 3 ? -1 : 0
  const door = (room === 1 ? 85 : 63) * 0.51 / 136
  // Short forecourt, then follow either of the two front sidewalks.
  const approach = Math.min(1, u * 10)
  const edge = door + (curb - door) * approach
  const offset = Math.max(0, (u - 0.1) / 0.9) * (home < 2 ? 1 : 1.7)
  return point(i + edge - (home % 2 ? offset : 0), j + edge - (home % 2 ? 0 : offset))
}

function streetTraffic(t) {
  const actors = []
  for (let k = 0; k < paths.length; k++) {
    actors.push([...streetWalker(k, t + (s.day - 1) * 400), ['#a23238', '#275374', '#f2c33e'][k % 3], 1])
  }
  for (const p of s.people) {
    if (p.state === 'inside') continue
    const f = s.shows[p.k]
    const left = p.state === 'left' || p.state === 'full'
    const exit = p.state === 'full' ? p.arrival : f.b + (p.j % 12)
    const u = left ? (t - exit) / 30 : (p.arrival - t) / 19
    if (u >= 0 && u <= 1) {
      actors.push([...audiencePosition(f.room, p.home, u), left ? '#705778' : '#de4428',
        Math.min(1, (1 - u) * 8, u * 16)])
    }
  }
  return actors.sort((a, b) => a[1] - b[1])
}
let lastMap, lastState
function draw(alpha) {
  const W = city.clientWidth,
    H = city.clientHeight,
    r = devicePixelRatio
  if (!W || !H) return
  const w = Math.round(W * r), h = Math.round(H * r)
  const z = Math.max(0.52, Math.min(W / 900, H / 500)) * zoomLevel
  const limitX = Math.min(350 * z, Math.max(0, 690 * z - W / 2))
  const limitY = Math.min(175 * z, Math.max(0, 355 * z - H / 2))
  dx = Math.max(-limitX, Math.min(limitX, dx))
  dy = Math.max(-limitY, Math.min(limitY, dy))
  const t = s.tick + alpha, night = t > 275
  // The simulation advances in discrete ticks. Reuse the canvas on idle frames.
  const key = [W, H, r, dx, dy, z, t, s.day, s.flash, s.up, s.openings].join('|')
  if (city.width !== w || city.height !== h) {
    city.width = w
    city.height = h
  } else if (lastState === s && lastMap === key) return
  lastState = s
  lastMap = key
  c.setTransform(r * z, 0, 0, r * z, r * (W / 2 + dx), r * (H / 2 + dy + 14))
  targets = []
  const visible = (x, y, padX, padY) =>
    Math.abs(x * z + dx) <= W / 2 + padX * z && Math.abs(y * z + dy + 14) <= H / 2 + padY * z
  rect(-5000, -5000, 10000, 10000, '#42818a')
  tile(0, 0, 720, 371, -6, '#32626b')
  tile(0, 0, 708, 365, 0, '#e3d6b7')
  tile(0, 0, 692, 357, 0, '#65797c')
  const lots = district.filter(([, , x, y]) => visible(x, y, 112, 145))
  for (const [i, j, x, y] of lots) {
    tile(i, j, 102, 52, 0, '#b5ae93')
    tile(i, j, 100, 51, 0, '#ecddbe')
    tile(i, j, 80, 41, 0, (i + j) % 2 ? '#a6c587' : '#95b87a')
    for (let side of [-1, 1])
      for (let k = 0; k < 5; k++)
        poly(
          '#ede5ceaa',
          [x + side * (17 + k * 19), y + 59 - k * 10],
          [x + side * (25 + k * 19), y + 55 - k * 10],
          [x + side * (25 + k * 19), y + 57 - k * 10],
          [x + side * (17 + k * 19), y + 61 - k * 10],
        )
  }
  // Cars follow two closed circuits on the local streets.
  for (let k = 0; k < 6; k++) {
    const radius = k < 4 ? 1.5 : 0.5
    const u = ((t + (s.day - 1) * 400) / (50 * radius) + k * 2 + 0.3) % 8
    const a = radius * (Math.min(2, u, Math.max(0, 6 - u)) - 1)
    const b = radius * (Math.min(2, Math.max(0, u - 2), 8 - u) - 1)
    const [x, y] = point(a, b)
    if (visible(x, y, 20, 20)) car(x, y, Math.floor(u / 2) % 2 ? -1 : 1, k)
  }
  // Paint pedestrians behind each row before its buildings occlude them.
  const walkers = streetTraffic(t)
  let next = 0
  function paintUntil(depth) {
    while (next < walkers.length && walkers[next][1] <= depth) {
      const [x, y, color, opacity] = walkers[next++]
      if (!visible(x, y, 6, 20)) continue
      c.globalAlpha = opacity
      person(x, y, color)
    }
    c.globalAlpha = 1
  }
  for (const [i, j, x, y] of lots) {
    paintUntil(y)
    const seed = Math.abs(13 * i + 7 * j)
    if (i === 0 && j === 0) cinemaBlock(0, 0, 1, night)
    else if (i === -1 && j === 0) cinemaBlock(i, j, 2, night)
    else if (j === -1 && i === 0) cinemaBlock(i, j, 3, night)
    else if ((i === -1 && j === 1) || (i === 1 && j === -1)) {
      for (const m of [-1, 1]) rect(x + m * 26, y - 52, 5, 56, '#40505a')
      rect(x - 52, y - 63, 104, 50, '#f4db9b')
      tag(x, y - 35, 'Реклама', 3, '#255665')
      if (has(7)) for (let k = -4; k <= 4; k++) disc(x + 11 * k, y - 59, 3, '#fff3b1')
    } else if (seed % 4 === 0 || Math.abs(i) + Math.abs(j) === 1) {
      tile(i, j, 40, 20, 0, '#d7e3bb')
      tile(i, j, 34, 17, 0, '#6cb5b0')
      tree(x - 46, y, 0.9)
      tree(x + 46, y, 1.25)
      tree(x, y - 20, 0.85)
    } else {
      const shop = seed % 3 === 0 || (i === 1 && j === 1),
        h = shop ? 34 : 49 + (seed % 3) * 17
      tile(i + 0.07, j, 73, 37, 0, '#24464445')
      box(
        i,
        j,
        57,
        29,
        h,
        ['#e7a980', '#eccca2', '#dbb294', '#9cbdb2'][seed % 4],
        shop ? '#af4436' : '#42616a',
      )
      windows(x, y, h, 57, Math.floor(h / 18), night)
      tile(i, j, 24, 12, h + 3, '#6e8886')
      tree(x - 66, y, 0.72)
      if (shop) {
        c.save()
        c.transform(1, -0.51, 0, 1, x, y + 29)
        for (let n = 0; n < 8; n++) rect(n * 6, -21, 6, 9, n % 2 ? '#e9563d' : '#fff1c8')
        c.restore()
      }
      if (Math.abs(i) + Math.abs(j) === 2 && y !== 0) tag(x, y - h, shop ? 'Маркет' : 'Квартал', shop ? 4 : 6)
    }
    if (seed % 2) {
      rect(x + 61, y - 15, 2, 29, '#374f59')
      if (night) disc(x + 62, y - 16, 15, '#ffdb7d40')
      disc(x + 62, y - 16, 4, '#fff1ad')
    }
  }
  paintUntil(Infinity)
  if (night) rect(-5000, -5000, 10000, 10000, 'rgba(22,31,74,' + Math.min(0.31, (t - 275) / 140) + ')')
  if (s.flash && t - s.flash < 10)
    tag(10, 75, '+' + s.shows.find((f) => f.tickets.length)?.price + ' ₽', 0, '#18714f')
}
city.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY, dx, dy]
  city.setPointerCapture(e.pointerId)
}
city.onpointermove = (e) => {
  if (drag) {
    dx = Math.max(-city.clientWidth * 0.3, Math.min(city.clientWidth * 0.3, drag[2] + e.clientX - drag[0]))
    dy = Math.max(-city.clientHeight * 0.3, Math.min(city.clientHeight * 0.3, drag[3] + e.clientY - drag[1]))
  }
}
city.onpointerup = (e) => {
  if (!drag) return
  const p = c
    .getTransform()
    .inverse()
    .transformPoint(new DOMPoint(e.offsetX * devicePixelRatio, e.offsetY * devicePixelRatio))
  if (Math.hypot(dx - drag[2], dy - drag[3]) < 6)
    show(
      targets
        .slice()
        .reverse()
        .find(([x, y, w]) => Math.abs(p.x - x) < w && Math.abs(p.y - y) < (w === 82 ? 46 : 20))?.[3] ?? -1,
    )
  drag = null
}
function scaleMap(n) {
  zoomLevel = Math.max(0.8, Math.min(2.4, zoomLevel + n * 0.15))
}
city.onwheel = (e) => scaleMap(-Math.sign(e.deltaY))
