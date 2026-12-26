import * as T from './vendor/three.js'
import { PAINTS, HULLS } from './rules.js'

export const TAU = Math.PI * 2
export const rgb = (color) => [((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255]
const vertexShader = `
  attribute vec3 tint;
  attribute float finish;
  attribute vec2 hub;
  uniform vec2 belt;
  uniform float halfSpan;
  varying vec3 vColor, vNormal, vPos, vLocal;
  varying float vFinish;
  void main(){
    vec3 pos=position, n=normal;
    float distanceRun=pos.x<0.?belt.x:belt.y;
    if(finish>4.5){
      // Bottom run moves toward +Z relative to the hull while travelling forward.
      const float pi=3.14159265;
      float span=halfSpan*2., arc=pi*hub.x;
      float run=mod(hub.y+distanceRun,2.*(span+arc));
      float theta=0.,z=run-halfSpan;
      if(run>span+arc+span){
        theta=pi+(run-span-arc-span)/hub.x;
        z=-halfSpan;
      }else if(run>span+arc){
        theta=pi;
        z=halfSpan-(run-span-arc);
      }else if(run>span){
        theta=(run-span)/hub.x;
        z=halfSpan;
      }
      mat2 turn=mat2(cos(theta),-sin(theta),sin(theta),cos(theta));
      pos.yz=vec2(hub.x+.07,z)+turn*vec2(pos.y-hub.x,pos.z);
      n.yz=turn*n.yz;
    }else if(finish>3.5){
      float a=-distanceRun/hub.x;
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
  uniform float flash, fade;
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
    if(vFinish>4.5)c+=vec3(.035,.043,.082)*rim;
    c+=vec3(.17,.072,.035)*pow(max(0.,dot(n,normalize(vec3(.63,.36,-.58)))),4.)*rim;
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
      belt: { value: new T.Vector2() },
      halfSpan: { value: 0 },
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

const lengths = [4.22, 3.78, 4.92]
function tracks(b, type, x, r, tread, detail) {
  const span = lengths[type] - 1,
    loop = 2 * span + TAU * r
  const count = [28, 24, 32][type],
    pitch = loop / count
  for (let i = 0; i < count; i++) {
    const offset = [r, i * pitch]
    const shoe = (y, w, h, d, col) => b.box(x, y, 0, w, h, d, col, 5, 0, 0, 0, offset)
    shoe(0.012, tread, 0.097, pitch * 0.94, i % 4 === 0 ? 0x3f536a : 0x28354c)
    if (detail || i % 4 === 0)
      shoe(-0.05, tread * 0.92, 0.045, pitch * 0.44, i % 4 === 0 ? 0x738699 : 0x465873)
    if (i % 4 === 0) {
      b.box(
        x + Math.sign(x) * tread * 0.52,
        0.004,
        0,
        0.044,
        0.09,
        0.13,
        HULLS[type].accent,
        5,
        0,
        0,
        0,
        offset,
      )
      if (detail) shoe(-0.076, tread * 0.24, 0.013, pitch * 0.32, HULLS[type].accent)
    }
  }
}
function chassis(type, paint, detail) {
  const b = new Batch(),
    heavy = type === 2,
    light = type === 1
  const w = HULLS[type].width,
    len = lengths[type],
    f = len / 2
  const r = heavy ? 0.44 : light ? 0.365 : 0.38,
    tread = heavy ? 0.96 : light ? 0.56 : 0.79
  const trim = HULLS[type].accent
  b.shell(ink, [
    [0.28, 1.8, len - 0.94, 0.3],
    [0.58, 2.38, len - 0.34, 0.28],
    [0.95, 2.3, len - 0.2, 0.28],
  ])
  for (const s of [-1, 1]) {
    const x = w * s
    b.box(x, 0.51, 0, tread - 0.16, 0.52, len - 0.52, ink)
    tracks(b, type, x, r, tread, detail)
    const wheels = light ? 4 : heavy ? 6 : 5
    for (let k = 0; k < wheels; k++) {
      const z = (k / (wheels - 1) - 0.5) * (len - 1),
        y = r + 0.07
      const hub = [r, z]
      const disc = (offset, radius, height, color, finish = 0) =>
        b.cyl(x + s * offset, y, z, r * radius, height, color, 'x', detail ? 16 : 9, finish, r * radius, hub)
      disc(0, 0.91, tread - 0.03, ink)
      disc(tread / 2, 0.83, 0.05, steel)
      disc(tread / 2 + 0.03, 0.66, 0.03, tire)
      for (let i = 0; i < (detail ? 3 : 1); i++)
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
      disc(tread / 2 + 0.064, 0.32, 0.067, k === 0 || k === wheels - 1 ? trim : edge)
      b.box(x + s * (tread / 2 + 0.072), y + r * 0.52, z, 0.033, 0.089, 0.094, trim, 4, 0, 0, 0, hub)
      if (detail) disc(tread / 2 + 0.105, 0.15, 0.035, tire)
    }
    // Raised segmented mudguards and light clusters.
    const bottom = 2 * r + 0.13
    if (light) {
      b.shell(ink, [
        [bottom, 0.69, len, 0.18, 0, x],
        [bottom + 0.15, 0.72, len - 0.08, 0.2, 0, x],
      ])
      b.shell(paint, [
        [bottom + 0.1, 0.77, len - 0.3, 0.22, -0.13, x],
        [bottom + 0.18, 0.71, len - 0.45, 0.23, -0.15, x],
        [bottom + 0.31, 0.36, len - 1.1, 0.16, 0.04, x],
      ])
      b.box(x + s * 0.23, bottom + 0.17, -0.57, 0.076, 0.043, 1.81, trim, 2, 0, -0.025)
      b.box(x, bottom + 0.143, -f + 0.06, 0.37, 0.082, 0.06, 0xf2ffff, 2)
      b.shell(paint, [
        [0.99, 0.55, 1.48, 0.16, 0.99, x],
        [1.28, 0.44, 1.36, 0.13, 1.13, x + s * 0.1],
        [1.69, 0.12, 0.66, 0.045, 1.46, x + s * 0.24],
      ])
      b.box(x + s * 0.252, 1.695, 1.46, 0.107, 0.04, 0.59, trim, 2)
      b.cyl(x, 1.18, f - 0.147, 0.317, 0.4, ink, 'z', 8)
      b.cyl(x, 1.18, f + 0.072, 0.226, 0.053, trim, 'z', 8, 2)
      b.cyl(x, 1.18, f + 0.111, 0.134, 0.033, ice, 'z', 8, 2)
      continue
    }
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
      for (let j = -1; j <= 1; j++) {
        const z = j * 1.35,
          k = x + s * 0.55
        b.shell(paint, [
          [0.56, 0.21, 1.07, 0.09, z, k],
          [0.74, 0.36, 1.29, 0.13, z, k],
          [1.17, 0.34, 1.22, 0.1, z, k],
          [1.31, 0.25, 1.02, 0.09, z, k],
        ])
        b.box(k + s * 0.18, 0.91, z, 0.038, 0.326, 0.84, tire)
        for (const a of [-1, 0, 1])
          b.box(k + s * 0.204, 0.91, z + 0.235 * a, 0.041, 0.267, 0.11, j ? steel : orange, 1, 0, -0.41)
      }
      b.box(x, 1.51, -1.64, 0.46, 0.093, 0.55, ink)
      b.box(x, 1.56, -1.64, 0.21, 0.024, 0.47, orange, 2)
      b.box(x, 1.27, f, 0.61, 0.21, 0.19, tire)
      b.box(x, 1.285, f + 0.108, 0.53, 0.099, 0.032, orange, 2)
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
  if (heavy) {
    b.shell(ink, [
      [0.39, 2.28, 0.49, 0.16, -f - 0.15],
      [0.84, 2.62, 0.54, 0.18, -f - 0.16],
      [1.15, 2.47, 0.36, 0.16, -f - 0.09],
    ])
    for (let i = -3; i <= 3; i++)
      b.box(0.297 * i, 0.801, -f - 0.446, 0.147, 0.287, 0.027, i % 2 ? orange : steel, 0, 0.37)
  } else if (light) {
    b.shell(paint, [
      [0.63, 1.72, 0.72, 0.26, -f + 0.025],
      [0.83, 1.66, 0.87, 0.32, -f - 0.026],
      [1.11, 1.58, 0.46, 0.2, -f + 0.16],
    ])
    b.box(0, 0.838, -f - 0.46, 0.67, 0.072, 0.05, trim, 2)
  }
  b.cyl(0, 1.25, 0, 0.98, 0.18, ink, 'y', 16)
  b.cyl(0, 1.34, 0, 0.91, 0.08, steel, 'y', 16)
  b.cyl(0, 1.38, 0, 0.86, 0.036, trim, 'y', 16, 2)
  return b
}
function turret(type, paint, detail) {
  const b = new Batch(),
    dual = type === 1,
    nova = type === 2,
    w = 1.93
  if (dual) {
    b.cyl(0, 1.49, 0, 0.88, 0.247, ink, 'y', 12)
    b.shell(steel, [
      [1.5, 1.95, 1.78, 0.32, 0.14],
      [1.83, 1.66, 1.53, 0.31, 0.27],
    ])
    b.box(0, 1.858, 0.36, 0.35, 0.22, 0.93, ink)
    for (let j = 0; j < 4; j++) b.box(0, 1.99, 0.08 + j * 0.18, 0.27, 0.04, 0.087, orange, 2)
    for (const s of [-1, 1]) {
      const x = s * 0.55
      b.shell(tire, [
        [1.5, 0.86, 2.46, 0.22, 0.14, x],
        [1.83, 0.92, 2.51, 0.27, 0.14, x],
        [1.95, 0.83, 2.41, 0.26, 0.13, x],
      ])
      b.shell(paint, [
        [1.81, 0.94, 2.43, 0.23, 0.14, x],
        [2.099, 0.88, 1.96, 0.22, 0.12, x],
        [2.247, 0.64, 1.58, 0.21, 0.22, x],
      ])
      b.box(x, 2.251, 0.22, 0.161, 0.025, 1.22, orange, 2)
      b.cyl(x, 1.824, 1.293, 0.356, 0.34, steel, 'z', 10)
      b.cyl(x, 1.824, 1.484, 0.282, 0.065, ink, 'z', 10)
      b.cyl(x, 1.824, 1.53, 0.19, 0.038, orange, 'z', 10, 2)
      for (let i = -1; i <= 1; i++)
        b.box(x + s * 0.46, 1.94, 0.22 + i * 0.2, 0.033, 0.173, 0.093, orange, 2, 0, 0.36)
    }
    return b
  }
  if (nova) {
    b.cyl(0, 1.62, 0.09, 0.965, 0.49, ink, 'y', 8)
    b.cyl(0, 1.81, 0.22, 1.24, 0.43, paint, 'y', 8)
    b.cyl(0, 2.064, 0.22, 1.106, 0.13, steel, 'y', 8)
    b.cyl(0, 2.16, 0.22, 0.937, 0.098, 0xec78ff, 'y', 8, 2)
    b.cyl(0, 2.31, 0.22, 0.89, 0.24, ink, 'y', 8, 1, 0.67)
    b.cyl(0, 2.47, 0.22, 0.522, 0.112, 0xc14efe, 'y', 8, 2, 0.31)
    for (const s of [-1, 1]) {
      const x = s * 1.08
      b.shell(tire, [
        [1.45, 0.44, 1.49, 0.17, 0.21, x],
        [2.24, 0.55, 1.22, 0.22, 0.31, x],
        [2.59, 0.22, 0.74, 0.09, 0.43, x - s * 0.14],
      ])
      b.box(x, 2.24, 0.48, 0.132, 0.89, 0.46, paint, 1, s * 0.276)
      b.box(x + s * 0.2, 2.06, 0.36, 0.064, 0.47, 0.44, 0xe766ff, 2, s * 0.25)
      b.box(x, 2.13, 0.905, 0.149, 0.742, 0.063, 0xf094ff, 2, s * 0.27)
    }
    return b
  }
  b.shell(ink, [
    [1.36, w - 0.3, 1.66, 0.25, 0.13],
    [1.55, w + 0.05, 2.06, 0.31, 0.16],
    [1.77, w, 2, 0.25, 0.16],
  ])
  b.shell(paint, [
    [1.61, w + 0.09, 2.08, 0.32, 0.16],
    [1.93, w, 2.05, 0.32, 0.19],
    [2.17, w - 0.48, 1.51, 0.28, 0.18],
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
  }
  const top = 2.18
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
export const LENGTHS = [3.48, 3.08, 2.86]
export const HEIGHT = 1.81
function barrels(type, paint, side = -1) {
  const b = new Batch(),
    y = HEIGHT,
    length = LENGTHS[type],
    nova = type === 2,
    dual = type === 1
  if (nova) {
    const violet = 0xe373ff
    b.cyl(0, y, -1.24, 0.49, 1.36, ink, 'z', 10)
    for (let j = 0; j < 3; j++)
      b.cyl(0, y, -1.04 - j * 0.3, 0.533, 0.117, j === 1 ? paint : violet, 'z', 10, j === 1 ? 1 : 2)
    b.cyl(0, y, -2.13, 0.325, 0.72, violet, 'z', 10, 2)
    b.cyl(0, y, -2.35, 0.504, 0.26, steel, 'z', 10)
    b.cyl(0, y, -2.5, 0.417, 0.09, violet, 'z', 10, 2)
    b.cyl(0, y, -2.57, 0.284, 0.127, 0xffceff, 'z', 10, 2)
    for (const s of [-1, 1]) {
      b.box(s * 0.476, y, -2.191, 0.249, 0.423, 1.338, paint, 1)
      b.box(s * 0.602, y, -2.182, 0.034, 0.16, 1.039, violet, 2)
      b.box(s * 0.476, y, -2.84, 0.283, 0.484, 0.23, tire)
      b.box(s * 0.476, y, -2.967, 0.167, 0.284, 0.049, violet, 2)
    }
    return b
  }
  {
    const x = dual ? side * 0.55 : 0,
      r = dual ? 0.153 : 0.205
    const tube = (from, to, scale, color, finish = 1) =>
      b.cyl(x, y, -(from + to) / 2, r * scale, to - from, color, 'z', 12, finish)
    if (dual) {
      tube(0.71, 1.55, 1.92, tire)
      tube(1.53, 1.68, 1.72, orange, 2)
      tube(1.66, length, 1.1, steel)
      for (let i = 0; i < 4; i++) tube(1.72 + i * 0.22, 1.83 + i * 0.22, 1.31, ink)
      tube(2.641, 2.958, 1.42, orange, 2)
      tube(2.96, length, 1.49, tire)
      tube(length, length + 0.04, 0.84, orange, 2)
      return b
    }
    tube(0.51, 1.12, 1.65, tire)
    tube(1.11, 1.28, 1.45, edge)
    tube(1.27, length - 0.25, 1, steel)
    tube(1.32, 1.53, 1.16, ink)
    tube(1.52, 1.6, 1.14, orange, 2)
    tube(1.6, length - 0.72, 1.05, tire)
    const glow = ice
    for (const s of [-1, 1]) {
      b.box(x + s * r, y, -(1.27 + length) / 2, 0.049, r * 0.36, length - 1.6, glow, 2)
    }
    tube(length - 0.72, length - 0.57, 1.25, steel)
    tube(length - 0.57, length - 0.14, 1.36, paint)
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
  mat.uniforms.halfSpan.value = (lengths[t.hull] - 1) * 0.5
  const base = chassis(t.hull, paint, detail).mesh(mat)
  const head = turret(t.gun, paint, detail).mesh(mat),
    barrel = barrels(t.gun, paint).mesh(mat)
  const twin = t.gun === 1 ? barrels(t.gun, paint, 1).mesh(mat) : null
  if (twin) head.add(twin)
  head.add(barrel)
  group.add(base, head)
  return {
    group,
    base,
    head,
    barrel,
    twin,
    mat,
    dispose() {
      for (const m of [base, head, barrel]) m.geometry.dispose()
      twin?.geometry.dispose()
      mat.dispose()
      group.removeFromParent()
    },
  }
}
