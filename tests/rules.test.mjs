import test from 'node:test'
import assert from 'node:assert/strict'
import {
  Match,
  BLOCKS,
  RADIUS,
  HULLS,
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
