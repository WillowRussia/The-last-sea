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
function draw(alpha) {
  const W = city.clientWidth,
    H = city.clientHeight,
    r = devicePixelRatio
  if (city.width !== Math.round(W * r) || city.height !== Math.round(H * r)) {
    city.width = W * r
    city.height = H * r
  }
  const z = Math.max(0.56, Math.min(W / 1090, H / 575)) * zoomLevel
  c.setTransform(r * z, 0, 0, r * z, r * (W / 2 + dx), r * (H / 2 + dy + 16))
  targets = []
  c.fillStyle = '#98bf87'
  c.fillRect(-5000, -5000, 10000, 10000)
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++) {
      tile(i, j, 133, 69, 0, '#dfd4b8')
      tile(i, j, 114, 59, 0, '#7c8987')
      tile(i, j, 87, 45, 0, '#dcd3b9')
      tile(i, j, 78, 40, 0, (i + j) % 2 ? '#a1c782' : '#93bb78')
    }
  const t = s.tick + alpha
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const [x, y] = point(i, j)
      if (!i && !j) {
        box(0, 0, 85, 44, 74, '#c4513d', '#ffe4a0')
        box(0, 0, 66, 34, 84, '#e58a53', '#ffd280')
        for (let k = 0; k < 4; k++) {
          c.fillStyle = '#243e48'
          c.fillRect(x + 6 + k * 17, y + 14 - k * 9, 13, 22)
        }
        tag(0, -54, '★ ПОСЛЕДНИЙ СЕАНС', 0, '#973d2b')
        targets.push([0, 0, 82, 0])
      } else if ((i === -1 && j === 1) || (i === 1 && j === -1)) {
        box(i, j, 8, 4, 48, '#384e54', '#516d67')
        tag(x, y - 50, '↗ Реклама', 3)
      } else if ((i + j * 2) % 4 === 0) {
        for (let k = -1; k <= 1; k++) {
          c.fillStyle = '#694932'
          c.fillRect(x + k * 29, y - 19, 5, 21)
          c.fillStyle = k ? '#35785a' : '#529653'
          c.beginPath()
          c.arc(x + k * 29, y - 25, 17, 0, 7)
          c.fill()
        }
      } else {
        const shop = (i - j) % 3 === 0,
          h = shop ? 32 : 52 + (Math.abs(i + j) % 3) * 14
        box(i, j, 57, 29, h, shop ? '#ecc06a' : '#f0d7ae', shop ? '#ce6552' : '#55727a')
        for (let k = 0; k < 3; k++)
          for (let l = 0; l < h / 22 - 1; l++) {
            c.fillStyle = '#516975'
            c.fillRect(x + 7 + k * 15, y + 6 - k * 8 - l * 19, 8, 11)
          }
        if (Math.abs(i) + Math.abs(j) < 3) tag(x, y - h, shop ? 'Маркет' : 'Квартал', shop ? 4 : 6)
      }
    }
  for (let k = 0; k < 54; k++) {
    const phase = (t / 100 + k * 0.619) % 4,
      a = Math.floor(phase) - 2 + Math.min(1, (phase % 1) * 1.25),
      b = (k % 4) - 1.5 + Math.max(0, (phase % 1) - 0.8) * 2.5
    person(...(k % 2 ? point(a, b) : point(b, -a)), ['#a23238', '#275374', '#f2c33e'][k % 3])
  }
  for (const p of s.people) {
    const f = s.shows[p.k],
      left = p.state === 'left' || p.state === 'full',
      u = left ? (t - (p.state === 'full' ? p.arrival : f.b)) / 30 : (p.arrival - t) / 19
    if (u >= 0 && u <= 1 && p.state !== 'inside') {
      const a = 0.5 + Math.min(1, u * 1.25) * (p.home < 2 ? 1 : -1),
        b = 0.5 + (p.j % 4) * 0.03 - Math.max(0, u - 0.8) * 2.5
      person(...(p.home % 2 ? point(a, b) : point(b, a)), left ? '#705778' : '#de4428')
    }
  }
  if (s.flash && t - s.flash < 10)
    tag(10, 75, '+' + s.shows.find((f) => f.tickets.length)?.price + ' ₽', 0, '#18714f')
}
city.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY, dx, dy]
  city.setPointerCapture(e.pointerId)
}
city.onpointermove = (e) => {
  if (drag) {
    dx = drag[2] + e.clientX - drag[0]
    dy = drag[3] + e.clientY - drag[1]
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
  zoomLevel = Math.max(0.65, Math.min(2.4, zoomLevel + n * 0.15))
}
city.onwheel = (e) => scaleMap(-Math.sign(e.deltaY))
