/** Offline arcade rules. Units are game-space coordinates and simulation seconds. */
export const HULLS = [
  {
    name: 'Вектор',
    role: 'Средний',
    hp: 150,
    speed: 11.2,
    turn: 5.7,
    accel: 10,
    width: 1.24,
    perk: 'Регенерация',
    info: 'После 5 с без урона восстанавливает 5 брони в секунду.',
    accent: 0x67edff,
  },
  {
    name: 'Искра',
    role: 'Лёгкий',
    hp: 115,
    speed: 14.5,
    turn: 7.6,
    accel: 15,
    width: 1.03,
    perk: 'Рывок',
    info: 'Каждый подобранный бонус даёт +30% скорости на 2 с.',
    accent: 0xcaff4e,
  },
  {
    name: 'Атлас',
    role: 'Тяжёлый',
    hp: 210,
    speed: 8.6,
    turn: 3.9,
    accel: 6,
    width: 1.42,
    perk: 'Энергоблок',
    info: 'После каждого возрождения поглощает первые 30 урона.',
    accent: 0xffad42,
  },
]
export const GUNS = [
  {
    name: 'Пульс',
    role: 'Плазма',
    hit: 38,
    delay: 0.64,
    speed: 42,
    color: 0x42ebff,
    perk: 'Эхо',
    info: 'Каждый третий импульс усилен до 54 урона.',
  },
  {
    name: 'Дуэт',
    role: 'Двойной импульс',
    hit: 17,
    delay: 0.55,
    speed: 51,
    color: 0xffb533,
    perk: 'Двойка',
    info: 'Два быстрых импульса за одно нажатие. По 17 урона каждый.',
  },
  {
    name: 'Нова',
    role: 'Сверхзаряд',
    hit: 78,
    delay: 1.48,
    speed: 35,
    color: 0xdb76ff,
    perk: 'Волна',
    info: 'При попадании наносит ещё 32 урона соседним соперникам.',
  },
]
export const PAINTS = [
  { name: 'Бирюза', color: 0x16c9cd, xp: 0 },
  { name: 'Манго', color: 0xff9635, xp: 0 },
  { name: 'Ирис', color: 0x9567ff, xp: 0 },
  { name: 'Коралл', color: 0xfe4265, xp: 200 },
  { name: 'Лайм', color: 0xb4e62c, xp: 600 },
  { name: 'Полярный', color: 0xdfecff, xp: 1200 },
]
export const RANKS = [
  ['Новобранец', 0],
  ['Пилот', 200],
  ['Ветеран', 600],
  ['Эксперт', 1200],
  ['Ас', 2000],
  ['Мастер', 3200],
  ['Элита', 5000],
  ['Легенда', 8000],
]
export const rankFor = (xp) => RANKS.reduce((n, [, goal], i) => (xp >= goal ? i : n), 0)
export const POWERS = [
  { name: 'Ремонт', icon: 'heal', color: 0x52ee9a, duration: 0, text: 'Восстанавливает 50% брони' },
  { name: 'Щит', icon: 'shield', color: 0x46c9ff, duration: 5, text: 'Защищает от урона на 5 с' },
  { name: 'Турбо', icon: 'boost', color: 0xffb345, duration: 6, text: 'Ускоряет корпус на 6 с' },
  { name: 'Разряд', icon: 'bolt', color: 0xc689ff, duration: 6, text: 'Удваивает темп огня на 6 с' },
]
export const LIMIT = 8,
  DURATION = 150,
  POINTS = 100,
  EDGE = 39,
  RADIUS = 1.43
export const clamp = (x, l, h) => Math.max(l, Math.min(x, h))
export const delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export const towards = (a, b, step) => a + clamp(delta(a, b), -step, step)
export const angle = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
// The deck, both banked side lanes and their ramps form a continuous surface.
// All arcade actors and effects sample the same field. There are no drop edges.
function ramp(a, b, n) {
  const u = clamp((n - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
export function heightAt(x, z) {
  const a = Math.abs(x),
    b = Math.abs(z)
  const deck = 1.95 * ramp(17, 6, a) * ramp(19, 6, b)
  const lanes = 2.7 * ramp(22, 31, a) * ramp(25, 10, b)
  return deck + lanes
}
export const LANES = [-32, 32].flatMap((x) => [-17, 17].map((z) => ({ x, z })))
export const BLOCKS = []
// Offset gates, two split lanes and a broken ring in the middle.
for (const sign of [-1, 1]) {
  for (const [x, z, w, d, height] of [
    [-16, 21, 12, 4, 3.8],
    [13, 21, 5, 9, 3.0],
    [-26, 8, 4, 11, 4.2],
    [24, 14, 7, 4, 2.7],
    [-7, 6, 5, 5, 3.4],
    [6, 5, 8, 3, 2.7],
    [-10, 31, 4, 4, 2.6],
    [27, 29, 6, 5, 3.1],
    [17, -3, 4, 7, 3.7],
  ])
    BLOCKS.push({ x: sign * x, z: sign * z, w: w / 2, d: d / 2, height })
}
export const startPoints = [
  [0, 31],
  [0, 13],
  [-32, -11],
  [17, -27],
  [-13, -11],
  [32, 9],
  [0, -32],
  [32, -31],
  [-30, 29],
  [33, -8],
  [-33, 0],
  [22, 23],
  [-22, -21],
]
const drops = [
  [1.94, 22, 1],
  [-1.94, -22, 1],
  [0, 0, 3],
  [-15, 12, 2],
  [15, -12, 2],
  [32, 20, 0],
  [-32, -20, 0],
  [14, 31, 3],
  [-14, -31, 3],
  [24, 4, 0],
  [-24, -4, 0],
  [-29, 22, 1],
  [29, -22, 1],
  [8, -13, 0],
  [-8, 13, 0],
]

// Segment vs inflated level geometry. Used by movement planning and the chase camera.
export function crosses(a, b, o, pad = 0) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    x = a.x - o.x,
    z = a.z - o.z
  const w = o.w + pad,
    d = o.d + pad
  if (Math.abs(x) > w && Math.abs(b.x - o.x) > w && x * (b.x - o.x) > 0) return false
  if (Math.abs(z) > d && Math.abs(b.z - o.z) > d && z * (b.z - o.z) > 0) return false
  return Math.abs(x * dz - z * dx) <= w * Math.abs(dz) + d * Math.abs(dx)
}
function clear(a, b, pad = 0.18) {
  return !BLOCKS.some((o) => crosses(a, b, o, pad))
}
const corners = []
for (const b of BLOCKS)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const p = { x: b.x + i * (b.w + 1.86), z: b.z + j * (b.d + 1.86) }
      if (clear(p, p, RADIUS)) corners.push(p)
    }
const links = corners.map((a) =>
  corners.map((b, i) => [i, clear(a, b, RADIUS) ? dist(a, b) : Infinity]).filter(([, d]) => isFinite(d)),
)
function nextCorner(a, b) {
  if (clear(a, b, RADIUS)) return b
  // Follow the shortest walk through visible corners. Re-evaluate as rivals move.
  const costs = corners.map((v) => (clear(a, v, RADIUS - 0.02) ? dist(a, v) : Infinity))
  const first = corners.slice(),
    used = []
  let best = Infinity,
    point
  for (let n = 0; n < corners.length; n++) {
    let i = -1,
      cost = best
    for (let k = 0; k < corners.length; k++)
      if (!used[k] && costs[k] < cost) {
        i = k
        cost = costs[k]
      }
    if (i === -1) break
    used[i] = true
    const total = cost + dist(corners[i], b)
    if (total < best && clear(corners[i], b, RADIUS - 0.02)) {
      point = first[i]
      best = total
    }
    for (const [j, d] of links[i])
      if (cost + d < costs[j]) {
        costs[j] = cost + d
        first[j] = first[i]
      }
  }
  return point || b
}

export function constrain(t) {
  const edge = EDGE - RADIUS
  t.x = clamp(t.x, -edge, edge)
  t.z = clamp(t.z, -edge, edge)
  for (const o of BLOCKS) {
    const dx = t.x - clamp(t.x, o.x - o.w, o.x + o.w),
      dz = t.z - clamp(t.z, o.z - o.d, o.z + o.d)
    const length = Math.hypot(dx, dz)
    if (length && length < RADIUS) {
      t.x += dx * (RADIUS / length - 1)
      t.z += dz * (RADIUS / length - 1)
    }
  }
}
function spawn(t, p) {
  Object.assign(t, {
    x: p[0],
    z: p[1],
    vx: 0,
    vz: 0,
    yaw: Math.atan2(-p[0], p[1]),
    aim: Math.atan2(-p[0], p[1]),
    hp: HULLS[t.hull].hp,
    respawn: 0,
    protection: 2.2,
    flash: 0,
    cooldown: 0,
    recoil: 0,
    side: 1,
    active: [0, 0, 0, 0],
    target: null,
    waypoint: null,
    decision: 0,
    elapsed: 0,
    tread: 0,
    left: 0,
    right: 0,
    drift: 0,
    moving: 0,
    boost: 0,
    laneCooldown: 0,
    barrier: t.hull === 2 ? 30 : 0,
    quiet: 0,
    repair: 0,
    charge: 0,
    followUp: 0,
    reload: 0,
    focus: 'search',
  })
}
export class Match {
  constructor(profile = {}, random = Math.random) {
    this.random = random
    this.time = DURATION
    this.finished = false
    this.shots = []
    this.events = []
    this.pickups = drops.map(([x, z, type]) => ({ x, z, type, wait: 0 }))
    // Every completed round changes the bots' builds, keeping all three classes in play.
    const rotation = (profile.matches || 0) % 3
    const bots = [
      ['Фантом', 1, 1, 3],
      ['Кобальт', 2, 2, 2],
      ['Барс', 0, 0, 1],
      ['Рокси', 1, 2, 4],
      ['Вольт', 2, 1, 5],
    ]
    this.tanks = [
      [profile.name || 'Пилот 07', profile.hull || 0, profile.gun || 0, profile.paint || 0],
      ...bots,
    ].map(([name, hull, gun, paint], id) => {
      const t = {
        id,
        name,
        hull: id ? (hull + rotation * 2) % HULLS.length : hull,
        gun: id ? (gun + rotation) % GUNS.length : gun,
        paint,
        kills: 0,
        deaths: 0,
        supply: [1, 1, 1, 1],
        bias: random() * 6.28,
      }
      spawn(t, startPoints[id])
      return t
    })
    this.player = this.tanks[0]
  }
  order() {
    return this.tanks.slice().sort((a, b) => b.kills - a.kills || a.deaths - b.deaths || a.id - b.id)
  }
  use(t, i) {
    if (this.finished || t.respawn || !t.supply[i] || t.active[i] > 0) return false
    if (i === 0) {
      const max = HULLS[t.hull].hp
      if (t.hp >= max) return false
      t.hp = Math.min(max, t.hp + Math.ceil(max * 0.5))
    }
    t.active[i] = POWERS[i].duration
    t.supply[i]--
    this.events.push({ kind: 'activate', t, i })
    return true
  }
  rival(t, view, cone, retain = false) {
    let best = Infinity,
      choice = null
    for (const b of this.tanks) {
      if (t === b || b.respawn) continue
      const d = dist(t, b),
        turn = Math.abs(delta(view, angle(t, b)))
      const same = retain && b === t.target
      if (d > 43 || turn > cone + (same ? 0.09 : 0)) continue
      const cost = d + turn * (t.id ? 2 : 25) + (b.protection || b.active[1] ? 170 : 0) - (same ? 8 : 0)
      if (cost < best && clear(t, b)) {
        best = cost
        choice = b
      }
    }
    return choice
  }
  playerControls(t, input, dt) {
    const { yaw = 0, auto = false, fire = false, assist = 0.65 } = input
    const target = auto ? this.rival(t, yaw, assist, true) : null
    t.target = target
    let aim = yaw,
      ready = false
    t.focus = auto ? 'search' : 'manual'
    if (target) {
      const drift = Math.min(0.48, dist(t, target) / GUNS[t.gun].speed) * 0.8
      const ghost = { x: target.x + target.vx * drift, z: target.z + target.vz * drift }
      aim = angle(t, clear(t, ghost) ? ghost : target)
      t.focus = target.protection || target.active[1] ? 'shield' : 'follow'
    }
    t.aim = towards(t.aim, aim, dt * 8)
    if (t.focus === 'follow' && Math.abs(delta(t.aim, aim)) < 0.06) {
      ready = true
      t.focus = t.cooldown ? 'reload' : 'locked'
    }
    return { ...input, fire: fire || ready, automated: !fire && ready }
  }
  bot(t, dt) {
    if (t.decision <= 0) {
      t.decision = 0.22 + this.random() * 0.16
      const near = this.rival(t, t.aim, Math.PI)
      t.target = near
      const others = this.tanks.filter((b) => b !== t && !b.respawn)
      let goal = near || others.sort((a, b) => dist(t, a) - dist(t, b))[0] || { x: 0, z: 0 }
      const item = this.pickups.find(
        (p) =>
          p.wait === 0 &&
          dist(t, p) < 10 &&
          t.supply[p.type] < 2 &&
          (p.type !== 0 || t.hp < HULLS[t.hull].hp * 0.65),
      )
      if (item && (!near || dist(t, item) < 5)) goal = item
      t.waypoint = nextCorner(t, goal)
      if (t.hp < HULLS[t.hull].hp * 0.34) this.use(t, 0)
      if (near && t.hp < 65 && this.random() < 0.14) this.use(t, 1)
      if (near && this.random() < 0.04) this.use(t, 3)
      if (!near && this.random() < 0.2) this.use(t, 2)
    }
    t.decision -= dt
    const b = t.target,
      p = t.waypoint || t,
      d = dist(t, p)
    let heading = angle(t, p),
      power = 0.78,
      fire = false
    if (b && !b.respawn) {
      const wobble = Math.sin(t.elapsed * 2.9 + t.bias) * 0.09
      const a = angle(t, b) + wobble
      t.aim = towards(t.aim, a, 3.2 * dt)
      fire =
        t.elapsed > 1.3 && !b.protection && !b.active[1] && Math.abs(delta(t.aim, a)) < 0.12 && clear(t, b)
      if (p === b && d < 15) {
        heading += (d < 7 ? 2.45 : 1.2) * Math.sign(Math.sin(t.bias + t.elapsed * 0.85))
        power = 0.5
      }
    } else t.aim = towards(t.aim, heading, 2.8 * dt)
    return { x: Math.sin(heading) * power, z: -Math.cos(heading) * power, fire, automated: true }
  }
  drive(t, input, dt) {
    const { x = 0, z = 0, fire = false } = input,
      body = HULLS[t.hull],
      speed = body.speed * (t.active[2] ? 1.58 : t.boost ? 1.3 : 1)
    const oldYaw = t.yaw
    const mag = Math.hypot(x, z)
    let targetSpeed = 0
    if (mag > 0.06) {
      let dir = Math.atan2(x, -z)
      const reverse = Math.abs(delta(t.yaw, dir)) > 2.22
      if (reverse) dir += Math.PI
      t.yaw = towards(t.yaw, dir, body.turn * dt)
      targetSpeed =
        Math.min(1, mag) * speed * (reverse ? -0.87 : 1) * Math.max(0, Math.cos(delta(t.yaw, dir)))
    }
    const a = 1 - Math.exp(-body.accel * dt)
    t.vx += (Math.sin(t.yaw) * targetSpeed - t.vx) * a
    t.vz += (-Math.cos(t.yaw) * targetSpeed - t.vz) * a
    const ox = t.x,
      oz = t.z
    t.x += t.vx * dt
    t.z += t.vz * dt
    constrain(t)
    // Use actual displacement after wall contact. Positive yaw turns right.
    const spin = delta(oldYaw, t.yaw),
      mid = oldYaw + spin * 0.5
    const travel = (t.x - ox) * Math.sin(mid) - (t.z - oz) * Math.cos(mid)
    const rise = heightAt(t.x, t.z) - heightAt(ox, oz)
    const stride = Math.sign(travel) * Math.hypot(travel, rise)
    t.tread += stride
    t.left += stride + body.width * spin
    t.right += stride - body.width * spin
    t.drift += (spin / dt - t.drift) * 0.16
    t.moving = stride / dt
    if (!t.laneCooldown && LANES.some((p) => Math.abs(t.x - p.x) < 3.1 && Math.abs(t.z - p.z) < 1.35)) {
      t.laneCooldown = 5
      t.boost = Math.max(t.boost, 1.9)
      this.events.push({ kind: 'lane', t })
    }
    for (const p of this.pickups)
      if (!p.wait && dist(p, t) < 2.05 && t.supply[p.type] < 3) {
        t.supply[p.type]++
        if (t.hull === 1) t.boost = 2
        p.wait = 11
        this.events.push({ kind: 'collect', t, i: p.type })
      }
    if (t.followUp > 0) {
      t.followUp = Math.max(0, t.followUp - dt)
      if (!t.followUp) {
        const b = t.target
        if (
          !t.pairedAuto ||
          (b && !b.respawn && !b.protection && !b.active[1] && clear(t, b) && input.automated)
        )
          this.launch(t, 1)
      }
    }
    if (fire && !t.cooldown) {
      const g = GUNS[t.gun]
      t.cooldown = t.reload = (g.delay * (t.id ? 1.48 : 1)) / (t.active[3] ? 2 : 1)
      if (t.gun === 1) {
        t.followUp = 0.1
        t.pairedAuto = !!input.automated
      }
      this.launch(t, t.gun === 1 ? -1 : 0)
    }
  }
  launch(t, side) {
    t.recoil = 1
    t.side = side
    if (t.gun === 0) t.charge = (t.charge + 1) % 3
    const offset = side * 0.55
    const shot = {
      owner: t,
      x: t.x + Math.cos(t.aim) * offset,
      z: t.z + Math.sin(t.aim) * offset,
      dx: Math.sin(t.aim),
      dz: -Math.cos(t.aim),
      life: 52,
      travel: 0,
      echo: t.gun === 0 && !t.charge,
    }
    this.shots.push(shot)
    this.events.push({ kind: 'fire', t, shot })
  }
  hit(t, b, damage, x, z) {
    const immune = !!(b.protection || b.active[1])
    let absorbed = 0
    if (!immune) {
      absorbed = Math.min(b.barrier, damage)
      b.barrier -= absorbed
      b.hp = Math.max(0, b.hp - damage + absorbed)
      b.quiet = b.repair = 0
      b.flash = 0.13
    }
    this.events.push({ kind: 'hit', x, z, b, t, immune, absorbed, damage: immune ? 0 : damage - absorbed })
    if (!b.hp) {
      b.deaths++
      b.respawn = 3
      t.kills++
      this.events.push({ kind: 'kill', x: b.x, z: b.z, b, t })
    }
    return !immune
  }
  advance(s, dt) {
    const t = s.owner,
      g = GUNS[t.gun],
      step = Math.min(g.speed * dt, s.life)
    s.travel += step
    s.life -= step
    const x = s.x + s.dx * step,
      z = s.z + s.dz * step
    const block = BLOCKS.find((o) => crosses(s, { x, z }, o, 0.08))
    s.x = x
    s.z = z
    if (block || Math.abs(x) > EDGE || Math.abs(z) > EDGE) {
      this.events.push({ kind: 'spark', x, z, color: g.color })
      return false
    }
    for (const b of this.tanks) {
      if (b === t || b.respawn || dist(s, b) > 1.55) continue
      const landed = this.hit(t, b, g.hit + (s.echo ? 16 : 0), x, z)
      if (t.gun === 2 && landed) {
        this.events.push({ kind: 'wave', x: b.x, z: b.z })
        for (const other of this.tanks) {
          if (other === b || other === t || other.respawn || dist(other, b) > 5.5 || !clear(b, other))
            continue
          this.hit(t, other, 32, other.x, other.z)
        }
      }
      return false
    }
    return s.life > 0
  }
  step(dt, input = {}) {
    if (this.finished) return
    this.time = Math.max(0, this.time - dt)
    for (const p of this.pickups) p.wait = Math.max(0, p.wait - dt)
    for (const t of this.tanks) {
      if (t.respawn > 0) {
        t.respawn -= dt
        if (t.respawn <= 0) {
          const safety = ([x, z]) =>
            Math.min(...this.tanks.filter((b) => b !== t && !b.respawn).map((b) => dist({ x, z }, b)), 38)
          spawn(t, startPoints.slice().sort((a, b) => safety(b) - safety(a))[0])
          this.events.push({ kind: 'spawn', t })
        }
        continue
      }
      t.elapsed += dt
      for (let i = 0; i < 4; i++) t.active[i] = Math.max(0, t.active[i] - dt)
      t.quiet += dt
      if (t.hull === 0 && t.quiet > 5 && t.hp < HULLS[t.hull].hp) {
        t.repair += dt * 5
        if (t.repair >= 1) {
          t.hp++
          t.repair--
        }
      }
      for (const key of ['cooldown', 'protection', 'flash', 'boost', 'laneCooldown'])
        t[key] = Math.max(0, t[key] - dt)
      t.recoil = Math.max(0, t.recoil - dt * 6)
      this.drive(t, t.id ? this.bot(t, dt) : this.playerControls(t, input, dt), dt)
      for (let j = 0; j < t.id; j++) {
        const b = this.tanks[j],
          d = dist(t, b)
        if (b.respawn || d >= RADIUS * 2) continue
        const m = (RADIUS * 2 - d) * 0.5
        const dx = d ? ((t.x - b.x) * m) / d : m,
          dz = d ? ((t.z - b.z) * m) / d : 0
        t.x += dx
        t.z += dz
        b.x -= dx
        b.z -= dz
        constrain(t)
        constrain(b)
      }
    }
    this.shots = this.shots.filter((s) => this.advance(s, dt))
    if (!this.time || this.tanks.some((t) => t.kills >= LIMIT)) {
      this.finished = true
      this.events.push({ kind: 'end' })
    }
  }
}
