// Plays every scene, talk and answer in the real page and checks that the game
// itself starts the right recording for each of them, from a pack that is loaded by then.
//   node tests/voices.mjs [URL] [FIRST LAST]   (a freshly started dev server; chapters FIRST to LAST, 16 greetings and shouts, 17 and 18 the endings)
import { createRequire } from 'node:module'
import { readFileSync, readdirSync } from 'node:fs'
const { chromium } = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)('playwright')
const [url = 'http://localhost:5188/', first = 0, last = 18] = process.argv.slice(2)
const packs = {}
for (const f of readdirSync('public/voice')) {
  const b = readFileSync('public/voice/' + f),
    n = b.readUInt32LE(0)
  packs[f.replace('.voice', '')] = Array.from({ length: n }, (_, i) => b.readUInt32LE(4 + i * 8))
}
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] })
const page = await browser.newPage({ viewport: { width: 192, height: 108 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.stack.slice(0, 300)))
await page.route(/soundcloud/, (r) => r.abort())
await page.addInitScript(() => {
  if (window !== top) return
  localStorage['jacket.snow.v1'] = '{"high":false,"volume":50,"music":0,"effects":0,"dialogue":50,"muted":false}'
  localStorage['jacket.story.v1'] = JSON.stringify({ chapter: 1, best: 17, step: 0, oranges: [], flags: ['out'], endings: [], edition: 3 })
})
await page.goto(url + '?qa')
await page.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 60000 })
await page.click('#title [data-do=story]')
await page.waitForFunction(() => window.__STORY__?.street, null, { timeout: 60000 })
// Only the words matter here, so nothing is painted from now on.
await page.evaluate(() => {
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'readPixels']) WebGL2RenderingContext.prototype[n] = () => {}
})
const heard = await page.evaluate(
  async ([first, last]) => {
    const { Voices, key } = await import('/src/voices.ts'),
      { scenes } = await import('/src/story/scenes.ts'),
      { chapters, endings } = await import('/src/story/chapters.ts')
    const story = __STORY__,
      g = story.street,
      out = [],
      asked = [],
      frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    Voices.prototype.say = function (who, text) {
      asked.push(who + '|' + text)
      return true
    }
    const check = async (where, chapter, want, ends = false) => {
      for (let i = 0; i < 6 && !asked.includes(want); i++) await frame()
      out.push({ where, chapter, want, id: key(...want.split(/\|(.*)/s)), got: asked.includes(want), ends })
      asked.length = 0
    }
    const scene = async (id, i, ends) => {
      g.roll(id, () => {})
      story.sync(true)
      for (let n = 0; n < scenes[id].length; n++) {
        if (n) g.cut(scenes[id], n)
        const s = scenes[id][n]
        if (s.text || s.read) await check(id + ':' + n, i, (s.by ?? 'narrator') + '|' + (s.text || s.read), ends)
        else await frame()
      }
      g.endScene()
      story.sync(true)
      asked.length = 0
    }
    const talk = async (lines, where, i) => {
      g.open(lines)
      story.sync(true)
      for (let n = 0; n < lines.length; n++) {
        g.lineIndex = n
        await check(where + ':' + n, i, lines[n])
      }
      g.mode = 'play'
      story.sync(true)
      asked.length = 0
    }
    for (let i = first; i <= Math.min(last, chapters.length - 1); i++) {
      story.act('chapter-' + i)
      await frame()
      if (g.mode === 'scene') g.endScene()
      g.mode = 'play'
      const c = chapters[i]
      if (c.intro) await scene(c.intro, i)
      for (const [n, s] of c.steps.entries()) {
        g.save.step = n
        if (s.t === 'talk') await talk(s.lines, 'step ' + n, i)
        if (s.t === 'choice') for (const [k, o] of s.options.entries()) await talk(o.lines, `step ${n} answer ${k}`, i)
        if (s.t === 'scene') await scene(s.id, i)
      }
    }
    if (first < chapters.length && last >= chapters.length - 1) for (const id of Object.keys(scenes)) if (/^end-/.test(id)) await scene(id, chapters.length - 1, true)
    // Words without a subtitle box: part 16 greets and shouts, parts 17 and 18 read the last words of the endings.
    if (last >= chapters.length && first <= chapters.length) {
      const { cast } = await import('/src/story/cast.ts'),
        { cry, kitchen } = await import('/src/story/street.ts')
      story.act('chapter-3')
      await frame()
      if (g.mode === 'scene') g.endScene()
      g.mode = 'play'
      story.sync(true)
      const say = async (who, text, where) => {
        if (!/\p{L}/u.test(text)) return
        g.guards.length = 0
        g.mode = 'play'
        asked.length = 0
        g.shoutTime = 0
        g.bark(text, who, g.player)
        await check(where, 3, who + '|' + text)
      }
      for (const [who, c] of Object.entries(cast)) for (const l of c.idle ?? []) await say(who, l, 'greeting')
      for (const l of kitchen) await say(...l.split('|'), 'kitchen')
      for (const [k, v] of Object.entries(cry)) for (const l of v) await say(k === 'boss' ? 'boss' : 'guard', l, 'shout')
    }
    if (last > chapters.length) {
      const flags = { throne: ['throne'], parade: ['parade'], korsi: ['korsi'], vote: ['vote'], warm: ['k:1', 'k:2', 'k:3', 'k:4', 'k:5'], cloudy: ['k:1', 'k:2', 'k:3'], cold: [], yalda: [] }
      const ids = Object.keys(endings),
        half = ids.length >> 1
      for (const id of ids.slice(first > chapters.length + 1 ? half : 0, last > chapters.length + 1 ? undefined : half)) {
        story.act('chapter-' + (chapters.length - 1))
        await frame()
        if (g.mode === 'scene') g.endScene()
        g.mode = 'play'
        story.sync(true)
        await frame()
        g.save.flags = flags[id]
        g.save.oranges = id === 'yalda' ? Array.from({ length: 30 }, (_, i) => i) : []
        g.mode = 'finale'
        story.sync(true)
        g.ending = id
        asked.length = 0
        story.sync(true)
        if (g.closing !== id) out.push({ where: 'ending ' + id + ' is ' + g.closing, chapter: 0, want: id, id: 0, got: false })
        // One line follows another by the clock.
        const all = endings[id].lines.map((l) => 'narrator|' + l)
        for (let n = 0; n < 300 && !all.every((l) => asked.includes(l)); n++) await frame()
        const got = new Set(asked)
        for (const l of all) {
          if (got.has(l)) asked.push(l)
          await check('ending ' + id, chapters.length - 1, l, true)
        }
      }
    }
    return out
  },
  [+first, +last],
)
await browser.close()
const bad = []
for (const h of heard) {
  const near = [String(h.chapter).padStart(2, '0'), 'town', ...(h.ends ? ['ends'] : [])]
  if (!h.got) bad.push(['never started', h])
  else if (!near.some((n) => packs[n]?.includes(h.id))) bad.push(['not in a loaded pack', h])
}
for (const [why, h] of bad) console.log(why, h.where, 'chapter', h.chapter, h.want.slice(0, 70))
for (const e of new Set(errors)) console.log('ERROR', e)
if (bad.length || errors.length) process.exitCode = 1
else console.log('PASS', heard.length, 'lines start their own recording')
