import { clamp, angle, towards } from './rules.js'
import { $, profile } from './garage.js'

export class Input {
  constructor(view, actions) {
    this.view = view
    this.keys = new Set()
    this.reset()
    const canvas = $('world'),
      stick = $('stick'),
      fire = $('fire')
    const down = (node, e) => {
      e.preventDefault()
      node.setPointerCapture(e.pointerId)
    }
    stick.onpointerdown = (e) => {
      if (!actions.playing() || this.stick != null) return
      down(stick, e)
      this.stick = e.pointerId
      this.joy(e)
    }
    stick.onpointermove = (e) => {
      if (e.pointerId === this.stick) this.joy(e)
    }
    const look = (e, owner) => {
      const dx = e.clientX - owner.x,
        dy = e.clientY - owner.y
      owner.x = e.clientX
      owner.y = e.clientY
      this.yaw += (dx * (e.pointerType === 'touch' ? 4.4 : 3.5)) / innerWidth
      this.pitch = clamp(this.pitch + (dy * 6) / innerHeight, -1.45, 3.8)
      this.manual = 1.5
    }
    fire.onpointerdown = (e) => {
      if (!actions.playing() || this.trigger) return
      down(fire, e)
      this.trigger = { id: e.pointerId, x: e.clientX, y: e.clientY }
      this.tap = true
    }
    fire.onpointermove = (e) => {
      if (e.pointerId === this.trigger?.id) look(e, this.trigger)
    }
    canvas.onpointerdown = (e) => {
      if (this.swipe || actions.blocked()) return
      down(canvas, e)
      const shooting = actions.playing() && e.button === 0 && e.pointerType !== 'touch'
      if (shooting) this.tap = true
      this.swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, shooting }
      view.spin = 0
    }
    canvas.onpointermove = (e) => {
      if (e.pointerId !== this.swipe?.id) return
      if (actions.playing()) look(e, this.swipe)
      else {
        const dx = ((e.clientX - this.swipe.x) * 5) / innerWidth
        view.rotation += dx
        view.spin = clamp(dx * 22, -4, 4)
        this.swipe.x = e.clientX
      }
    }
    const release = (e) => {
      if (e.pointerId === this.stick) this.center()
      if (e.pointerId === this.swipe?.id) this.swipe = null
      if (e.pointerId === this.trigger?.id) this.trigger = null
    }
    for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
      window.addEventListener(evt, release, true)
    window.addEventListener('contextmenu', (e) => {
      if (e.target !== $('nickname')) e.preventDefault()
    })
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' && e.code !== 'Escape') return
      if (e.ctrlKey || e.altKey || e.metaKey) return
      if (e.code === 'Escape' && !e.repeat) {
        actions.escape()
        return
      }
      if (!actions.playing()) return
      if (!/^(Key[WASDQEF]|Arrow(Up|Down|Left|Right)|Space|Digit[1234])$/.test(e.code)) return
      e.preventDefault()
      this.keys.add(e.code)
      if (!e.repeat) {
        if (e.code === 'KeyF') actions.auto()
        if (e.code.startsWith('Digit')) actions.use(+e.code.slice(-1) - 1)
        if (e.code === 'Space') this.tap = true
      }
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
  }
  joy(e) {
    const r = $('stick').getBoundingClientRect(),
      rad = r.width * 0.356
    const x = e.clientX - r.left - r.width / 2,
      z = e.clientY - r.top - r.height / 2
    const length = Math.max(rad, Math.hypot(x, z))
    this.x = x / length
    this.z = z / length
    $('thumb').style.transform = 'translate(' + this.x * rad + 'px,' + this.z * rad + 'px)'
  }
  center() {
    this.stick = null
    this.x = 0
    this.z = 0
    $('thumb').style.transform = ''
  }
  reset() {
    this.resetHeld()
    this.yaw = 0
    this.pitch = 0
    this.manual = 0
  }
  resetHeld() {
    this.keys.clear()
    this.swipe = null
    this.tap = false
    this.trigger = null
    this.center()
  }
  sample(match, dt) {
    const held = (...keys) => Number(keys.some((k) => this.keys.has(k)))
    const dx = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + this.x
    const dz = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp') + this.z
    const turn = held('KeyE') - held('KeyQ')
    this.manual = Math.max(0, this.manual - dt)
    if (turn) {
      this.yaw += turn * dt * 2.7
      this.manual = 1.6
    }
    // The movement frame stays fixed under the joystick. Only idle players
    // get camera follow, and a manual look overrides that immediately.
    const still = Math.hypot(dx, dz) < 0.12
    if (profile.auto && still && !this.manual && !match.player.respawn && !this.swipe) {
      const next = match.rival(match.player, this.yaw, Math.PI, true)
      if (next) this.yaw = towards(this.yaw, angle(match.player, next), dt * 2.35)
    }
    const cos = Math.cos(this.yaw),
      sin = Math.sin(this.yaw)
    const input = {
      x: cos * dx - sin * dz,
      z: sin * dx + cos * dz,
      yaw: this.yaw,
      fire: !!(this.tap || this.swipe?.shooting || this.trigger || held('Space')),
      auto: profile.auto,
      assist: Math.min(this.manual ? 0.34 : 0.73, Math.atan((0.56 * innerWidth) / innerHeight) - 0.04),
    }
    this.tap = false
    return input
  }
}
