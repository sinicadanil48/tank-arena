import { View } from './view.js'
import { powerShapes } from './world.js'
import {
  Match,
  HULLS,
  LANES,
  heightAt,
  LIMIT,
  DURATION,
  POINTS,
  RANKS,
  POWERS,
  rankFor,
  dist,
  BLOCKS,
  crosses,
  EDGE,
} from './rules.js'
import { $, esc, icon, hex, profile, save, dialog, refresh, setupGarage, timeString } from './garage.js'
import { Input } from './input.js'

const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
document.body.classList.toggle('touch', touch)
const portrait = matchMedia('(orientation:portrait)')
let view,
  input,
  match,
  phase = 'garage'
let frames = 0,
  measured = 0,
  last = 0,
  accumulator = 0,
  noticeUntil = 0,
  startRank = 0,
  audio
const step = 1 / 60
const playing = () => phase === 'battle' && !portrait.matches && !document.hidden
const blocked = () => !$('modal').hidden || portrait.matches
function sound(from, to, duration, volume = 0.05, wave = 'sine') {
  if (!profile.sound || !audio || audio.state !== 'running') return
  const o = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime
  o.type = wave
  o.frequency.setValueAtTime(from, now)
  o.frequency.exponentialRampToValueAtTime(to, now + duration)
  gain.gain.setValueAtTime(volume, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  o.connect(gain)
  gain.connect(audio.destination)
  o.start(now)
  o.stop(now + duration)
}
function enableAudio() {
  if (!profile.sound) return
  try {
    if (!audio) audio = new AudioContext()
    if (audio.state === 'suspended') audio.resume().catch(() => {})
  } catch {}
}
function toggleSound() {
  profile.sound = !profile.sound
  save()
  enableAudio()
  sound(510, 790, 0.11)
  refresh()
  if ($('pauseSound')) $('pauseSound').innerHTML = icon(profile.sound ? 'sound' : 'silent')
}
function close() {
  $('modal').hidden = true
  if (phase === 'pause') {
    phase = 'battle'
    last = 0
    measured = 0
    frames = 0
  }
  input.resetHeld()
}
function garage(recenter = false) {
  phase = 'garage'
  match = null
  close()
  if (recenter) {
    view.rotation = 2.21
    view.spin = 0
  }
  $('lobby').hidden = false
  $('hud').hidden = true
  document.body.classList.remove('playing')
  view.showroom(profile)
  refresh()
  view.show(0)
}
function board() {
  return (
    '<table><thead><tr><th>№</th><th>Пилот</th><th>Побеждено</th><th>Потери</th><th>Очки</th></tr></thead><tbody>' +
    match
      .order()
      .map(
        (t, i) =>
          '<tr class="' +
          (t.id ? '' : 'mine') +
          '"><td>' +
          (i + 1) +
          '</td><td>' +
          esc(t.name) +
          (t.id ? '' : ' · Вы') +
          '</td><td>' +
          t.kills +
          '</td><td>' +
          t.deaths +
          '</td><td>' +
          t.kills * POINTS +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table>'
  )
}
function pause() {
  if (phase !== 'battle') return
  phase = 'pause'
  input.resetHeld()
  dialog(
    'Пауза',
    'Каждый за себя · ' + timeString(match.time),
    board() +
      '<div class="actions"><button id="pauseSound" class="square" aria-label="Звук">' +
      icon(profile.sound ? 'sound' : 'silent') +
      '</button>' +
      '<button id="exit" class="secondary">В гараж</button><button id="resume" class="primary">Продолжить</button></div>',
  )
  $('pauseSound').onclick = toggleSound
  $('exit').onclick = () => garage()
  $('resume').onclick = close
}
function results() {
  phase = 'results'
  input.resetHeld()
  const place = match.order().indexOf(match.player) + 1,
    r = rankFor(profile.xp)
  profile.matches++
  if (place === 1) profile.wins++
  save()
  const title = (place === 1 ? 'Победа!' : place + ' место') + '　+' + match.player.kills * POINTS + ' XP'
  dialog(
    title,
    r > startRank ? 'Новый ранг · ' + RANKS[r][0] : 'Итоги боя · Каждый за себя',
    board() +
      '<div class="actions"><button id="exit" class="secondary">В гараж</button><button class="primary" id="restart">Ещё бой ' +
      icon('go') +
      '</button></div>',
    false,
  )
  $('restart').onclick = start
  $('exit').onclick = () => garage()
  sound(place === 1 ? 260 : 480, place === 1 ? 760 : 210, 0.45)
}
function escape() {
  if (portrait.matches || phase === 'results') return
  if (!$('modal').hidden) close()
  else if (playing()) pause()
}
function notice(text, seconds = 1.65) {
  $('notice').textContent = text
  noticeUntil = view.t + seconds
}
function setAuto() {
  $('auto').setAttribute('aria-pressed', String(profile.auto))
  $('auto').querySelector('small').textContent = profile.auto ? 'Вкл' : 'Выкл'
}
function auto() {
  if (!playing()) return
  profile.auto = !profile.auto
  save()
  setAuto()
  notice('Автоогонь ' + (profile.auto ? 'включён' : 'выключен'))
}
function use(i) {
  if (!playing() || match.player.respawn) return
  const p = match.player
  if (!match.use(p, i))
    notice(p.active[i] ? 'Уже действует' : !p.supply[i] ? 'Подберите бонус' : 'Броня цела', 0.85)
}
function flash(name) {
  const element = $(name)
  element.classList.remove('active')
  void element.offsetWidth
  element.classList.add('active')
}
function react(e) {
  const { kind, b, t, immune, i } = e
  view.effect(e)
  if (kind === 'hit') {
    if (!t.id) {
      $('hit').textContent = immune ? 'Щит' : e.absorbed && !e.damage ? 'Барьер' : '−' + e.damage
      flash('hit')
      sound(524, 300, 0.08, 0.04, 'triangle')
    }
    if (!b.id && !immune) {
      flash('damage')
      sound(111, 39, 0.2, 0.08, 'triangle')
    }
  }
  if (kind === 'fire') {
    if (!t.id) {
      if (t.gun === 2) sound(156, 25, 0.39, 0.16, 'triangle')
      else if (t.gun === 1) sound(t.side < 0 ? 365 : 305, 70, 0.135, 0.073, 'triangle')
      else sound(e.shot.echo ? 370 : 218, 38, 0.22, 0.11, 'triangle')
    } else if (dist(t, match.player) < 19) sound(103, 46, 0.18, 0.018, 'triangle')
  }
  if (kind === 'lane' && !t.id) {
    notice('Полоса разгона', 1.16)
    sound(190, 713, 0.35)
  }
  if (kind === 'spawn' && !t.id) {
    input.yaw = t.yaw
    input.pitch = 0
    input.manual = 0
    notice('Защита на старте', 1.25)
  }
  if (kind === 'kill') {
    const line = document.createElement('div')
    line.innerHTML = esc(t.name) + icon('swords') + esc(b.name)
    $('feed').prepend(line)
    if ($('feed').children.length > 3) $('feed').lastChild.remove()
    setTimeout(() => line.remove(), 3700)
    if (!t.id) {
      const old = rankFor(profile.xp)
      profile.xp += POINTS
      save()
      const newRank = rankFor(profile.xp)
      notice((newRank > old ? 'Новый ранг · ' + RANKS[newRank][0] : b.name) + '　+' + POINTS + ' XP', 2.2)
      sound(480, 1040, 0.23, 0.054)
    }
    if (dist(b, match.player) < 25) sound(91, 22, 0.55, 0.125, 'sawtooth')
  }
  if ((kind === 'collect' || kind === 'activate') && !t.id) {
    notice((kind === 'collect' ? '+1 · ' : '') + POWERS[i].name, 1)
    sound(340, 740, 0.2)
  }
}
function start() {
  if (portrait.matches) return
  enableAudio()
  input.reset()
  match = new Match(profile)
  startRank = rankFor(profile.xp)
  $('modal').hidden = true
  $('lobby').hidden = true
  $('hud').hidden = false
  $('scoreName').textContent = profile.name
  $('goal').textContent = 'Цель · ' + LIMIT * POINTS + ' XP'
  $('markers').innerHTML = match.tanks
    .slice(1)
    .map((t) => '<div class="marker" hidden>' + esc(t.name) + '<div class="bar"><i></i></div></div>')
    .join('')
  $('feed').replaceChildren()
  $('notice').textContent = ''
  noticeUntil = 0
  document.body.classList.add('playing')
  view.arena(match)
  setAuto()
  phase = 'battle'
  last = 0
  accumulator = 0
  frames = 0
  measured = 0
  view.play(match, 0, 0, 0)
  hud()
}
const map = $('map').getContext('2d')
function minimap() {
  const scale = 196 / (2 * EDGE),
    p = match.player
  map.setTransform(1, 0, 0, 1, 0, 0)
  map.clearRect(0, 0, 216, 216)
  map.setTransform(scale, 0, 0, scale, 108, 108)
  map.fillStyle = '#1c4967'
  for (const s of [-1, 1]) map.fillRect(s * 32 - 4, -22, 8, 44)
  map.fillStyle = '#46ecff'
  for (const lane of LANES) map.fillRect(lane.x - 3, lane.z - 1, 6, 2)
  map.strokeStyle = '#58bac7'
  map.lineWidth = 1
  map.beginPath()
  map.arc(0, 0, 6.3, 0, Math.PI * 2)
  map.stroke()
  map.fillStyle = '#7486aa'
  for (const b of BLOCKS) map.fillRect(b.x - b.w, b.z - b.d, b.w * 2, b.d * 2)
  for (const item of match.pickups) {
    if (item.wait) continue
    map.fillStyle = hex(POWERS[item.type].color)
    map.fillRect(item.x - 1, item.z - 1, 2, 2)
  }
  for (const t of match.tanks) {
    if (!t.id || t.respawn) continue
    map.beginPath()
    map.arc(t.x, t.z, 2.4, 0, Math.PI * 2)
    map.fillStyle = '#ff6761'
    map.fill()
  }
  if (p.respawn) return
  map.translate(p.x, p.z)
  map.rotate(input.yaw)
  map.fillStyle = '#53f6ef49'
  map.beginPath()
  map.moveTo(0, 0)
  map.arc(0, 0, 19, -2.36, -0.78)
  map.fill()
  map.fillStyle = '#63fff4'
  map.beginPath()
  map.moveTo(0, -5.7)
  map.lineTo(4, 4)
  map.lineTo(0, 2.5)
  map.lineTo(-4, 4)
  map.fill()
}
function hud() {
  if (!view.lastMap || view.t - view.lastMap >= 0.067) {
    minimap()
    view.lastMap = view.t
  }
  const p = match.player,
    max = HULLS[p.hull].hp
  $('score').textContent = p.kills * POINTS + ' XP'
  $('hp').style.width = (p.hp / max) * 100 + '%'
  $('hp').style.background = p.hp < max * 0.28 ? '#ff785f' : ''
  $('hpText').textContent = 'Броня ' + p.hp + ' / ' + max + '　·　' + p.kills + ' из ' + LIMIT
  $('timer').textContent = timeString(Math.ceil(match.time))
  $('respawn').hidden = !p.respawn
  if (p.respawn) $('respawn').textContent = 'Возрождение через ' + Math.ceil(p.respawn)
  $('hints').hidden = match.time < DURATION - 5 || !!p.respawn || Math.abs(p.tread) > 1
  if (view.t >= noticeUntil) $('notice').textContent = ''
  for (const t of match.tanks.slice(1)) {
    const el = $('markers').children[t.id - 1],
      loc = view.project(t.x, 2.95 + heightAt(t.x, t.z), t.z)
    el.hidden = !!(t.respawn || !loc || loc.y < 48 || BLOCKS.some((o) => crosses(p, t, o)))
    if (!el.hidden) {
      el.style.left = loc.x + 'px'
      el.style.top = loc.y + 'px'
      const health = el.querySelector('i')
      health.style.width = (t.hp / HULLS[t.hull].hp) * 100 + '%'
      health.style.background = t.protection || t.active[1] ? '#54e6ff' : ''
    }
  }
  const ability = p.barrier
    ? 'Энергоблок +' + p.barrier
    : p.boost > 0
      ? 'Разгон · ' + Math.ceil(p.boost) + 'с'
      : p.quiet > 5 && !p.hull && p.hp < max
        ? 'Восстановление +5/с'
        : ''
  $('ability').hidden = !ability || !!p.respawn
  $('ability').textContent = ability
  const target = p.target && !p.target.respawn ? p.target : null
  const x = target?.x ?? p.x + Math.sin(p.aim) * 20,
    z = target?.z ?? p.z - Math.cos(p.aim) * 20
  const point = view.project(x, heightAt(x, z) + 1.63, z)
  const state = profile.auto ? p.focus : 'manual'
  $('aim').hidden = !!p.respawn || !point
  $('aim').classList.toggle('target', !!target)
  $('aim').dataset.state = state
  $('aim').style.setProperty('--reload', (1 - p.cooldown / (p.reload || 1)) * 360 + 'deg')
  const status = {
    manual: 'Выкл',
    shield: 'Щит',
    search: 'Поиск',
    follow: 'Поворот',
    locked: 'Цель',
    reload: 'Цель',
  }
  const label = $('auto').querySelector('small')
  if (label.textContent !== status[state]) label.textContent = status[state]
  $('auto').dataset.state = state
  if (point)
    for (const id of ['aim', 'hit']) {
      $(id).style.left = point.x + 'px'
      $(id).style.top = point.y + 'px'
    }
  for (const [i, el] of [...$('powers').children].entries()) {
    const n = p.supply[i],
      active = Math.ceil(p.active[i])
    el.classList.toggle('empty', !n && !active)
    el.classList.toggle('active', !!active)
    el.querySelector('b').textContent = active ? active + 'с' : n
  }
}
function tick(now) {
  requestAnimationFrame(tick)
  if (document.hidden || portrait.matches || blocked()) return
  const elapsed = last ? (now - last) * 0.001 : step
  const cap =
    phase === 'garage'
      ? view.bench || input.swipe || Math.abs(view.spin) > 0.08 || view.t - view.changeTime < 0.55
        ? 30
        : touch
          ? 15
          : 20
      : touch
        ? 30
        : 60
  if (last && elapsed < 1 / cap - 0.001) return
  last = now
  const dt = Math.min(0.12, elapsed)
  view.t += dt
  if (phase === 'garage') {
    view.show(dt)
    return
  }
  measured += elapsed
  frames++
  if (measured > 2.2) {
    view.adjust(frames / measured)
    measured = 0
    frames = 0
  }
  accumulator += dt
  while (accumulator >= step && !match.finished) {
    match.step(step, input.sample(match, step))
    for (const e of match.events) react(e)
    match.events.length = 0
    accumulator -= step
  }
  view.play(match, input.yaw, input.pitch, dt)
  hud()
  if (match.finished) results()
}
function fail() {
  $('loading').hidden = false
  $('loading').innerHTML =
    '<b>Tank Arena</b><p>Для игры нужен WebGL 2. Проверьте аппаратное ускорение в браузере.</p><button class="primary" id="retry">Повторить</button>'
  $('retry').onclick = () => location.reload()
}
function init() {
  try {
    view = new View($('world'), touch)
  } catch (e) {
    console.error(e)
    fail()
    return
  }
  input = new Input(view, { playing, blocked, escape, auto, use })
  setupGarage({ change: garage, close, play: start, toggleSound })
  $('pause').onclick = pause
  $('bench').onclick = () => {
    view.bench = !view.bench
    $('bench').setAttribute('aria-pressed', String(view.bench))
    $('bench').querySelector('span').textContent = view.bench ? 'Остановить' : 'Проверить ход'
  }
  // Secondary touches may never generate a click while the joystick is held.
  function immediate(el, action) {
    el.onpointerdown = (e) => {
      if (e.button === 0) {
        e.preventDefault()
        action()
      }
    }
    el.onclick = (e) => {
      if (!e.detail) action()
    }
  }
  immediate($('auto'), auto)
  $('powers').innerHTML = POWERS.map(
    (p, i) =>
      '<button class="power" style="--color:' +
      hex(p.color) +
      '" aria-label="' +
      p.name +
      '" title="' +
      p.name +
      ' · ' +
      p.text +
      '"><small>' +
      (i + 1) +
      '</small>' +
      icon(powerShapes[i]) +
      '<b>1</b></button>',
  ).join('')
  Array.from($('powers').children).forEach((el, i) => immediate(el, () => use(i)))
  $('modal').onclick = (e) => {
    if (phase !== 'results' && (e.target === $('modal') || e.target.closest('#close'))) close()
  }
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch') document.body.classList.add('touch')
      if (e.target.closest('button')) {
        enableAudio()
        sound(420, 285, 0.062, 0.032)
      }
    },
    true,
  )
  const resize = () => {
    input.resetHeld()
    view.resize()
    last = 0
    if (phase === 'garage') view.show(0)
    else view.play(match, input.yaw, input.pitch, 0)
  }
  window.addEventListener('resize', resize)
  portrait.addEventListener('change', resize)
  window.addEventListener('blur', () => {
    input.resetHeld()
    if (playing()) pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      input.resetHeld()
      pause()
      audio?.suspend().catch(() => {})
    } else {
      last = 0
      if (audio) enableAudio()
    }
  })
  $('world').addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    pause()
    fail()
  })
  $('world').addEventListener('webglcontextrestored', () => {
    $('loading').hidden = true
    resize()
  })
  save()
  garage(true)
  $('loading').hidden = true
  requestAnimationFrame(tick)
}
init()
