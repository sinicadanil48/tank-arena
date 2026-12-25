// Optional maintainer build. The checked-in modules run directly on Pages.
import { rollup } from 'rollup'
import { transform } from 'esbuild'
import { resolve } from 'node:path'
import { copyFile } from 'node:fs/promises'

const root = resolve('node_modules/three')

const build = await rollup({
  input: 'vendor/entry.js',
  plugins: [
    {
      name: 'three-local',
      resolveId(id) {
        if (id === 'three') return resolve(root, 'src/Three.js')
        if (id.startsWith('three/')) return resolve('node_modules', id)
      },
      async renderChunk(code) {
        const { code: output } = await transform(code, { minify: true, format: 'esm', target: 'es2020' })
        return { code: output, map: null }
      },
    },
  ],
})
// Keep Rollup's initialization order when grouping interdependent Three modules.
const {
  output: [bundle],
} = await build.generate({ format: 'es' })
const groups = new Map()
let index = 1,
  bytes = 0
for (const [id, mod] of Object.entries(bundle.modules)) {
  if (mod.isEntry || id === resolve('vendor/entry.js')) continue
  if (bytes + mod.renderedLength > 84000) {
    bytes = 0
    index++
  }
  groups.set(id, 'part-' + String(index).padStart(2, '0'))
  bytes += mod.renderedLength
}
await build.write({
  dir: 'vendor',
  format: 'es',
  manualChunks: (id) => groups.get(id),
  onlyExplicitManualChunks: true,
  entryFileNames: 'three.js',
  chunkFileNames: 'three-[name].js',
})
await build.close()
await copyFile(root + '/LICENSE', 'vendor/THREE-LICENSE.txt')
await copyFile('node_modules/@fontsource/exo-2/LICENSE', 'vendor/FONT-LICENSE.txt')
for (const [font, weight] of [
  ['exo-2', 600],
  ['russo-one', 400],
]) {
  for (const subset of ['latin', 'cyrillic']) {
    const file = font + '-' + subset + '-' + weight + '-normal.woff2'
    await copyFile('node_modules/@fontsource/' + font + '/files/' + file, 'vendor/' + file)
  }
}
