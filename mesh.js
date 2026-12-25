import * as T from './vendor/three.js'
import { PAINTS } from './rules.js'

export const TAU = Math.PI * 2
export const rgb = (color) => [((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255]
const vertexShader = `
  attribute vec3 tint;
  attribute float finish;
  attribute vec2 hub;
  uniform float travel;
  varying vec3 vColor, vNormal, vPos, vLocal;
  varying float vFinish;
  void main(){
    vec3 pos=position, n=normal;
    if(finish>3.5 && finish<4.5){
      float a=-travel/hub.x;
      mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
      pos.yz=spin*(pos.yz-vec2(hub.x+0.07,hub.y))+vec2(hub.x+0.07,hub.y);
      n.yz=spin*n.yz;
    }
    vec4 world=modelMatrix*vec4(pos,1.);
    vColor=tint;
    vNormal=normalize(mat3(modelMatrix)*n);
    vPos=world.xyz; vLocal=position; vFinish=finish;
    gl_Position=projectionMatrix*viewMatrix*world;
  }`
const fragmentShader = `
  uniform float flash, travel, fade;
  uniform vec3 fog;
  varying vec3 vColor, vNormal, vPos, vLocal;
  varying float vFinish;
  void main(){
    vec3 n=normalize(vNormal), eye=normalize(cameraPosition-vPos);
    vec3 l=normalize(vec3(-.62,.92,.3));
    float ndl=max(0.,dot(n,l));
    float rim=pow(1.-max(0.,dot(n,eye)),3.);
    vec3 fill=vec3(.39,.46,.61)+vec3(.19,.21,.23)*n.y;
    vec3 light=fill+vec3(.72,.64,.53)*ndl;
    float spec=pow(max(0.,dot(n,normalize(l+eye))),32.);
    float edge=max(0.,dot(n,normalize(vec3(.68,.4,-.78))));
    vec3 c=vColor*light;
    c+=vec3(.32,.23,.39)*edge*(.23+rim)+vec3(.84,.9,1.)*spec*.36;
    c+=vec3(.35,.76,1.)*rim*.22;
    if(vFinish>.5 && vFinish<1.5){
      c+=vec3(.16,.27,.39)*pow(max(0.,reflect(-eye,n).y),5.)+vec3(1.,.51,.23)*edge*rim*.74;
    }
    if(vFinish>1.5 && vFinish<2.5)c=vColor*1.08;
    if(vFinish>2.5 && vFinish<3.5){
      float coord=vLocal.z*(vNormal.y<0.?-1.:1.);
      if(abs(n.y)<.65)coord=vLocal.y*(vLocal.z<0.?1.:-1.);
      float stripe=fract((coord+travel)*5.);
      c*=.77+.59*step(.23,stripe)+.35*step(.86,stripe);
    }
    c=mix(c,vec3(1.,.7,.45),flash);
    c=mix(c,fog,smoothstep(29.,105.,distance(vPos,cameraPosition))*.84);
    gl_FragColor=vec4(c,fade);
  }`
export function metal(fog = 0xbcabda) {
  return new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      flash: { value: 0 },
      travel: { value: 0 },
      fade: { value: 1 },
      fog: { value: rgb(fog) },
    },
  })
}
// Bake the solid parts of a model into a single draw. The wheel centres remain
// vertex attributes so the GPU can animate every wheel without separate draws.
export class Batch {
  constructor() {
    this.parts = []
  }
  add(g, color, finish = 0, hub = [0, 0]) {
    const geometry = g.index ? g.toNonIndexed() : g
    geometry.deleteAttribute('uv')
    const count = geometry.getAttribute('position').count
    for (const [name, value] of [
      ['tint', rgb(color)],
      ['finish', [finish]],
      ['hub', hub],
    ]) {
      const attr = new Float32Array(count * value.length)
      for (let i = 0; i < attr.length; i += value.length) attr.set(value, i)
      geometry.setAttribute(name, new T.Float32BufferAttribute(attr, value.length))
    }
    this.parts.push(geometry)
  }
  box(x, y, z, w, h, d, color, finish = 0, rz = 0, rx = 0, ry = 0, hub) {
    this.add(
      new T.BoxGeometry(w, h, d).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z),
      color,
      finish,
      hub,
    )
  }
  cyl(x, y, z, r, h, color, axis = 'y', sides = 12, finish = 0, top = r, hub) {
    const g = new T.CylinderGeometry(top, r, h, sides)
    if (axis === 'x') g.rotateZ(-Math.PI / 2)
    if (axis === 'z') g.rotateX(Math.PI / 2)
    this.add(g.translate(x, y, z), color, finish, hub)
  }
  // Polygonal armour: [height, width, length, corner cut, z offset, x offset].
  shell(color, rings, finish = 1) {
    const vertices = [],
      facets = rings.map(([y, w, d, c, z = 0, x = 0]) => {
        const a = w / 2,
          b = d / 2
        return [
          [-a + c, -b],
          [a - c, -b],
          [a, -b + c],
          [a, b - c],
          [a - c, b],
          [-a + c, b],
          [-a, b - c],
          [-a, -b + c],
        ].map(([u, v]) => [x + u, y, z + v])
      })
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      for (let k = 1; k < facets.length; k++) {
        const a = facets[k - 1],
          b = facets[k]
        vertices.push(...a[i], ...b[i], ...a[j], ...a[j], ...b[i], ...b[j])
      }
      if (i > 0 && i < 7) {
        const top = facets.at(-1),
          bot = facets[0]
        vertices.push(...top[0], ...top[j], ...top[i], ...bot[0], ...bot[i], ...bot[j])
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.computeVertexNormals()
    this.add(g, color, finish)
  }
  ring(inner, outer, y, color, from = 0, len = TAU, finish = 2, segments = 96) {
    this.add(
      new T.RingGeometry(inner, outer, Math.max(3, Math.round((segments * len) / TAU)), 1, from, len)
        .rotateX(-Math.PI / 2)
        .translate(0, y, 0),
      color,
      finish,
    )
  }
  mesh(material = metal()) {
    const m = new T.Mesh(T.mergeGeometries(this.parts), material)
    this.parts.length = 0
    return m
  }
}
const tire = 0x202838,
  steel = 0x596980,
  edge = 0x90a7ba,
  ink = 0x11192b,
  white = 0xe6f1fa,
  orange = 0xff9632,
  ice = 0x67edff

function chassis(type, paint, detail) {
  const b = new Batch(),
    heavy = type === 2,
    light = type === 1
  const w = heavy ? 1.38 : light ? 1.08 : 1.24,
    len = heavy ? 4.7 : light ? 3.7 : 4.22
  const f = len / 2,
    r = heavy ? 0.43 : light ? 0.35 : 0.38,
    tread = heavy ? 0.92 : light ? 0.64 : 0.79
  b.shell(ink, [
    [0.28, 1.8, len - 0.94, 0.3],
    [0.58, 2.38, len - 0.34, 0.28],
    [0.95, 2.3, len - 0.2, 0.28],
  ])
  for (const s of [-1, 1]) {
    const x = w * s
    b.box(x, 0.51, 0, tread - 0.16, 0.52, len - 0.52, ink)
    for (const top of [0, 1]) b.box(x, top ? 2 * r + 0.12 : 0.07, 0, tread, 0.135, len - 0.63, tire, 3)
    for (const end of [-1, 1]) {
      b.box(x, r + 0.07, end * (f - 0.18), tread, 0.17, 2 * r + 0.13, tire, 3, 0, end * 1.19)
      b.box(x, r + 0.07, end * (f - 0.184), 0.09, 0.18, 2 * r + 0.13, steel, 3, 0, end * 1.19)
    }
    const wheels = light ? 4 : 5
    for (let k = 0; k < wheels; k++) {
      const z = (k / (wheels - 1) - 0.5) * (len - 1),
        y = r + 0.07
      const hub = [r, z]
      const disc = (offset, radius, height, color, finish = 0) =>
        b.cyl(x + s * offset, y, z, r * radius, height, color, 'x', detail ? 16 : 9, finish, r * radius, hub)
      disc(0, 1, tread - 0.03, ink)
      disc(tread / 2, 0.83, 0.05, steel)
      disc(tread / 2 + 0.03, 0.66, 0.03, tire)
      if (detail)
        for (let i = 0; i < 3; i++)
          b.box(
            x + s * (tread / 2 + 0.049),
            y,
            z,
            0.025,
            r * 1.23,
            0.087,
            steel,
            4,
            0,
            (i * Math.PI) / 3,
            0,
            hub,
          )
      disc(tread / 2 + 0.064, 0.32, 0.067, k === 0 || k === wheels - 1 ? orange : edge)
      if (detail) disc(tread / 2 + 0.105, 0.15, 0.035, tire)
    }
    // Raised segmented mudguards and light clusters.
    const bottom = 2 * r + 0.13
    b.shell(tire, [
      [bottom, tread + 0.11, len + 0.06, 0.13, 0, x],
      [bottom + 0.17, tread + 0.16, len + 0.07, 0.14, 0, x],
    ])
    const panels = heavy ? 4 : 3
    for (let k = 0; k < panels; k++) {
      const d = (len - 0.1) / panels,
        z = d * (k + 0.5 - panels * 0.5)
      b.shell(k === panels - 1 ? steel : paint, [
        [bottom + 0.11, tread + 0.17, d - 0.02, 0.13, z, x],
        [bottom + 0.32, tread + 0.15, d - 0.03, 0.12, z, x],
        [bottom + 0.42, tread - 0.02, d - 0.21, 0.12, z, x],
      ])
      if (detail || heavy) {
        b.box(x + s * (tread / 2 + 0.088), bottom + 0.235, z, 0.036, 0.115, d - 0.5, tire)
        b.box(
          x + s * (tread / 2 + 0.11),
          bottom + 0.24,
          z,
          0.038,
          0.06,
          d - 0.62,
          k ? steel : orange,
          k ? 1 : 2,
        )
      }
    }
    for (let i = 0; i < 5; i++)
      b.box(x, bottom + 0.425, f - 0.31 - i * 0.145, tread * 0.74, 0.043, 0.085, ink)
    b.box(x, bottom + 0.13, -f - 0.036, tread * 0.85, 0.24, 0.13, ink)
    b.box(x, bottom + 0.137, -f - 0.108, tread * 0.66, 0.105, 0.032, 0xd4feff, 2)
    b.box(x, bottom + 0.135, f + 0.055, tread * 0.64, 0.09, 0.04, 0xff4635, 2)
    b.box(x + s * 0.11, bottom + 0.425, -f + 0.51, 0.15, 0.014, 0.61, white)
    if (heavy) {
      b.shell(steel, [
        [0.68, 0.22, len - 0.4, 0.09, 0, x + s * 0.52],
        [1.04, 0.27, len - 0.28, 0.1, 0, x + s * 0.52],
      ])
      for (let j = -1; j < 2; j++) b.box(x + s * 0.66, 0.9, j * 1.33, 0.06, 0.24, 1.12, paint)
    }
  }
  b.shell(paint, [
    [0.65, 2.12, len - 0.21, 0.28],
    [0.92, 2.3, len - 0.16, 0.29],
    [1.26, 2.15, len - 0.8, 0.25, 0.19],
  ])
  b.shell(steel, [
    [0.46, 1.65, 0.36, 0.06, -f + 0.23],
    [0.69, 1.9, 0.45, 0.09, -f + 0.18],
  ])
  b.box(0, 0.82, -f + 0.065, 1.37, 0.165, 0.076, ink)
  for (let i = -4; i <= 4; i++) b.box(i * 0.13, 0.82, -f + 0.019, 0.061, 0.118, 0.049, edge)
  for (const s of [-1, 1]) {
    b.box(s * 0.66, 1.101, -f + 0.295, 0.205, 0.03, 0.555, white, 0, 0, -0.59)
    b.box(s * 0.59, 0.54, -f - 0.055, 0.172, 0.12, 0.17, orange)
    for (let i = 0; i < 3; i++) b.box(s * 0.56, 1.26, f - 0.57 - i * 0.12, 0.62, 0.045, 0.072, ink)
  }
  b.cyl(0, 1.25, 0, 0.98, 0.18, ink, 'y', 16)
  b.cyl(0, 1.34, 0, 0.91, 0.08, steel, 'y', 16)
  b.cyl(0, 1.38, 0, 0.86, 0.036, ice, 'y', 16, 2)
  return b
}
function turret(type, paint, detail) {
  const b = new Batch(),
    dual = type === 1,
    nova = type === 2,
    w = dual ? 2.16 : nova ? 2.04 : 1.93
  b.shell(ink, [
    [1.36, w - 0.3, 1.66, 0.25, 0.13],
    [1.55, w + 0.05, 2.06, 0.31, 0.16],
    [1.77, w, 2, 0.25, 0.16],
  ])
  b.shell(paint, [
    [1.61, w + 0.09, 2.08, 0.32, 0.16],
    [1.93, w, 2.05, 0.32, 0.19],
    [nova ? 2.31 : 2.17, w - 0.48, 1.51, 0.28, 0.18],
  ])
  b.box(0, 1.77, 1.23, 1.16, 0.33, 0.15, tire)
  for (let j = -2; j <= 2; j++) b.box(j * 0.21, 1.76, 1.313, 0.12, 0.18, 0.03, ice, 2)
  for (const s of [-1, 1]) {
    b.box(s * (w / 2 + 0.035), 1.752, 0.33, 0.065, 0.258, 0.91, tire, 0, -s * 0.12)
    for (let i = 0; i < 3; i++)
      b.box(
        s * (w / 2 + 0.075),
        1.76,
        i * 0.19 + 0.08,
        0.024,
        0.17,
        0.099,
        i ? edge : orange,
        i ? 1 : 2,
        0,
        -0.28,
      )
    b.box(s * 0.635, 1.765, -0.849, 0.22, 0.11, 0.08, ink)
    b.box(s * 0.635, 1.77, -0.891, 0.165, 0.055, 0.024, 0xffd350, 2)
    if (nova || dual) b.box((s * w) / 2, 1.65, -0.27, 0.23, 0.47, 0.74, steel, 1)
  }
  const top = nova ? 2.32 : 2.18
  b.box(-0.43, top, 0.18, 0.225, 0.02, 1.36, white)
  b.cyl(0.17, top, 0.25, 0.405, 0.1, ink)
  b.cyl(0.17, top + 0.068, 0.25, 0.35, 0.08, steel)
  b.cyl(0.17, top + 0.12, 0.25, 0.265, 0.046, paint)
  b.box(0.16, top + 0.169, 0.25, 0.31, 0.067, 0.083, ink)
  b.box(0, top + 0.038, -0.424, 0.54, 0.146, 0.208, tire)
  b.box(0, top + 0.035, -0.539, 0.42, 0.071, 0.044, ice, 2)
  if (detail) {
    b.cyl(0.645, top - 0.026, 0.67, 0.092, 0.225, ink)
    b.cyl(0.645, top + 0.333, 0.67, 0.019, 0.607, steel, 'y', 6)
    b.cyl(0.645, top + 0.635, 0.67, 0.033, 0.062, orange, 'y', 6, 2)
  }
  return b
}
export const LENGTHS = [3.3, 2.97, 2.73]
export const HEIGHT = 1.81
function barrels(type, paint) {
  const b = new Batch(),
    y = HEIGHT,
    length = LENGTHS[type],
    nova = type === 2,
    dual = type === 1
  for (const x of dual ? [-0.27, 0.27] : [0]) {
    const r = dual ? 0.131 : nova ? 0.306 : 0.205
    const tube = (from, to, scale, color, finish = 1) =>
      b.cyl(x, y, -(from + to) / 2, r * scale, to - from, color, 'z', nova ? 8 : 12, finish)
    tube(0.51, 1.12, 1.65, tire)
    tube(1.11, 1.28, 1.45, edge)
    tube(1.27, length - 0.25, 1, steel)
    tube(1.32, 1.53, 1.16, ink)
    tube(1.52, 1.6, 1.14, orange, 2)
    tube(1.6, length - 0.72, 1.05, tire)
    const glow = [ice, orange, 0xeb88ff][type]
    for (const s of [-1, 1]) {
      b.box(x + s * r, y, -(1.27 + length) / 2, 0.049, r * 0.36, length - 1.6, glow, 2)
      if (nova) b.box(x + s * 0.41, y, -1.85, 0.133, 0.375, 1.39, paint, 1)
    }
    tube(length - 0.72, length - 0.57, 1.25, steel)
    tube(length - 0.57, length - 0.14, 1.36, dual ? edge : paint)
    tube(length - 0.14, length, 1.39, tire)
    tube(length, length + 0.02, 1.06, edge)
    tube(length + 0.02, length + 0.04, 0.86, ink)
    tube(length + 0.04, length + 0.05, 0.62, glow, 2)
  }
  return b
}
export function vehicle(t, detail = false) {
  const group = new T.Group(),
    mat = metal(),
    paint = PAINTS[t.paint].color
  const base = chassis(t.hull, paint, detail).mesh(mat)
  const head = turret(t.gun, paint, detail).mesh(mat),
    barrel = barrels(t.gun, paint).mesh(mat)
  head.add(barrel)
  group.add(base, head)
  return {
    group,
    base,
    head,
    barrel,
    mat,
    dispose() {
      for (const m of [base, head, barrel]) m.geometry.dispose()
      mat.dispose()
      group.removeFromParent()
    },
  }
}
