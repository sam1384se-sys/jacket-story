// Builds the game into a folder that opens straight from disk, as file://…/game.html.
//   node apps/ps4/game.mjs OUT_DIR
// VOICES=DIR takes the voices along.
// NAMES=1 keeps the names of the functions, for a profile.
// Browsers refuse modules and requests from file://, so the program becomes one
// classic script and every model, picture and song travels inside scripts as text.
import { build } from 'vite'
import { deflateRawSync } from 'node:zlib'
import { build as bundle } from 'esbuild'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

const out = path.resolve(process.argv[2] ?? 'dist-ps4'),
  root = path.resolve(import.meta.dirname, '../..')
process.env.VITE_OFFLINE = process.env.VITE_PS4 = '1'
const made = await build({
  root,
  base: './',
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  build: {
    write: false,
    minify: !process.env.NAMES,
    target: ['es2022', 'safari16'],
    assetsInlineLimit: 1e9,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
})
const parts = [made].flat().flatMap((x) => x.output)
const code = parts.filter((x) => x.type === 'chunk'),
  css = parts.filter((x) => x.fileName.endsWith('.css'))
if (code.length !== 1) throw Error('Expected one script, got ' + code.length)

await rm(out, { recursive: true, force: true })
await mkdir(path.join(out, 'game'), { recursive: true })
const tags = []
let n = 0
async function script(text) {
  const name = `game/${String(n++).padStart(2, '0')}.js`
  await writeFile(path.join(out, name), text)
  tags.push(`<script src="${name}"></script>`)
}
// Models are deflated before they become text, which saves a third of them. A small
// script opens them again, because not every engine can do that by itself.
const opener = (
  await bundle({
    stdin: { contents: "import { inflateSync } from 'three/examples/jsm/libs/fflate.module.js'; globalThis.__open__ = inflateSync", resolveDir: root },
    bundle: true,
    minify: true,
    format: 'iife',
    write: false,
  })
).outputFiles[0].text
await script(opener)
await script(`(() => {
  const files = (globalThis.__PACKED__ = {})
  globalThis.__pack__ = (name, type, text, size) => {
    const raw = atob(text),
      bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
    files[name] = URL.createObjectURL(new Blob([size ? __open__(bytes, { out: new Uint8Array(size) }) : bytes], { type }))
    document.currentScript.remove()
  }
  // The engine hands the controller to the first page that asks for it.
  navigator.getGamepads?.()
  // A console has no developer tools: while the game is loading, what goes wrong is written on the screen.
  const lines = []
  const tell = (text) => {
    const loading = document.getElementById('loading')
    if (!loading || lines.length > 7) return
    lines.push(String(text).slice(0, 300))
    let box = document.getElementById('trouble')
    if (!box) {
      box = document.body.appendChild(document.createElement('pre'))
      box.id = 'trouble'
      box.dir = 'ltr'
      box.style.cssText = 'position:fixed;left:60px;right:60px;bottom:50px;z-index:99999;margin:0;color:#ffb347;font:22px/1.5 sans-serif;white-space:pre-wrap;text-align:left'
    }
    box.textContent = lines.join('\\n')
  }
  addEventListener('error', (e) => tell(e.message ? e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno : 'Not loaded: ' + (e.target?.src || e.target?.tagName || '').slice(-60)), true)
  addEventListener('unhandledrejection', (e) => tell('Promise: ' + (e.reason?.stack || e.reason)))
  const log = console.error
  console.error = (...a) => {
    log(...a)
    tell(a.map((x) => x?.stack || x).join(' '))
  }
  const watch = setInterval(() => {
    if (document.readyState === 'loading' || document.getElementById('loading')) return
    clearInterval(watch)
    document.getElementById('trouble')?.remove()
  }, 1000)
  setTimeout(() => {
    if (!document.getElementById('loading')) return
    const gl = document.createElement('canvas').getContext('webgl2')
    tell('Still loading. Files: ' + Object.keys(files).length + ', WebGL 2: ' + (gl ? gl.getParameter(gl.VERSION) : 'none') + ', ' + navigator.userAgent)
  }, 90000)
})()
`)
const types = { '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.mp3': 'audio/mpeg' }
const shelf = path.join(root, 'public')
for (const entry of (await readdir(shelf, { recursive: true })).sort()) {
  const type = types[path.extname(entry)]
  // The same song as Opus, when the voices need its room
  if (entry === 'afterglow.mp3' && process.env.AFTERGLOW) {
    await script(`__pack__("afterglow.mp3","audio/ogg","${(await readFile(process.env.AFTERGLOW)).toString('base64')}")\n`)
    continue
  }
  if (!type) continue
  const bytes = await readFile(path.join(shelf, entry)),
    model = type.startsWith('model')
  await script(`__pack__(${JSON.stringify(entry)},${JSON.stringify(type)},"${(model ? deflateRawSync(bytes, { level: 9 }) : bytes).toString('base64')}"${model ? ',' + bytes.length : ''})\n`)
}
// Voices travel as Opus, which is half as large. The folder VOICES holds them (tools/voices.py ... opus).
if (process.env.VOICES)
  for (const name of (await readdir(process.env.VOICES)).filter((x) => x.endsWith('.voice')).sort())
    await script(`__pack__("voice/${name}","application/octet-stream","${(await readFile(path.join(process.env.VOICES, name))).toString('base64')}")\n`)
// Songs that only a private package may carry: den.ogg and lab.ogg in the folder SONGS.
if (process.env.SONGS)
  for (const name of ['den.ogg', 'lab.ogg']) await script(`__pack__("songs/${name}","audio/ogg","${(await readFile(path.join(process.env.SONGS, name))).toString('base64')}")\n`)
await script(code[0].code)
let html = await readFile(path.join(root, 'index.html'), 'utf8')
html = html
  .replace(/\s*<link rel="(manifest|apple-touch-icon)"[^>]*>/g, '')
  .replace('</head>', () => css.map((x) => `<style>${x.source}</style>`).join('') + '</head>')
  .replace(/<script type="module"[^>]*><\/script>/, () => tags.join('\n    '))
if (html.includes('type="module"')) throw Error('A module script is left')
await writeFile(path.join(out, 'game.html'), html)
console.log(`${n} scripts in ${out}`)
