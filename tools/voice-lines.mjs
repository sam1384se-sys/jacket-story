// Lists every sentence somebody says aloud, once for each speaker, with the
// chapter that needs it first.
//   node --experimental-transform-types tools/voice-lines.mjs OUT.json
import { register } from 'node:module'
import { writeFile } from 'node:fs/promises'
register('data:text/javascript,' + encodeURIComponent('export async function resolve(s, c, n) { try { return await n(s, c) } catch (e) { return n(s + ".ts", c) } }'))
const { chapters, endings } = await import('../src/story/chapters.ts')
const { scenes } = await import('../src/story/scenes.ts')
const { cast } = await import('../src/story/cast.ts')
const { cry, kitchen, homes } = await import('../src/story/street.ts')
const list = new Map()
const add = (who, text, chapter, kind) => {
  if (!/[آ-ی]/.test(text ?? '')) return
  const k = who + '|' + text,
    e = list.get(k)
  if (!e) list.set(k, { who, text, chapters: [chapter], kind })
  else if (!e.chapters.includes(chapter)) e.chapters.push(chapter)
}
const line = (l, c, kind) => add(l.slice(0, l.indexOf('|')), l.slice(l.indexOf('|') + 1), c, kind)
const scene = (id, c) => scenes[id]?.forEach((s) => add(s.by ?? 'narrator', s.text || s.read, c, 'scene'))
const done = new Set()
chapters.forEach((c, i) => {
  const all = (id) => (done.add(id), scene(id, i))
  if (c.intro) all(c.intro)
  for (const s of c.steps) {
    if (s.t === 'talk') s.lines.forEach((l) => line(l, i, 'talk'))
    if (s.t === 'choice') s.options.forEach((o) => o.lines.forEach((l) => line(l, i, 'talk')))
    if (s.t === 'scene') all(s.id)
    if (s.t === 'escort') add(s.who, 'بریم!', i, 'idle')
    if (s.t === 'drop' && s.thanks) s.to.forEach((p, n) => add(Object.keys(homes).find((w) => homes[w] === p) ?? 'guard', s.thanks[n] ?? s.thanks[0], i, 'idle'))
  }
})
// The rest may be heard in any chapter.
for (const id of Object.keys(scenes)) if (!done.has(id) && id !== 'credits') scene(id, -1)
for (const e of Object.values(endings)) for (const l of e.lines) add('narrator', l, -1, 'scene')
for (const [who, c] of Object.entries(cast)) for (const l of c.idle ?? []) add(who, l, -1, 'idle')
for (const l of kitchen) line(l, -1, 'idle')
for (const [k, v] of Object.entries(cry)) for (const l of v) add(k === 'boss' ? 'boss' : 'guard', l, -1, 'cry')
for (const l of ['باز بخاری رو روشن کردی؟', 'کجا فرار می‌کنی؟', 'خودم برات کاپشن آوردم!', 'فقط دو درجه کمتر!', 'باز مصرف رفت بالا!', 'مگه کاپشن نداری؟', 'چایی بخور گرم میشی!']) add('boss', l, -1, 'house')
const out = [...list.values()]
await writeFile(process.argv[2], JSON.stringify(out, null, 1))
const by = {}
for (const l of out) (by[l.who] ??= [0, 0])[0]++, (by[l.who][1] += l.text.length)
console.log(out.length, 'lines', out.reduce((n, l) => n + l.text.length, 0), 'characters'); console.log(Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).map(([w, v]) => w + ':' + v).join(' '))
