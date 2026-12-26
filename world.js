import * as T from './vendor/three.js'
import { Batch, TAU } from './mesh.js'
import { BLOCKS, EDGE, POWERS, heightAt, LANES } from './rules.js'

function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}
function gradient(c, x, y, r, stops) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  for (const [k, v] of stops) g.addColorStop(k, v)
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
function polygon(c, color, ...points) {
  c.fillStyle = color
  c.beginPath()
  c.moveTo(...points[0])
  for (const p of points.slice(1)) c.lineTo(...p)
  c.closePath()
  c.fill()
}
function skyline(c, w, h) {
  const random = rng(307)
  const sky = c.createLinearGradient(0, 0, 0, h * 0.8)
  for (const [stop, color] of [
    [0, '#131d4c'],
    [0.23, '#33458b'],
    [0.45, '#7775bf'],
    [0.67, '#d58db2'],
    [0.79, '#ffb18e'],
    [0.9, '#ffdaaf'],
    [1, '#9686ae'],
  ])
    sky.addColorStop(stop, color)
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 1500; i++) {
    c.fillStyle = 'rgba(254,241,255,' + random() * 0.83 + ')'
    const size = 0.6 + random() * 1.7
    c.fillRect(random() * w, random() * 470, size, size)
  }
  for (const [x, y, r] of [
    [w / 2 + 142, 544, 61],
    [580, 400, 110],
  ]) {
    gradient(c, x, y, r * 4, [
      [0, '#fff5bffa'],
      [0.38, '#ffb46e7a'],
      [1, '#ff8b4800'],
    ])
    const sun = c.createLinearGradient(x, y - r, x, y + r)
    sun.addColorStop(0, '#fffbe6')
    sun.addColorStop(1, '#ffc980')
    c.fillStyle = sun
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.fill()
    for (let i = 0; i < 5; i++) {
      c.fillStyle = '#ffae87a6'
      c.fillRect(x - r, y + i * 9, r * 2, 1.3 + i * 0.7)
    }
  }
  for (let i = 0; i < 154; i++) {
    const x = random() * w,
      y = 260 + random() * 320,
      size = 25 + random() * 180
    polygon(
      c,
      i % 2 ? '#ffbfbb44' : '#e697b355',
      [x, y],
      [x + size * 0.7, y - size * 0.024],
      [x + size * 1.14, y - size * 0.095],
      [x + size, y - size * 0.049],
      [x + size * 1.55, y - size * 0.062],
      [x + size * 0.82, y + 3],
    )
  }
  c.save()
  c.translate(w / 2 - 213, 445)
  c.rotate(-0.27)
  for (const i of [0, 4, 26]) {
    c.strokeStyle = i === 4 ? '#ffe9c9ad' : '#fff4dd50'
    c.lineWidth = i === 0 ? 2 : 1
    c.beginPath()
    c.ellipse(0, 2200, 2700, 2200 + i, 0, 0, TAU)
    c.stroke()
  }
  c.restore()
  // The ridges use the same end heights to meet at the back of the panorama.
  for (let layer = 0; layer < 4; layer++) {
    const baseline = 607 + layer * 42,
      xstep = 32
    let x = 0,
      y = baseline
    const light = ['#d194ab', '#b37e9e', '#77618b', '#52496f'][layer]
    const dark = ['#bd8daf', '#987eac', '#6d6699', '#4f5283'][layer]
    while (x < w) {
      const nx = x + xstep,
        ny = nx === w ? baseline : baseline - 95 * random() + 27 * Math.sin(nx * 0.024 + layer)
      const foot = x + random() * 100 - 40
      polygon(c, dark, [x - 1, y], [nx, ny], [nx, h], [x - 1, h])
      polygon(c, light, [x, y], [nx, ny], [foot, baseline + 90])
      x = nx
      y = ny
    }
    if (layer === 1 || layer === 2)
      for (let i = 0; i < 105; i++) {
        const tx = random() * w,
          tw = 5 + random() * 18,
          ty = baseline - random() * 123
        c.fillStyle = dark
        c.fillRect(tx, ty, tw, 210)
        c.fillStyle = light
        c.fillRect(tx + tw * 0.7, ty, tw * 0.3, 210)
        c.fillStyle = '#ffe2ab'
        c.fillRect(tx + 2, ty + 4, 2, 2)
        if (i % 3 === 0) {
          c.fillStyle = dark
          c.fillRect(tx + tw * 0.5, ty - 22, 2, 35)
        }
      }
  }
}
function makeSky() {
  const map = texture(4096, 1024, skyline)
  map.wrapS = T.RepeatWrapping
  const mesh = new T.Mesh(
    new T.CylinderGeometry(106, 106, 166, 112, 1, true).scale(-1, 1, 1),
    new T.MeshBasicMaterial({ map, fog: false, depthWrite: false }),
  )
  mesh.renderOrder = -2
  return mesh
}
function groundPaint(c, w, h) {
  const random = rng(26)
  c.fillStyle = '#455572'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < w; i += 256)
    for (let j = 0; j < h; j += 256) {
      c.fillStyle = 'rgba(14,32,55,' + random() * 0.27 + ')'
      c.fillRect(i, j, 256, 256)
      c.fillStyle = '#293958'
      c.fillRect(i, j, 256, 3)
      c.fillRect(i, j, 3, 256)
      c.fillStyle = '#76869b'
      c.fillRect(i + 3, j + 3, 253, 1)
      c.fillRect(i + 3, j + 3, 1, 253)
      c.fillStyle = '#96a1ad'
      for (const a of [12, 244]) for (const b of [12, 244]) c.fillRect(i + a, j + b, 3, 3)
      c.fillStyle = '#788ca6'
      c.fillRect(i + 118, j + 1, 20, 2)
      c.fillRect(i + 127, j - 8, 2, 20)
    }
  for (let i = 0; i < 28000; i++) {
    c.fillStyle = random() > 0.4 ? '#17233b14' : '#abaebc10'
    c.fillRect(random() * w, random() * h, random() * 3 + 1, 1.5)
  }
}
function makeFloor(size, scale) {
  const map = texture(1024, 1024, groundPaint)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(scale, scale)
  map.anisotropy = 4
  const mesh = new T.Mesh(
    new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map }),
  )
  mesh.position.y = -0.018
  return mesh
}
export function haze(textureSize = 64) {
  return texture(textureSize, textureSize, (c, w) =>
    gradient(c, w / 2, w / 2, w / 2, [
      [0, '#ffffff'],
      [0.28, '#ffffffa6'],
      [0.57, '#ffffff54'],
      [1, '#ffffff00'],
    ]),
  )
}
const ink = 0x17223c,
  slate = 0x354763,
  frame = 0x536689,
  bright = 0x90a7c3,
  light = 0x4cefff,
  amber = 0xff9951
function beacon(b, x, z, h, side) {
  b.shell(ink, [
    [0, 2.1, 2.6, 0.32, z, x],
    [h * 0.26, 1.87, 2.2, 0.25, z, x],
    [h, 0.91, 1.6, 0.22, z, x + side * 1.3],
  ])
  b.shell(frame, [
    [0.5, 2.24, 2.8, 0.34, z, x],
    [1.33, 2.26, 2.8, 0.35, z, x],
    [1.56, 2, 2.5, 0.36, z, x],
  ])
  b.box(x + side * 0.65, h * 0.61, z + 0.82, 0.47, h * 0.66, 0.32, slate, 0, -side * 0.12)
  b.box(x + side * 0.65, h * 0.61, z + 1, 0.116, h * 0.57, 0.063, light, 2, -side * 0.12)
  b.box(x + side * 1.3, h, z, 0.41, 0.19, 0.56, amber, 2)
}
function garage() {
  const g = new T.Group(),
    b = new Batch()
  const floor = makeFloor(38, 3)
  floor.position.z = 10
  floor.position.y = -0.42
  g.add(floor)
  b.cyl(0, -0.335, 0, 5.25, 0.25, ink, 'y', 80)
  b.cyl(0, -0.22, 0, 4.84, 0.216, frame, 'y', 80)
  b.cyl(0, -0.14, 0, 4.45, 0.15, ink, 'y', 96)
  b.cyl(0, -0.062, 0, 3.98, 0.11, slate, 'y', 96)
  b.cyl(0, -0.03, 0, 3.3, 0.049, 0x293853, 'y', 96)
  for (const [r, w, y, color] of [
    [3.25, 0.016, 0.001, frame],
    [3.47, 0.05, 0.002, ink],
    [3.89, 0.038, 0, light],
    [4.23, 0.055, -0.056, frame],
    [4.62, 0.038, -0.105, light],
    [4.95, 0.11, -0.2, slate],
  ])
    b.ring(r, r + w, y, color)
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16
    b.ring(3.57, 3.805, 0.004, i % 4 ? frame : amber, a, 0.352)
    b.ring(4.02, 4.14, -0.056, i % 4 ? light : bright, a, 0.325)
    b.ring(4.51, 4.76, -0.099, ink, a, 0.058)
    for (let j = 0; j < 4; j++) b.ring(2.84, j === 0 ? 3.11 : 2.96, 0, frame, a + j * 0.098, 0.011)
    b.ring(3.27, 3.89, 0.002, ink, a - 0.02, 0.018)
  }
  for (const s of [-1, 1]) {
    beacon(b, s * 9, -5, 9, s)
    beacon(b, s * 15, -8.6, 13, s)
    b.box(s * 8, -0.25, -7.3, 15, 0.36, 1.45, ink)
    b.box(s * 8, 0.245, -7.35, 16, 0.21, 0.19, frame)
    b.box(s * 8, 0.344, -7.35, 16, 0.025, 0.13, light, 2)
    for (let i = 0; i < 10; i++) b.box(s * i * 1.62, -0.06, -7.35, 0.105, 0.76, 0.14, slate)
    for (const z of [-3, 2, 7]) {
      b.box(s * 8, 0.01, z, 4.9, 0.26, 0.88, ink)
      b.box(s * 8, 0.148, z, 4.55, 0.026, 0.172, light, 2)
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (6 + i * 0.39),
        z = -5.85
      b.box(x, 0.146, z, 0.29, 1.13, 1.37, slate)
      b.box(x, 0.203, z + 0.709, 0.123, 0.87, 0.053, amber, 2)
    }
  }
  for (const [x, z, height] of [
    [-25, -45, 15],
    [-19, -39, 8],
    [24, -41, 17],
    [31, -41, 11],
    [-33, -41, 9],
    [39, -48, 23],
  ]) {
    b.cyl(x, (height - 24) / 2, z, 2, height + 24, 0x625f89, 'y', 6, 0, 1.25)
    b.cyl(x, height + 0.25, z, 0.17, 3.6, 0x526284)
    b.cyl(x, height + 2, z, 0.24, 0.25, amber, 'y', 8, 2)
  }
  g.add(b.mesh())
  return g
}
function circuitPaint(c, w) {
  // Draw the markings once into the landscape UVs. No per-line meshes.
  c.fillStyle = '#394866'
  c.fillRect(0, 0, w, w)
  c.save()
  c.scale(w / 84, w / 84)
  c.translate(42, 42)
  const random = rng(836)
  function road(x, y, a, b, color, width, dashes = []) {
    c.strokeStyle = color
    c.lineWidth = width
    c.setLineDash(dashes)
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.stroke()
  }
  function circle(r, color, width, dashes = []) {
    c.setLineDash(dashes)
    c.lineWidth = width
    c.strokeStyle = color
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.stroke()
  }
  for (const s of [-1, 1]) {
    c.fillStyle = '#566788'
    c.fillRect(s * 32 - 5, -26, 10, 52)
    c.fillStyle = '#32435f'
    c.fillRect(s * 32 - 4.4, -26, 8.8, 52)
    for (const k of [-1, 1]) road(s * 32 + k * 4.7, -26, s * 32 + k * 4.7, 26, '#ffb356', 0.19)
    road(-38, s * 26, 38, s * 26, '#949dbd', 0.19, [2, 0.7])
    road(s * 5, 11, s * 5, 35, '#b4c5cc', 0.12, [2.7, 0.22])
    road(s * 5, -11, s * 5, -35, '#b4c5cc', 0.12, [2.7, 0.22])
    c.fillStyle = '#49617b'
    c.fillRect(-4.9, s === 1 ? 10 : -34, 9.8, 24)
    for (let i = -1; i <= 1; i += 2) {
      road(5 * s, 11 * i, 5 * s, 19 * i, '#76f6f3', 0.28)
      road(5.4 * s, 11 * i, 5.4 * s, 19 * i, '#203958', 0.16)
    }
  }
  circle(8.15, '#6d7897', 5.1)
  circle(8.15, '#344761', 4.36)
  circle(8.15, '#9fadc1', 0.17, [1.1, 1.23])
  circle(5.7, '#51f6ff', 0.19)
  circle(3.95, '#ffe087', 0.36, [1.24, 0.31])
  for (let i = -39; i <= 39; i += 3) {
    for (let j = -39; j <= 39; j += 3) {
      c.fillStyle = random() < 0.5 ? '#1c34502e' : '#d5ddeb0b'
      c.fillRect(i, j, 3, 3)
      c.fillStyle = '#1627435c'
      c.fillRect(i, j, 3, 0.061)
      c.fillRect(i, j, 0.061, 3)
      c.fillStyle = '#c2dbea57'
      c.fillRect(i - 0.15, j, 0.34, 0.056)
      c.fillRect(i, j - 0.15, 0.056, 0.34)
    }
  }
  for (const o of BLOCKS) {
    const x = o.x - o.w,
      z = o.z - o.d
    c.fillStyle = '#1c2b4885'
    c.fillRect(x, z - 1, o.w * 2 + 1.27, o.d * 2 + 1)
    c.fillStyle = '#1625439c'
    c.fillRect(x - 0.53, z - 0.53, o.w * 2 + 1.06, o.d * 2 + 1.06)
    c.setLineDash([0.59, 0.31])
    c.strokeStyle = '#839dbe'
    c.lineWidth = 0.094
    c.strokeRect(x - 0.69, z - 0.69, o.w * 2 + 1.38, o.d * 2 + 1.38)
  }
  for (const p of LANES) {
    c.save()
    c.translate(p.x, p.z)
    if (p.z < 0) c.rotate(Math.PI)
    c.fillStyle = '#0f3753'
    c.fillRect(-3, -2.75, 6, 5.5)
    for (let i = 0; i < 3; i++) {
      const y = 1.76 - i * 1.54
      polygon(
        c,
        ['#3982b9', '#35dfe8', '#c7fffc'][i],
        [-2.5, y],
        [0, y - 1.21],
        [2.5, y],
        [2.5, y + 0.69],
        [0, y - 0.52],
        [-2.5, y + 0.69],
      )
    }
    c.restore()
  }
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2)
    road(-38, 37.7, 38, 37.7, '#eea54c', 0.32, [1.8, 0.46])
    c.fillStyle = '#bbd9e894'
    c.font = '900 2.7px sans-serif'
    c.textAlign = 'center'
    c.fillText('0' + (i + 1), 0, 36.5)
  }
  c.restore()
}
function ground() {
  const map = texture(2048, 2048, circuitPaint)
  map.anisotropy = 4
  const g = new T.PlaneGeometry(84, 84, 84, 84).rotateX(-Math.PI / 2)
  const v = g.attributes.position,
    col = []
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i),
      y = heightAt(x, z)
    v.setY(i, y - 0.017)
    const side = (heightAt(x + 1, z) - heightAt(x - 1, z)) * 0.25
    const lift = 0.93 + side + y * 0.11
    col.push(lift, lift + 0.025, lift + 0.045)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  return new T.Mesh(g, new T.MeshBasicMaterial({ map, vertexColors: true }))
}
function orbitalGate() {
  const center = new T.Group(),
    core = new Batch()
  core.add(new T.IcosahedronGeometry(1.04, 0), 0x3cbed2, 1)
  core.cyl(0, 0, 0, 1.05, 0.12, 0xafffff, 'y', 12, 2)
  for (const s of [-1, 1]) {
    core.cyl(0, s * 0.87, 0, 0.47, 0.14, ink, 'y', 10)
    core.cyl(0, s * 1.055, 0, 0.18, 0.3, light, 'y', 10, 2)
  }
  center.add(core.mesh())
  for (let i = 0; i < 2; i++) {
    const b = new Batch(),
      r = 1.98 + i * 0.52,
      k = i ? 5 : 3
    for (let j = 0; j < k; j++) {
      b.ring(r - 0.12, r + 0.16, 0, ink, (j * TAU) / k, TAU / k - 0.15, 1)
      b.ring(r - 0.06, r + 0.09, 0.01, i ? 0xffb551 : light, (j * TAU) / k, TAU / k - 0.2)
      const a = (j * TAU) / k
      b.box(Math.cos(a) * r, 0.05, -Math.sin(a) * r, 0.29, 0.29, 0.29, i ? light : amber, 2)
    }
    const m = b.mesh()
    m.material.side = T.DoubleSide
    m.rotation.x = i ? 0.55 : 1.2
    center.add(m)
  }
  return center
}
function laneGates(b) {
  for (const s of [-1, 1]) {
    const x = s * 32,
      z = -s * 6,
      y = heightAt(x, z)
    // Outside the driveable strip or anchored to existing cover.
    for (const side of [-1, 1]) {
      const col = s === 1 ? 0xff9956 : 0x54e5ff
      const px = x + side * (s === side ? 7.55 : 6.6)
      b.box(px, y + 3, z, 0.82, 8.8, 0.84, ink)
      b.box(px - side * 0.46, y + 4.5, z, 0.13, 5.3, 0.86, col, 2)
      b.box(px - side * 1.2, y + 7.44, z, 0.86, 3.95, 0.99, frame, 1, side * 0.92)
      b.box(px - side * 1.17, y + 7.19, z, 0.21, 3.69, 1.08, col, 2, side * 0.92)
    }
    b.box(x, y + 8.44, z, 9.34, 0.71, 0.88, ink)
    b.box(x, y + 8.38, z, 6.91, 0.24, 0.93, light, 2)
    for (let j = -1; j < 2; j++) b.box(x + j * 0.85, y + 8.9, z, 0.52, 0.47, 0.69, amber, 2)
  }
}
function mapBlock(o, i) {
  const b = new Batch(),
    w = o.w * 2,
    d = o.d * 2,
    h = o.height
  const accent = [0xff8238, 0x31c6ff, 0xd466b5, 0xffb03d][i % 4]
  b.shell(ink, [
    [0.01, w + 0.46, d + 0.46, 0.43],
    [0.38, w + 0.46, d + 0.46, 0.43],
    [0.65, w, d, 0.38],
  ])
  b.shell(slate, [
    [0.45, w, d, 0.38],
    [h - 0.3, w, d, 0.38],
    [h, w - 0.42, d - 0.42, 0.32],
  ])
  b.shell(frame, [
    [h - 0.44, w + 0.09, d + 0.09, 0.44],
    [h - 0.25, w + 0.16, d + 0.16, 0.42],
    [h, w - 0.12, d - 0.12, 0.33],
  ])
  b.shell(ink, [
    [h, w - 0.52, d - 0.52, 0.25],
    [h + 0.045, w - 0.52, d - 0.52, 0.25],
  ])
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      b.box(s * (o.w - 0.61), h / 2, k * o.d, 0.352, h - 0.64, 0.137, ink)
      b.box(s * (o.w - 0.61), h * 0.66, k * (o.d + 0.08), 0.17, h * 0.45, 0.041, accent, 2)
      b.box(s * o.w, h / 2, k * (o.d - 0.62), 0.136, h - 0.64, 0.352, ink)
      b.box(s * (o.w + 0.077), h * 0.66, k * (o.d - 0.62), 0.045, h * 0.45, 0.142, accent, 2)
    }
    const ww = w - 1.6,
      dd = d - 1.6
    b.box(0, h * 0.55, o.d * s, ww, h * 0.55, 0.08, frame)
    b.box(o.w * s, h * 0.55, 0, 0.08, h * 0.55, dd, frame)
    b.box(0, h * 0.66, o.d * s + s * 0.05, ww, 0.26, 0.05, accent)
    b.box(o.w * s + s * 0.05, h * 0.66, 0, 0.05, 0.26, dd, accent)
    b.box(0, 0.37, (o.d + 0.24) * s, ww, 0.08, 0.04, accent, 2)
    b.box((o.w + 0.24) * s, 0.37, 0, 0.04, 0.08, dd, accent, 2)
    for (let k = -1; k <= 1; k++) {
      b.box(k * 0.35, h * 0.45, (o.d + 0.071) * s, 0.155, h * 0.19, 0.043, ink, 0, -0.35)
      b.box((o.w + 0.071) * s, h * 0.45, k * 0.35, 0.044, h * 0.19, 0.155, ink, 0, 0, 0.35)
    }
  }
  let rise = 0
  for (const x of [-o.w, 0, o.w])
    for (const z of [-o.d, 0, o.d]) rise = Math.max(rise, heightAt(o.x + x, o.z + z))
  if (rise > 0.01) b.box(0, -rise / 2, 0, w, rise + 0.08, d, ink)
  // Alternate low energy depots and taller vent stacks.
  if (i % 3 === 1) {
    for (let k = -1; k <= 1; k++) {
      const x = w > d ? k * 1.55 : 0,
        z = d >= w ? k * 1.55 : 0
      b.cyl(x, h + 0.26, z, 0.79, 0.44, slate, 'y', 8)
      b.cyl(x, h + 0.51, z, 0.71, 0.09, accent, 'y', 8, 2)
      b.cyl(x, h + 0.62, z, 0.62, 0.14, ink, 'y', 8)
    }
  } else if (i % 3 === 0) {
    b.box(0, h + 0.24, 0, w * 0.73, 0.43, d * 0.71, slate)
    b.box(0, h + 0.47, 0, w * 0.72, 0.11, d * 0.7, frame)
    b.box(0, h + 0.54, 0, w * 0.51, 0.04, 0.21, accent, 2)
  }
  const mesh = b.mesh()
  mesh.position.set(o.x, rise, o.z)
  return mesh
}
function arena() {
  const g = new T.Group(),
    b = new Batch(),
    walls = [],
    edges = []
  const orbital = orbitalGate()
  g.add(ground(), orbital)
  laneGates(b)
  for (let i = 0; i < 4; i++) {
    const section = new T.Group(),
      c = new Batch()
    section.rotation.y = (i * TAU) / 4
    section.add(new T.Mesh(new T.BoxGeometry(81, 2.5, 0.94), new T.MeshBasicMaterial({ color: 0x33476a })))
    section.children[0].position.set(0, 1.25, -EDGE - 0.73)
    for (let k = -4; k <= 4; k++) {
      const x = k * 9
      c.box(x, 1.5, -EDGE - 0.45, 8.85, 1.45, 0.65, frame)
      c.box(x, 2.51, -EDGE - 0.63, 8.82, 0.21, 0.95, ink)
      c.box(x, 2.518, -EDGE - 0.12, 8.62, 0.082, 0.08, i % 2 ? light : amber, 2)
      c.box(x, 1.24, -EDGE - 0.063, 4.02, 0.13, 0.115, slate)
      c.box(x + 4.4, 1.49, -EDGE - 0.16, 0.57, 3.12, 0.52, ink)
      c.box(x + 4.4, 2.76, -EDGE + 0.13, 0.32, 0.49, 0.11, amber, 2)
      if (k % 2 === 0) beacon(c, x, -45, k % 4 === 0 ? 12 : 7, k > 0 ? 1 : -1)
    }
    // Each district has a distinct skyline and matching gate lights.
    const band = [0x42efe4, 0xff9457, 0xff6eb8, 0xa2bfff][i]
    for (const s of [-1, 1]) {
      const x = s * 15
      c.shell(ink, [
        [0, 6, 7, 1, -48, x],
        [10, 4.5, 6, 1, -48, x],
        [13, 3.8, 5, 0.76, -48, x + s * 0.7],
      ])
      for (let j = 0; j < 4; j++) c.box(x, 5 + j * 1.46, -44.65, 3.72, 0.21, 0.24, band, 2)
      c.box(x, 10.22, -44.7, 2.22, 4.19, 0.44, slate)
      for (let n = 0; n <= i; n++) c.box(x + (n - i / 2) * 0.44, 10.26, -44.46, 0.249, 2.19, 0.12, band, 2)
    }
    section.add(c.mesh())
    g.add(section)
    edges.push(section)
  }
  const random = rng(950)
  for (let i = 0; i < 50; i++) {
    const a = (TAU * i) / 50,
      h = 4 + random() * 19,
      r = 57 + random() * 20,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    b.cyl(x, (h - 12) / 2, z, 3 + random() * 4, h + 12, 0x645d88, 'y', 5, 0, 1 + random() * 3)
    if (i % 3) continue
    b.cyl(x, h, z, 0.134, 5, ink, 'y', 5)
    b.cyl(x, h + 2.55, z, 0.29, 0.26, amber, 'y', 6, 2)
  }
  for (const s of [-1, 1]) {
    // The two launch pylons mark the approach to the floating core.
    const x = s * 6,
      z = s * 5
    const h = heightAt(x, z) + 2.7
    b.cyl(x, h + 0.34, z, 0.89, 0.79, ink, 'y', 8)
    b.cyl(x, h + 0.78, z, 0.73, 0.14, light, 'y', 8, 2)
    b.cyl(x, h + 1.48, z, 0.43, 1.33, frame, 'y', 8, 1, 0.33)
    b.cyl(x, h + 2.18, z, 0.27, 0.35, amber, 'y', 8, 2)
  }
  for (const [i, o] of BLOCKS.entries()) {
    const m = mapBlock(o, i)
    walls.push(m)
    g.add(m)
  }
  g.add(b.mesh())
  return { g, walls, edges, orbital }
}
export const powerShapes = [
  'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  'M12 2 3 6v5c0 5 4 9 9 11 5-2 9-6 9-11V6Z',
  'M2 5h6l6 7-6 7H2l6-7Zm9 0h5l6 7-6 7h-5l6-7Z',
  'M14 1 4 14h7l-1 9 10-13h-7Z',
]
function powerMaps() {
  return POWERS.map(({ color }, i) => {
    const col = '#' + color.toString(16).padStart(6, '0')
    return texture(128, 128, (c, w) => {
      gradient(c, 64, 64, 64, [
        [0, col + '99'],
        [1, col + '00'],
      ])
      c.translate(64, 64)
      c.rotate(Math.PI / 4)
      c.fillStyle = '#192342'
      c.strokeStyle = col
      c.lineWidth = 5
      c.beginPath()
      c.roundRect(-38, -38, 76, 76, 11)
      c.fill()
      c.stroke()
      c.rotate(-Math.PI / 4)
      c.scale(2.29, 2.29)
      c.translate(-12, -12)
      c.fillStyle = col
      c.fill(new Path2D(powerShapes[i]))
    })
  })
}
export class Stage {
  constructor(scene) {
    this.scene = scene
    this.sky = makeSky()
    this.hangar = garage()
    this.arena = null
    this.glow = haze()
    this.scene.add(this.sky, this.hangar)
    const random = rng(167),
      points = []
    for (let i = 0; i < 145; i++) points.push(random() * 21 - 10, random() * 8 - 0.3, random() * 10 - 8)
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    this.dust = new T.Points(
      geometry,
      new T.PointsMaterial({
        color: 0xffe6bc,
        size: 0.045,
        map: this.glow,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    this.hangar.add(this.dust)
  }
  initArena(pickups) {
    if (this.arena) return
    const { g, walls, edges, orbital } = arena()
    this.orbital = orbital
    this.arena = g
    this.walls = walls
    this.edges = edges
    const maps = powerMaps()
    this.items = pickups.map((p) => {
      const c = new Batch(),
        col = POWERS[p.type].color
      c.cyl(0, 0.067, 0, 1.1, 0.12, ink)
      c.ring(0.92, 1.08, 0.14, col)
      c.ring(0.59, 0.66, 0.15, col)
      const base = c.mesh(),
        icon = new T.Sprite(new T.SpriteMaterial({ map: maps[p.type], transparent: true, depthWrite: false }))
      icon.scale.setScalar(1.95)
      base.position.set(p.x, heightAt(p.x, p.z), p.z)
      base.rotation.z = Math.atan((heightAt(p.x + 1, p.z) - heightAt(p.x - 1, p.z)) * 0.5)
      base.rotation.x = -Math.atan((heightAt(p.x, p.z + 1) - heightAt(p.x, p.z - 1)) * 0.5)
      base.add(icon)
      g.add(base)
      return base
    })
    this.scene.add(g)
  }
  update(camera, t, match, focus) {
    this.sky.position.copy(camera.position)
    this.sky.position.y += match ? 7 : -9
    this.hangar.visible = !match
    if (this.arena) this.arena.visible = !!match
    if (!match) {
      this.dust.position.y = Math.sin(t * 0.6) * 0.52
      this.dust.rotation.y = t * 0.032
      return
    }
    this.orbital.position.y = 8 + 0.21 * Math.sin(t * 1.44)
    this.orbital.rotation.y = t * 0.42
    this.orbital.children[1].rotation.z = t * 1.32
    this.orbital.children[2].rotation.z = -t * 0.84
    const { x, z } = camera.position
    // Leave the chase camera a clear view when it passes through the floating rings.
    this.orbital.visible = Math.hypot(x, z) > 4.6
    const depth = [-z, -x, z, x]
    this.edges.forEach((edge, i) => (edge.visible = depth[i] < EDGE))
    this.items.forEach((base, i) => {
      base.visible = !match.pickups[i].wait
      base.children[0].position.y = 1.33 + 0.19 * Math.sin(3 * t + i)
    })
    for (let i = 0; i < this.walls.length; i++) {
      const m = this.walls[i],
        o = BLOCKS[i]
      const hidden = focus(o)
      if (hidden !== m.material.transparent) {
        m.material.transparent = hidden
        m.material.depthWrite = !hidden
        m.material.uniforms.fade.value = hidden ? 0.13 : 1
        m.material.needsUpdate = true
      }
    }
  }
}
