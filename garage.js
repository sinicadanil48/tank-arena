import { HULLS, GUNS, PAINTS, RANKS, POWERS, rankFor, POINTS, LIMIT, DURATION } from './rules.js'
import { powerShapes } from './world.js'
export const $ = (id) => document.getElementById(id)
export const hex = (n) => '#' + n.toString(16).padStart(6, '0')
const icons = {
  garage: 'M2 21V8l10-6 10 6v13h-4V10H6v11Zm6-9h8v3H8Zm0 5h8v3H8Z',
  rank: 'm12 2 10 5v5L12 7 2 12V7Zm0 8 10 5v5l-10-5-10 5v-5Zm0 7 4 2-4 3-4-3Z',
  gamepad:
    'M7 5h10c3 0 4 3 6 12 0 4-4 5-7 0H8c-3 5-7 4-7 0C3 8 4 5 7 5Zm-1 3v2H4v2h2v2h2v-2h2v-2H8V8Zm10 3v2h2v-2Zm2-3v2h2V8Z',
  sound:
    'M3 9h4l5-5v16l-5-5H3Zm12-2a7 7 0 0 1 0 10l-1.5-1.5a5 5 0 0 0 0-7ZM18 4a11 11 0 0 1 0 16l-1.5-1.5a9 9 0 0 0 0-13Z',
  silent:
    'M3 9h4l5-5v16l-5-5H3Zm12-2 3.5 3.5L22 7l1.5 1.5L20 12l3.5 3.5L22 17l-3.5-3.5L15 17l-1.5-1.5L17 12l-3.5-3.5Z',
  pause: 'M5 4h5v16H5Zm9 0h5v16h-5Z',
  close: 'm5 3 7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7Z',
  check: 'm3 13 3-3 4 4 8-9 3 3-11 12Z',
  arrow: 'm8 3 9 9-9 9-2-2 7-7-7-7Z',
  swords:
    'M2 2l5 1 10 11 2-2 2 2-2 2 4 4-3 3-4-4-2 2-2-2 2-2L3 7Zm20 0-1 5-6 5-3-3 5-6ZM7 13l4 4-2 2-2-1-4 5-2-3 4-4-1-1 1-2Z',
  rotate: 'M10 3h4v4h-4zM7 6v2c-7 2-5 7 3 7v-3l6 4-6 5v-3C-3 17-3 8 7 6Zm10 0c9 2 9 9 1 11v-3c5-1 5-5-1-6Z',
  fire: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',
  lock: 'M6 10V7a6 6 0 1 1 12 0v3h2v12H4V10Zm3 0h6V7a3 3 0 0 0-6 0Zm2 4v4h2v-4Z',
  go: powerShapes[2],
  shield: powerShapes[1],
  bolt: powerShapes[3],
}
export const icon = (name) =>
  '<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="' +
  (icons[name] || name) +
  '"/></svg>'
export const badge = '<span class="badge">' + icon('rank') + '</span>'
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
export const bar = (percent) => '<div class="bar"><i style="width:' + Math.min(100, percent) + '%"></i></div>'
export const timeString = (time) =>
  Math.floor(Math.ceil(time) / 60) + ':' + String(Math.ceil(time) % 60).padStart(2, '0')
export const storageKey = 'tank-arena:v1'
export function load() {
  const p = {
    name: 'Пилот 07',
    hull: 0,
    gun: 0,
    paint: 0,
    xp: 0,
    matches: 0,
    wins: 0,
    auto: true,
    sound: true,
  }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (saved) {
      for (const field of ['xp', 'matches', 'wins'])
        if (Number.isSafeInteger(saved[field]) && saved[field] >= 0) p[field] = saved[field]
      for (const [field, items] of Object.entries({ hull: HULLS, gun: GUNS, paint: PAINTS })) {
        if (Number.isInteger(saved[field]) && items[saved[field]] && (items[saved[field]].xp || 0) <= p.xp)
          p[field] = saved[field]
      }
      if (typeof saved.name === 'string' && saved.name.trim()) p.name = saved.name.slice(0, 14)
      for (const field of ['auto', 'sound']) if (typeof saved[field] === 'boolean') p[field] = saved[field]
    }
  } catch {}
  return p
}
export const profile = load()
let local = true
export function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(profile))
    local = true
  } catch {
    local = false
  }
}
const equipment = { hull: [HULLS, 'Корпус'], gun: [GUNS, 'Башня'], paint: [PAINTS, 'Окраска'] }
function art(part, i) {
  const color = hex(PAINTS[part === 'paint' ? i : profile.paint].color)
  const count = [5, 4, 6][i] || 5
  const wheels = Array.from(
    { length: count },
    (_, k) =>
      '<circle cx="' +
      (15 + (k * 52) / (count - 1)) +
      '" cy="36" r="5" fill="#8099b4"/><circle cx="' +
      (15 + (k * 52) / (count - 1)) +
      '" cy="36" r="2.5" fill="#263e5e"/>',
  ).join('')
  let path
  if (part === 'hull')
    path = `
    <g transform="translate(${i === 1 ? 6 : 0},${i === 2 ? -2 : 0}) scale(${i === 1 ? 0.83 : 1} 1)">
      <path d="M5 23H78L69 45H16L5 35Z" fill="#09152b" stroke="#6884a2" stroke-width="2"/>
      ${wheels}
      <path d="M2 23 14 ${i === 2 ? 9 : 15}H69L81 23 76 29H4Z" fill="${color}"/>
      <path d="M2 23H81L76 29H4Z" fill="#0c2644" opacity=".48"/>
      <path d="M11 20H30L26 25H7ZM35 20H54L50 25H31Z" fill="#f2ffff" opacity=".76"/>
      <path d="M64 19H74L78 24H64Z" fill="#ffb452"/>
    ${i === 1 ? '<path fill="#c8ff53" d="M60 15 81 2 74 21Z"/>' : i === 2 ? '<path fill="#1b2d42" d="M2 20H79V32H4Z"/><path fill="#ffac35" d="M12 22H18L15 30H9ZM22 22H28L25 30H19ZM32 22H38L35 30H29Z"/>' : ''}
    </g>`
  else if (part === 'gun')
    path = `
    <g transform="rotate(-13 39 29)">
      <path d="M33 25H78V${i === 2 ? 13 : 18}H36Z" fill="#8ca7c1"/>
      <path d="M67 16H81V27H67Z" fill="${color}"/>
      <path d="M64 15H69V28H64Z" fill="#ffac46"/>
      ${i === 1 ? '<path d="M32 29H77V34H32Z" fill="#beddf2"/>' : ''}
    </g>
    <path d="M12 15H37L49 26V38H4V25Z" fill="${color}"/>
    <path d="M4 28 40 25 48 28V38H4Z" fill="#193656" opacity=".68"/>
    <path d="M10 30H23V33H10Z" fill="#ebf8ff"/><path d="M7 38H48V44H7Z" fill="#7494b5"/>
    <path d="M17 11H31V15H17Z" fill="#c6d9e7"/>`
  else
    path = `<path d="M42 2 68 15V40L42 53 16 40V15Z" fill="${color}"/>
      <path d="M42 28 68 15V40L42 53Z" fill="#081930" opacity=".4"/>
      <path d="M42 2 68 15 42 28 16 15Z" fill="white" opacity=".39"/>
      <path d="M30 7 56 21V34L50 37V24L24 10Z" fill="white" opacity=".8"/>`
  if (part === 'gun' && i === 2)
    path = `<path fill="${color}" d="M8 39V23L17 13H37L52 24V40Z"/><path fill="#233856" d="M12 31H48V44H12ZM39 21 72 11 76 29 42 35Z"/><path fill="#cf7aff" d="M8 22H46V27H8ZM49 19 56 17 60 32 53 34ZM61 15 67 13 71 29 65 31Z"/><circle cx="26" cy="12" r="7" fill="#ffb5ff"/><circle cx="76" cy="19" r="6" fill="#eb87ff"/>`
  if (part === 'gun' && i === 1)
    path = `<path fill="#a3b7d4" d="M22 17 71 3 73 11 22 25ZM29 32 79 18 81 26 29 41Z"/><path fill="#ffb245" d="M59 5 69 2 72 12 62 15ZM66 21 76 18 79 28 69 31Z"/><path fill="${color}" d="M4 22 15 10H33L37 29H4ZM15 37 27 21H45L51 43H15Z"/><path fill="#193653" d="M15 36H49L52 45H15Z"/><circle fill="#ffbb49" cx="27" cy="30" r="4"/>`
  return '<span class="iconTray"><svg aria-hidden="true" viewBox="0 0 84 54">' + path + '</svg></span>'
}
export function refresh() {
  for (const [field, [items, title]] of Object.entries(equipment)) {
    const i = profile[field]
    $(field).innerHTML =
      art(field, i) + '<span><small>' + title + '</small><b>' + items[i].name + '</b></span>' + icon('arrow')
  }
  const h = HULLS[profile.hull],
    g = GUNS[profile.gun]
  $('perks').innerHTML = [h, g]
    .map(
      (item) =>
        '<div><small>' +
        item.name +
        '</small><b style="color:' +
        hex(item.color || item.accent) +
        '">' +
        item.perk +
        '</b></div>',
    )
    .join('')
  $('specs').innerHTML = [
    ['shield', 'Броня', h.hp, 210],
    ['go', 'Скорость', h.speed, 14.5],
    ['bolt', 'Урон', g.hit * (profile.gun === 1 ? 2 : 1), 78],
  ]
    .map(
      ([svg, title, value, max]) =>
        '<div><div class="row">' +
        icon(svg) +
        title +
        '<strong>' +
        value +
        '</strong></div>' +
        bar((value / max) * 100) +
        '</div>',
    )
    .join('')
  const rank = rankFor(profile.xp)
  $('profile').innerHTML =
    badge +
    '<span class="profileText"><span class="row"><b>' +
    esc(profile.name) +
    '</b><small>' +
    profile.xp +
    ' XP</small></span>' +
    rankBar(rank) +
    '</span>'
  $('sound').innerHTML = icon(profile.sound ? 'sound' : 'silent')
  $('sound').setAttribute('aria-pressed', String(profile.sound))
}
function rankBar(r) {
  const current = RANKS[r][1],
    next = RANKS[r + 1]?.[1]
  return bar(next ? ((profile.xp - current) / (next - current)) * 100 : 100)
}
export function progress() {
  const r = rankFor(profile.xp),
    next = RANKS[r + 1]
  return (
    '<div class="progress"><div class="row"><span>' +
    badge +
    '<b>' +
    RANKS[r][0] +
    '</b></span><strong>' +
    profile.xp +
    ' XP</strong></div>' +
    rankBar(r) +
    '<small>' +
    (next ? 'До ранга «' + next[0] + '» ещё ' + (next[1] - profile.xp) + ' XP' : 'Высший ранг') +
    '</small></div>'
  )
}
export const panel = document.querySelector('.panel')
export function dialog(title, subtitle, content, close = true) {
  $('modal').hidden = false
  panel.innerHTML =
    '<div class="row"><div><small class="kicker">' +
    subtitle +
    '</small><h2 id="modalHeading">' +
    title +
    '</h2></div>' +
    (close ? '<button class="square" id="close" aria-label="Закрыть">' + icon('close') + '</button>' : '') +
    '</div>' +
    content
  panel.scrollTop = 0
}
function choices(part, change) {
  const [items, title] = equipment[part]
  if (part !== 'paint') {
    const selected = items[profile[part]]
    const options = items
      .map((item, i) => {
        const rows =
          part === 'hull'
            ? [
                ['Броня', 'hp', 210],
                ['Скорость', 'speed', 14.5],
                ['Поворот', 'turn', 7.6],
              ]
            : [
                ['Урон', 'hit', 78],
                ['Интервал', 'delay', 1.48],
                ['Скорость', 'speed', 51],
              ]
        const compare = rows
          .map(([name, key, max]) => {
            const value = (o) => o[key] * (key === 'hit' && o === GUNS[1] ? 2 : 1)
            const diff = (value(item) - value(selected)) * (key === 'delay' ? -1 : 1)
            const label = key === 'hit' && i === 1 ? '2 × 17' : item[key] + (key === 'delay' ? ' с' : '')
            return (
              '<span class="measure"><span class="row">' +
              name +
              '<strong class="' +
              (diff === 0 ? '' : diff > 0 ? 'better' : 'lower') +
              '">' +
              (diff === 0 ? '' : diff > 0 ? '▲ ' : '▼ ') +
              label +
              '</strong></span>' +
              bar((value(item) / max) * 100) +
              '</span>'
            )
          })
          .join('')
        const current = item === selected
        return (
          '<button data-index="' +
          i +
          '" class="choice compare ' +
          (current ? 'selected' : '') +
          '" aria-pressed="' +
          current +
          '" style="--accent:' +
          hex(item.color || item.accent) +
          '">' +
          '<span class="optionHead">' +
          art(part, i) +
          '<span><b>' +
          item.name +
          '</b><small>' +
          item.role +
          '</small></span></span>' +
          compare +
          '<span class="perk">' +
          item.perk +
          '</span><span class="detail">' +
          item.info +
          '</span>' +
          '<span class="install">' +
          (current ? icon('check') + ' Установлено' : 'Установить') +
          '</span></button>'
        )
      })
      .join('')
    dialog(title, 'Сравнение с текущей сборкой', '<div class="choices">' + options + '</div>')
    panel.querySelectorAll('.choice').forEach(
      (button) =>
        (button.onclick = () => {
          profile[part] = Number(button.dataset.index)
          save()
          change()
        }),
    )
    return
  }
  dialog(
    title,
    'Оснащение',
    '<div class="choices">' +
      items
        .map((item, i) => {
          const selected = i === profile[part],
            locked = item.xp > profile.xp
          return (
            '<button class="choice ' +
            part +
            (selected ? ' selected' : '') +
            '" data-index="' +
            i +
            '" aria-pressed="' +
            selected +
            '" ' +
            (locked ? 'disabled' : '') +
            '>' +
            (selected || locked ? '<span class="check">' + icon(locked ? 'lock' : 'check') + '</span>' : '') +
            art(part, i) +
            '<b>' +
            item.name +
            '</b>' +
            '<small>' +
            (item.role || (locked ? 'От ' + item.xp + ' XP' : selected ? 'Выбрано' : 'Доступно')) +
            '</small>' +
            '</button>'
          )
        })
        .join('') +
      '</div><p>Нажмите на вариант, чтобы установить его на танк.</p>',
  )
  panel.querySelectorAll('.choice').forEach(
    (button) =>
      (button.onclick = () => {
        profile[part] = Number(button.dataset.index)
        save()
        refresh()
        change()
      }),
  )
}
export function setupGarage({ change, close, play, toggleSound }) {
  document
    .querySelectorAll('[data-icon]')
    .forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)))
  for (const part in equipment) $(part).onclick = () => choices(part, change)
  $('play').onclick = play
  $('garage').onclick = () => change(true)
  $('sound').onclick = toggleSound
  $('profile').onclick = () => {
    dialog(
      'Мой профиль',
      'Пилот',
      progress() +
        '<div class="stats">' +
        [
          ['Бои', profile.matches],
          ['Победы', profile.wins],
          ['Побеждено', Math.floor(profile.xp / POINTS)],
        ]
          .map(([label, v]) => '<div><b>' + v + '</b><small>' + label + '</small></div>')
          .join('') +
        '</div>' +
        '<form><label for="nickname">Имя в игре</label><input id="nickname" autocomplete="off" maxlength="14" value="' +
        esc(profile.name) +
        '">' +
        '<p>' +
        (local
          ? 'Прогресс сохраняется в этом браузере.'
          : 'Хранилище недоступно. Прогресс сохранится только до закрытия страницы.') +
        '</p><div class="actions"><button type="submit" class="primary">Сохранить</button></div></form>',
    )
    panel.querySelector('form').onsubmit = (e) => {
      e.preventDefault()
      profile.name = $('nickname').value.trim().slice(0, 14) || profile.name
      save()
      refresh()
      close()
    }
  }
  $('ranks').onclick = () =>
    dialog(
      'Ранги',
      'Прогресс',
      progress() +
        '<div class="rankList">' +
        RANKS.map(
          ([name, n], i) =>
            '<div class="row ' +
            (i === rankFor(profile.xp) ? 'current' : '') +
            '">' +
            badge +
            name +
            '<span>' +
            n +
            ' XP</span></div>',
        ).join('') +
        '</div><p>Каждый поверженный соперник даёт ' +
        POINTS +
        ' XP. Первые три повышения открывают новые цвета корпуса.</p>',
    )
  $('help').onclick = () => {
    const touch = document.body.classList.contains('touch')
    const rows = touch
      ? [
          ['Левый джойстик', 'Движение относительно камеры'],
          ['Свайп по арене', 'Поворот камеры и башни'],
          ['Жёлтая кнопка', 'Огонь, можно удерживать'],
          ['Кнопки внизу', 'Применить бонус или включить автоогонь'],
        ]
      : [
          ['WASD / стрелки', 'Движение относительно камеры'],
          ['Тянуть мышью / Q E', 'Обзор и поворот башни'],
          ['ЛКМ / пробел', 'Огонь, можно удерживать'],
          ['1–4 / F / Esc', 'Бонусы / автоогонь / пауза'],
        ]
    dialog(
      'Управление',
      'Каждый за себя',
      '<p>Победите ' +
        LIMIT +
        ' соперников или наберите больше всех за ' +
        timeString(DURATION) +
        '. При равном счёте выигрывает тот, кто реже погибал.</p>' +
        '<div class="controls">' +
        rows.map(([key, desc]) => '<div class="row"><b>' + key + '</b>' + desc + '</div>').join('') +
        '</div>' +
        '<p>Автоогонь выбирает видимого соперника и ждёт, пока спадёт щит. Жёлтое кольцо показывает цель. Стрелки на боковых склонах дают разгон.</p>' +
        '<div class="guide">' +
        POWERS.map(
          (p) =>
            '<div><span style="color:' +
            hex(p.color) +
            '">' +
            icon(p.icon === 'boost' ? 'go' : powerShapes[POWERS.indexOf(p)]) +
            '</span><span>' +
            p.name +
            '<small>' +
            p.text +
            '</small></span></div>',
        ).join('') +
        '</div>',
    )
  }
  refresh()
}
