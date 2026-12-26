import test from 'node:test'
import assert from 'node:assert/strict'
import {
  Match,
  BLOCKS,
  RADIUS,
  HULLS,
  heightAt,
  LANES,
  GUNS,
  EDGE,
  startPoints,
  crosses,
  rankFor,
  POINTS,
  LIMIT,
  DURATION,
  dist,
} from '../rules.js'

function game(profile = {}, seed = 5) {
  return new Match(profile, () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}
function run(m, seconds, input = {}) {
  for (let i = 0; i < seconds * 60 && !m.finished; i++) m.step(1 / 60, input)
}
function duel(profile = {}) {
  const m = game(profile)
  m.tanks.length = 2
  m.bot = () => ({})
  return m
}
test('every spawn, respawn option and item clears all walls', () => {
  const points = [...startPoints.map(([x, z]) => ({ x, z })), ...game().pickups]
  for (const p of points) {
    assert.ok(Math.max(Math.abs(p.x), Math.abs(p.z)) < EDGE - RADIUS)
    assert.ok(!BLOCKS.some((o) => crosses(p, p, o, RADIUS)))
  }
})
test('all nine combinations have the selected stats and rate of fire', () => {
  for (let hull = 0; hull < 3; hull++)
    for (let gun = 0; gun < 3; gun++) {
      const m = duel({ hull, gun })
      assert.equal(m.player.hp, HULLS[hull].hp)
      m.step(1 / 60, { fire: true })
      assert.equal(m.player.cooldown, GUNS[gun].delay)
      assert.equal(m.shots.length, 1)
    }
})
test('bot movement, bot vs bot, bot vs player, respawn, scoring and end', () => {
  const m = game(),
    initial = m.tanks.map((t) => ({ ...t }))
  run(m, 3)
  for (const b of m.tanks.slice(1)) assert.ok(dist(initial[b.id], b) > 2, b.name)
  run(m, DURATION)
  const kills = m.events.filter((e) => e.kind === 'kill')
  assert.ok(kills.some((e) => e.t.id && e.b.id))
  assert.ok(kills.some((e) => e.t.id && !e.b.id))
  assert.ok(m.events.some((e) => e.kind === 'spawn' && !e.t.id))
  assert.equal(
    m.tanks.reduce((n, t) => n + t.kills, 0),
    kills.length,
  )
  assert.equal(
    m.tanks.reduce((n, t) => n + t.deaths, 0),
    kills.length,
  )
  assert.ok(m.finished)
  assert.equal(m.order()[0].kills, LIMIT)
  const time = m.time
  m.step(1 / 60, { fire: true })
  assert.equal(m.time, time)
  assert.equal(m.events.filter((e) => e.kind === 'end').length, 1)
})
test('manual fire, auto-fire, protection and score thresholds', () => {
  const m = duel()
  run(m, 1, { fire: true })
  assert.equal(m.tanks[1].hp, HULLS[1].hp)
  run(m, 2)
  assert.equal(m.shots.length, 0)
  run(m, 3, { auto: true })
  assert.equal(m.player.kills, 1)
  assert.ok(m.tanks[1].respawn > 0)
  assert.equal(rankFor(m.player.kills * POINTS), 0)
  assert.equal(rankFor(2 * POINTS), 1)
  assert.equal(rankFor(599), 1)
  assert.equal(rankFor(600), 2)
  assert.equal(rankFor(8100), 7)
})
test('power-ups can be collected, stored, triggered, depleted and replenished', () => {
  const m = duel()
  const t = m.player
  assert.ok(!m.use(t, 0))
  t.hp = 5
  assert.ok(m.use(t, 0))
  assert.equal(t.hp, 80)
  for (const i of [1, 2, 3]) {
    assert.ok(m.use(t, i))
    assert.ok(t.active[i] > 0)
    assert.equal(t.supply[i], 0)
    assert.ok(!m.use(t, i))
  }
  m.step(1 / 60, { fire: true })
  assert.equal(t.cooldown, GUNS[0].delay / 2)
  const p = m.pickups[0]
  t.x = p.x
  t.z = p.z
  run(m, 0.1)
  assert.equal(t.supply[p.type], 1)
  assert.ok(p.wait)
  t.x = 0
  t.z = 30
  run(m, 12)
  assert.ok(t.active.every((n) => n === 0))
  assert.equal(p.wait, 0)
  assert.ok(m.use(t, 1))
})
test('vehicles slide against level boundaries and shots stop at obstacles', () => {
  const m = duel()
  Object.assign(m.player, { x: 13, z: 31 })
  Object.assign(m.tanks[1], { x: 13, z: 10 })
  run(m, 6, { z: -1, fire: true })
  assert.ok(m.player.z >= 25.5 + RADIUS - 0.001)
  assert.equal(m.tanks[1].hp, HULLS[1].hp)
  assert.ok(!m.rival(m.player, 0, 0.4))
  run(m, 4, { z: 1 })
  assert.ok(m.player.z <= EDGE - RADIUS)
})
test('timer produces final sorted scores, reset is clean', () => {
  const m = game()
  m.time = 0.4
  m.tanks[3].kills = 3
  m.tanks[1].kills = 3
  m.tanks[1].deaths = 1
  run(m, 1)
  assert.ok(m.finished)
  assert.equal(m.order()[0].id, 3)
  const next = game()
  assert.equal(next.time, DURATION)
  assert.equal(next.player.kills, 0)
  assert.ok(!next.finished)
})

test('completed rounds rotate bot loadouts while keeping the player build', () => {
  const rounds = [0, 1, 2, 3].map((matches) => game({ matches, hull: 2, gun: 1 }).tanks)
  for (const [player, ...bots] of rounds) {
    assert.equal(player.hull, 2)
    assert.equal(player.gun, 1)
    assert.equal(new Set(bots.map((t) => t.hull)).size, 3)
    assert.equal(new Set(bots.map((t) => t.gun)).size, 3)
  }
  for (let id = 1; id < 6; id++) {
    const builds = rounds.map((r) => [r[id].hull, r[id].gun].join('/'))
    assert.equal(new Set(builds).size, 3)
    assert.equal(builds[0], builds[3])
  }
})
test('independent tracks go forward, reverse, pivot and stop at contact', () => {
  const m = duel(),
    t = m.player
  run(m, 0.4, { z: -1 })
  assert.ok(t.left > 2 && Math.abs(t.left - t.right) < 0.001)
  const before = t.left
  run(m, 0.6, { z: 1 })
  assert.ok(t.left < before)
  run(m, 0.8)
  const delta = [t.left, t.right]
  m.step(1 / 60, { x: 1 })
  assert.ok(t.left > delta[0] && t.right < delta[1])
  Object.assign(t, { x: 13, z: 25.5 + RADIUS, yaw: 0, vx: 0, vz: 0 })
  const frozen = t.left
  run(m, 1, { z: -1 })
  assert.ok(Math.abs(t.left - frozen) < 0.001)
})
test('distinct passive skills for the three chassis', () => {
  const m = duel(),
    p = m.player
  p.hp = 100
  run(m, 4.9)
  assert.equal(p.hp, 100)
  run(m, 1.2)
  assert.ok(p.hp >= 105)
  const spark = duel({ hull: 1 }),
    pickup = spark.pickups[0]
  Object.assign(spark.player, { x: pickup.x, z: pickup.z })
  spark.step(1 / 60)
  assert.equal(spark.player.boost, 2)
  run(spark, 2.1)
  assert.equal(spark.player.boost, 0)
  const heavy = duel({ hull: 2 }),
    h = heavy.player
  h.protection = 0
  heavy.hit(heavy.tanks[1], h, 38, h.x, h.z)
  assert.equal(h.hp, 202)
  assert.equal(h.barrier, 0)
  heavy.hit(heavy.tanks[1], h, 38, h.x, h.z)
  assert.equal(h.hp, 164)
})
test('pulse echo, paired bursts from opposite sides and nova wave', () => {
  const p = duel()
  run(p, 1.4, { fire: true })
  assert.deepEqual(
    p.events.filter((e) => e.kind === 'fire').map((e) => e.shot.echo),
    [false, false, true],
  )
  const d = duel({ gun: 1 })
  d.step(1 / 60, { fire: true })
  run(d, 0.18)
  assert.equal(d.shots.length, 2)
  assert.ok(d.shots[0].x < 0 && d.shots[1].x > 0)
  const m = game({ gun: 2 })
  m.tanks.length = 3
  m.bot = () => ({})
  const [, a, b] = m.tanks
  Object.assign(b, { x: 3, z: 13, protection: 0 })
  a.protection = 0
  m.step(1 / 60, { fire: true })
  run(m, 0.65)
  assert.equal(a.hp, HULLS[a.hull].hp - 78)
  const waveHit = m.events.find((e) => e.kind === 'hit' && e.b === b)
  assert.equal(waveHit.damage + waveHit.absorbed, 32)
  assert.equal(b.hp, HULLS[b.hull].hp - 2)
  assert.equal(b.barrier, 0)
  assert.ok(m.events.some((e) => e.kind === 'wave'))
})
test('auto waits through shields and cover, releases focus and respects manual fire', () => {
  const m = duel(),
    [p, b] = m.tanks
  b.protection = 0
  b.active[1] = 5
  run(m, 0.3, { auto: true })
  assert.equal(m.shots.length, 0)
  assert.equal(p.focus, 'shield')
  b.active[1] = 0
  m.step(1 / 60, { auto: true })
  assert.equal(m.shots.length, 1)
  assert.equal(p.target, b)
  Object.assign(p, { x: 13, z: 31 })
  Object.assign(b, { x: 13, z: 11 })
  run(m, 1, { auto: true })
  assert.equal(p.target, null)
  assert.equal(p.focus, 'search')
  assert.equal(m.events.filter((e) => e.kind === 'fire').length, 1)
  m.step(1 / 60, { auto: false, fire: true })
  assert.equal(p.focus, 'manual')
  assert.equal(m.events.filter((e) => e.kind === 'fire').length, 2)
})
test('auto retains a visible rival without rapid switching, then skips an immune rival', () => {
  const m = game(),
    [p, a, b] = m.tanks
  m.tanks.length = 3
  m.bot = () => ({})
  Object.assign(a, { x: -2, z: 12, protection: 0 })
  Object.assign(b, { x: 2, z: 12, protection: 0 })
  m.step(1 / 60, { auto: true })
  assert.equal(p.target, a)
  b.z += 1
  m.step(1 / 60, { auto: true })
  assert.equal(p.target, a)
  a.active[1] = 5
  m.step(1 / 60, { auto: true })
  assert.equal(p.target, b)
})
test('all four speed strips and ramps remain traversable at turbo speed', () => {
  assert.ok(heightAt(0, 0) > 1.9)
  assert.equal(heightAt(0, 31), 0)
  for (const lane of LANES) {
    const m = duel(),
      t = m.player
    Object.assign(t, { x: lane.x, z: Math.sign(lane.z) * 28, yaw: lane.z > 0 ? 0 : Math.PI })
    m.use(t, 2)
    let last = heightAt(t.x, t.z),
      peak = 0
    for (let i = 0; i < 165; i++) {
      m.step(1 / 60, { z: -Math.sign(lane.z) })
      const h = heightAt(t.x, t.z)
      assert.ok(Math.abs(last - h) < 0.13)
      peak = Math.max(h, peak)
      last = h
    }
    assert.ok(peak > 2.6 && Math.sign(t.z) !== Math.sign(lane.z))
    assert.equal(m.events.filter((e) => e.kind === 'lane').length, 1)
  }
})
