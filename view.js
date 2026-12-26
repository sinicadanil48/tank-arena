import * as T from './vendor/three.js'
import { Stage } from './world.js'
import { vehicle, HEIGHT, LENGTHS, TAU } from './mesh.js'
import { clamp, crosses, GUNS, POWERS, HULLS, heightAt } from './rules.js'

function glow(map, color, size) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  )
  sprite.scale.setScalar(size)
  return sprite
}
const pos = new T.Vector3(),
  dummy = new T.Object3D(),
  tint = new T.Color()
class Particles {
  constructor(scene) {
    this.list = []
    this.mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 220)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(this.mesh)
  }
  emit(x, y, z, color, n, force, size = 0.1) {
    n = Math.ceil(n * (this.factor || 1))
    const surface = heightAt(x, z)
    for (let i = 0; i < n; i++) {
      const a = TAU * Math.random(),
        d = force * (0.3 + 0.7 * Math.random()),
        life = 0.23 + Math.random() * 0.37
      this.list.push({
        x,
        y: y + surface,
        z,
        vx: Math.cos(a) * d,
        vz: Math.sin(a) * d,
        vy: force * Math.random() * 1.14,
        age: life,
        life,
        color: i % 4 ? color : 0xfff2c5,
        size: size * (0.5 + Math.random()),
      })
    }
    if (this.list.length > 220) this.list.splice(0, this.list.length - 220)
  }
  update(dt) {
    let i = 0
    this.list = this.list.filter((p) => {
      p.age -= dt
      if (p.age <= 0) return false
      p.x += dt * p.vx
      p.z += dt * p.vz
      p.y += dt * p.vy
      p.vy -= 16 * dt
      const floor = heightAt(p.x, p.z)
      if (p.y < floor + 0.03) {
        p.y = floor + 0.04
        p.vy = Math.abs(p.vy) * 0.39
      }
      const size = p.size * (p.age / p.life)
      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.set(p.age * 12, p.x * 7, p.z)
      dummy.scale.set(size, size, size * 1.78)
      dummy.updateMatrix()
      this.mesh.setMatrixAt(i, dummy.matrix)
      this.mesh.setColorAt(i, tint.setHex(p.color))
      i++
      return true
    })
    this.mesh.count = i
    this.mesh.instanceMatrix.needsUpdate = true
    if (i) this.mesh.instanceColor.needsUpdate = true
  }
}
function createTracer(map) {
  const g = new T.Group(),
    ball = new T.Mesh(new T.SphereGeometry(0.167, 8, 6), new T.MeshBasicMaterial({ color: 0xfff9ec }))
  const trail = new T.Mesh(new T.BoxGeometry(0.128, 0.128, 1.35), new T.MeshBasicMaterial())
  trail.position.z = 0.63
  g.add(ball, trail, glow(map, 0xffffff, 1.82))
  return g
}
// One mesh for both fading trails, limited to the player on phones.
class Trails {
  constructor(scene, touch) {
    this.capacity = touch ? 64 : 136
    this.mesh = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: 0x0c1630,
        transparent: true,
        opacity: 0.37,
        depthWrite: false,
      }),
      this.capacity,
    )
    this.mesh.frustumCulled = false
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(this.mesh)
    this.clear()
  }
  clear() {
    this.prints = []
    this.mesh.count = 0
  }
  stamp(t, actor) {
    if (Math.abs(t.moving) < 2 || Math.abs(t.tread - (actor.lastPrint || 0)) < 0.68) return
    actor.lastPrint = t.tread
    const cos = Math.cos(t.yaw),
      sin = Math.sin(t.yaw),
      d = Math.sign(t.moving) * 1.44
    for (const s of [-1, 1]) {
      const side = HULLS[t.hull].width * s,
        x = t.x + cos * side - d * sin,
        z = t.z + sin * side + d * cos
      this.prints.push({ x, z, age: 1, yaw: t.yaw, w: [0.6, 0.45, 0.78][t.hull] })
    }
    if (this.prints.length > this.capacity) this.prints.splice(0, 2)
  }
  draw(dt) {
    let count = 0
    this.prints = this.prints.filter((p) => {
      p.age -= dt * 0.54
      if (p.age <= 0) return false
      const { x, z } = p
      dummy.position.set(x, heightAt(x, z) + 0.026, z)
      tilt(dummy, x, z)
      dummy.rotateY(-p.yaw)
      dummy.scale.set(p.w * Math.min(1, p.age * 1.77), 1, 0.48)
      dummy.updateMatrix()
      this.mesh.setMatrixAt(count++, dummy.matrix)
      return true
    })
    this.mesh.count = count
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
function tilt(obj, x, z) {
  const dx = (heightAt(x + 1, z) - heightAt(x - 1, z)) * 0.5
  const dz = (heightAt(x, z + 1) - heightAt(x, z - 1)) * 0.5
  obj.rotation.set(-Math.atan(dz), 0, Math.atan(dx), 'ZXY')
}
export class View {
  constructor(canvas, touch) {
    this.touch = touch
    this.canvas = canvas
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'default' })
    this.scene = new T.Scene()
    this.scene.background = new T.Color(0x454985)
    this.camera = new T.PerspectiveCamera(42, 1, 0.12, 172)
    this.world = new Stage(this.scene)
    this.particles = new Particles(this.scene)
    this.trails = new Trails(this.scene, touch)
    this.particles.factor = touch ? 0.62 : 1
    this.scale = 1
    this.bench = false
    this.benchTravel = 0
    this.waves = []
    this.t = 0
    this.rotation = 2.21
    this.spin = 0
    this.actors = []
    this.tracers = []
    this.bursts = []
    this.shake = 0
    this.resize()
  }
  resize() {
    this.w = innerWidth
    this.h = innerHeight
    const cap = this.touch ? 910000 : 2500000
    const ratio =
      Math.min(devicePixelRatio, this.touch ? 1.7 : 1.75, Math.sqrt(cap / (this.w * this.h))) * this.scale
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(this.w, this.h, false)
    this.camera.aspect = this.w / this.h
    this.camera.updateProjectionMatrix()
  }
  adjust(fps) {
    const target = this.touch ? 30 : 60
    const scale = clamp(
      this.scale + (fps < target * 0.71 ? -0.12 : fps > target * 0.955 ? 0.045 : 0),
      0.62,
      1,
    )
    if (scale !== this.scale) {
      this.scale = scale
      this.particles.factor = (this.touch ? 0.62 : 1) * scale
      this.resize()
    }
  }
  actor(t, detail) {
    const v = vehicle(t, detail),
      map = this.world.glow
    const shadow = new T.Mesh(
      new T.PlaneGeometry(6.7, 7.7).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        map,
        color: 0x02071c,
        opacity: 0.98,
        depthWrite: false,
        transparent: true,
      }),
    )
    shadow.position.y = 0.036
    v.base.add(shadow)
    const flare = glow(map, GUNS[t.gun].color, 1.8)
    flare.position.set(v.twin ? -0.55 : 0, HEIGHT, -LENGTHS[t.gun] - 0.07)
    if (v.twin) {
      v.second = glow(map, GUNS[t.gun].color, 0.78)
      v.second.position.set(0.55, HEIGHT, -LENGTHS[t.gun] - 0.07)
      v.twin.add(v.second)
    }
    v.barrel.add(flare)
    v.flare = flare
    v.shield = new T.Mesh(
      new T.SphereGeometry(2.64, 16, 10),
      new T.MeshBasicMaterial({
        color: 0x5cdbff,
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    v.shield.scale.y = 0.74
    v.shield.position.y = 0.95
    v.shield.visible = false
    v.group.add(v.shield)
    const rear = glow(map, 0x55caff, 2.1)
    rear.position.set(0, 0.71, 2)
    v.base.add(rear)
    v.boost = rear
    rear.visible = false
    const dispose = v.dispose
    v.dispose = () => {
      for (const m of [v.shield, shadow]) {
        m.geometry.dispose()
        m.material.dispose()
      }
      flare.material.dispose()
      v.second?.material.dispose()
      rear.material.dispose()
      dispose()
    }
    this.scene.add(v.group)
    this.actors.push(v)
  }
  reset() {
    for (const a of this.actors) a.dispose()
    this.actors = []
    for (const tr of this.tracers) tr.visible = false
    for (const burst of this.bursts) {
      burst.removeFromParent()
      burst.material.dispose()
    }
    this.bursts = []
    this.trails.clear()
    for (const w of this.waves) {
      w.removeFromParent()
      w.geometry.dispose()
      w.material.dispose()
    }
    this.waves = []
    this.particles.list = []
    this.particles.update(0)
    this.shake = 0
    this.fovBoost = 0
  }
  showroom(profile) {
    this.reset()
    this.actor(profile, true)
    this.changeTime = this.t
    this.previewType = profile.hull
    this.actors[0].flare.material.opacity = 0.6
    this.actors[0].flare.scale.setScalar(0.78)
  }
  arena(match) {
    this.reset()
    this.world.initArena(match.pickups)
    for (const t of match.tanks) this.actor(t, t.id === 0)
  }
  burst(x, y, z, color, size) {
    const flash = glow(this.world.glow, color, size)
    flash.position.set(x, y + heightAt(x, z), z)
    flash.userData = { age: 0, size }
    this.scene.add(flash)
    this.bursts.push(flash)
  }
  effect(e) {
    const { x, z, kind, t, b } = e,
      p = this.particles
    if (kind === 'wave') {
      const w = new T.Mesh(
        new T.RingGeometry(0.84, 1, 36).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({
          color: 0xec74ff,
          side: T.DoubleSide,
          depthWrite: false,
          transparent: true,
          blending: T.AdditiveBlending,
        }),
      )
      w.position.set(x, heightAt(x, z) + 0.8, z)
      w.userData.age = 0
      this.scene.add(w)
      this.waves.push(w)
      this.burst(x, 1, z, 0xdc60ff, 7)
      p.emit(x, 1, z, 0xe48cff, 23, 6, 0.2)
    } else if (kind === 'kill') {
      p.emit(x, 1.5, z, 0xff653b, 48, 8, 0.35)
      p.emit(x, 0.8, z, 0xffc749, 31, 5, 0.24)
      this.burst(x, 1.4, z, 0xff8536, 12)
      this.burst(x, 1.8, z, 0xfff4bd, 7)
      if (!b.id) this.shake = 0.34
    } else if (kind === 'hit' || kind === 'spark') {
      const col = e.immune ? 0x4fcaff : e.color || 0xffb258
      p.emit(x, 1.45, z, col, 13, 4.4, 0.15)
      this.burst(x, 1.5, z, col, 3)
      if (b && !b.id && !e.immune) this.shake = 0.135
    } else if (kind === 'fire' && !t.id) this.shake = t.gun === 2 ? 0.14 : 0.05
    else if (kind === 'collect' || kind === 'activate' || kind === 'spawn' || kind === 'lane') {
      const color = POWERS[e.i]?.color || 0x47dfff
      p.emit(t.x, 0.4, t.z, color, 24, 3.8, 0.18)
      this.burst(t.x, 1.37, t.z, color, 5.9)
    }
  }
  project(x, y, z) {
    pos.set(x, y, z).project(this.camera)
    if (pos.z > 1 || pos.z < 0 || Math.abs(pos.x) > 1 || Math.abs(pos.y) > 1) return null
    return { x: (1 + pos.x) * this.w * 0.5, y: (1 - pos.y) * this.h * 0.5 }
  }
  show(dt) {
    const c = this.camera
    const compact = this.h < 560 || this.w < 900,
      aspect = c.aspect
    c.fov = compact ? 41 : 38
    c.updateProjectionMatrix()
    const d = Math.max(compact ? 10.7 : 10.1, 14.4 / aspect)
    c.position.set(0, d * 0.37, d)
    c.lookAt(0, compact ? 0.56 : 0.41, 0)
    this.rotation += this.spin * dt
    this.spin *= Math.exp(-5.4 * dt)
    const v = this.actors[0]
    const transition = clamp(1 - (this.t - this.changeTime) / 0.44, 0, 1) ** 3
    if (this.bench) this.benchTravel += dt * HULLS[this.previewType].speed * 0.13
    v.mat.uniforms.belt.value.set(this.benchTravel, this.benchTravel)
    v.group.rotation.y = this.rotation + Math.sin(this.t * 0.34) * 0.063 + transition * 0.2
    v.group.position.y = transition * 0.12
    v.group.scale.setScalar(1 - transition * 0.06)
    if (v.second) v.second.material.opacity = 0.65
    v.head.rotation.y = Math.sin(this.t * 0.54) * 0.17
    v.head.position.y = Math.sin(this.t * 1.5) * 0.009
    this.world.update(c, this.t)
    this.renderer.render(this.scene, c)
  }
  play(match, yaw, pitch, dt) {
    const c = this.camera,
      p = match.player
    const lift = heightAt(p.x, p.z)
    this.fovBoost += ((p.boost || p.active[2] ? 3 : 0) - this.fovBoost) * (1 - Math.exp(-8 * dt))
    c.fov = 59 + this.fovBoost
    c.updateProjectionMatrix()
    const d = 8.55,
      sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    const camX = p.x - d * sin,
      camZ = p.z + d * cos
    c.position.set(camX, 5.55 + lift + pitch + (p.respawn ? 1 : 0), camZ)
    this.shake *= Math.exp(-10 * dt)
    c.position.x += Math.sin(this.t * 114) * this.shake
    c.position.y += Math.cos(this.t * 141) * this.shake
    const ahead = heightAt(p.x + sin * 6.6, p.z - cos * 6.6)
    c.lookAt(p.x + sin * 6.6, lift - 0.08 + (ahead - lift) * 0.36, p.z - cos * 6.6)
    this.world.update(c, this.t, match, (o) => crosses(c.position, p, o, 0.75))
    for (const t of match.tanks) {
      const v = this.actors[t.id]
      v.group.visible = !t.respawn
      if (t.respawn) continue
      const speed = Math.abs(t.moving)
      v.group.position.set(t.x, heightAt(t.x, t.z) + 0.008, t.z)
      tilt(v.group, t.x, t.z)
      v.base.rotation.y = -t.yaw
      v.head.rotation.y = -t.aim
      v.head.position.y = Math.sin(this.t * 17 + t.id) * speed * 0.002
      v.base.rotation.z = clamp(t.drift * speed * 0.0011, -0.043, 0.043)
      v.barrel.position.z = t.side > 0 ? 0 : t.recoil * 0.23
      v.mat.uniforms.flash.value = t.flash * 5.7
      v.mat.uniforms.belt.value.set(t.left, t.right)
      const kick = t.side > 0 ? 0 : t.recoil
      v.flare.material.opacity = kick * 0.96 + 0.18
      v.flare.scale.setScalar(0.65 + kick * 2.52)
      if (v.twin) {
        const second = t.side > 0 ? t.recoil : 0
        v.twin.position.z = second * 0.23
        v.second.material.opacity = second * 0.96 + 0.18
        v.second.scale.setScalar(0.65 + second * 2.52)
      }
      v.shield.visible = !!(t.protection || t.active[1] || t.barrier)
      v.shield.material.opacity = t.active[1] ? 0.2 : t.protection ? 0.09 : 0.055
      v.shield.material.color.setHex(t.barrier && !t.protection && !t.active[1] ? 0xffb145 : 0x5cdbff)
      v.boost.visible = !!(t.active[2] || t.boost)
      if (!t.id || (!this.touch && this.scale > 0.75)) this.trails.stamp(t, v)
      if (speed > 4 && Math.random() < dt * (this.touch ? 9 : 15)) {
        const sign = Math.random() < 0.5 ? -1 : 1,
          fwd = 1.8 * Math.sign(t.moving)
        this.particles.emit(
          t.x - Math.sin(t.yaw) * fwd + sign * Math.cos(t.yaw) * HULLS[t.hull].width,
          0.15,
          t.z + Math.cos(t.yaw) * fwd + sign * Math.sin(t.yaw) * HULLS[t.hull].width,
          v.boost.visible ? 0x58faff : 0x8799b9,
          v.boost.visible ? 5 : 2,
          1.46,
          0.104,
        )
      }
    }
    this.trails.draw(dt)
    this.waves = this.waves.filter((w) => {
      const u = (w.userData.age += dt * 2.7)
      w.scale.setScalar(5.5 * Math.min(1, u))
      w.material.opacity = 1 - u
      if (u < 1) return true
      w.removeFromParent()
      w.geometry.dispose()
      w.material.dispose()
      return false
    })
    for (let i = 0; i < Math.max(match.shots.length, this.tracers.length); i++) {
      const s = match.shots[i]
      if (!this.tracers[i]) {
        const tr = createTracer(this.world.glow)
        this.scene.add(tr)
        this.tracers.push(tr)
      }
      const tr = this.tracers[i]
      tr.visible = !!s && s.travel > LENGTHS[s.owner.gun] - 0.1
      if (!tr.visible) continue
      const color = GUNS[s.owner.gun].color
      tr.position.set(s.x, HEIGHT + heightAt(s.x, s.z), s.z)
      tr.rotation.y = Math.atan2(-s.dx, -s.dz)
      tr.children[1].material.color.setHex(color)
      tr.children[2].material.color.setHex(color)
      tr.scale.setScalar(s.owner.gun === 2 ? 1.62 : s.echo ? 1.43 : s.owner.gun === 1 ? 0.81 : 1)
    }
    this.bursts = this.bursts.filter((f) => {
      f.userData.age += dt * 3.4
      f.scale.setScalar(f.userData.size * (0.6 + f.userData.age))
      f.material.opacity = 1 - f.userData.age
      if (f.material.opacity > 0) return true
      f.removeFromParent()
      f.material.dispose()
      return false
    })
    this.particles.update(dt)
    this.renderer.render(this.scene, c)
  }
}
