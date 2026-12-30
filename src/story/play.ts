import type { createView } from '../view'
import type { Sound } from '../audio'
import type { ui } from '../ui'
import { $, button, fa, icon, sign, tint, touch } from '../ui'
import { clamp, distance, type Point } from '../sim'
import { ps4 } from '../level'
import { cast } from './cast'
import { chapters, endings, shifted, type EndingId } from './chapters'
import { createCity } from './city'
import { loadKit, type Kit } from './homes'
import { loadSkyline, type Skyline } from './skyline'
import { loadPortraits, type Portraits } from './people'
import { openBoard } from './board'
import { barrels, homeGate, isDen, places } from './world'
import { freshSave, jackets, Street, type Save, type StreetCue, type StreetInput } from './street'
import { readLedger, readSave, readSlots, writeLedger, writeSave, writeSlot } from './save'
import { grades, reached, type Sum } from './feats'
import { advice, createMap } from './map'
import { denPanel } from './shelf'
import { createTurntable } from './turntable'
import { bar, crawlFrom } from './scenes'
import './story.css'

type View = Awaited<ReturnType<typeof createView>>
type Screen = ReturnType<typeof ui>
export type Host = {
  view: View
  sound: Sound
  screen: Screen
  // Give the mouse back for a panel, or take it for the street.
  release(): void
  grab(): void
  // Volume of the music, from 0 to 100.
  loudness(): number
}
// Fetch the sculpted cast early. The first run still has a house to escape.
let models: Promise<[Portraits, Kit, Skyline]> | null = null
export const prepare = () => (models ??= Promise.all([loadPortraits(), loadKit(), loadSkyline()]).catch((e) => ((models = null), Promise.reject(e))))

export const blank = freshSave
export function restore(): Save {
  const s = { ...freshSave(), ...readSave() }
  // The night of the frames came later. Older saves move the last chapter along.
  if ((s.edition ?? 1) < 2) {
    if (s.chapter === 11) s.chapter = 12
    if (s.best === 11) s.best = 12
    s.edition = 2
  }
  return tidy(s)
}
function tidy(s: Save): Save {
  if (s.edition !== 3) {
    if (Number.isInteger(s.chapter)) s.chapter = shifted(s.chapter)
    if (Number.isInteger(s.best)) s.best = shifted(s.best)
    s.edition = 3
  }
  const whole = (v: unknown, max: number) => (Number.isInteger(v) ? clamp(v as number, 0, max) : 0)
  // The list of chapters was once longer. Whoever stood past its end has seen the ending.
  if (s.chapter >= chapters.length) Object.assign(s, { step: 0, done: true })
  s.chapter = whole(s.chapter, chapters.length - 1)
  s.step = whole(s.step, chapters[s.chapter].steps.length - 1)
  s.best = Math.max(s.chapter, whole(s.best, chapters.length - 1))
  s.tea = whole(s.tea, 2)
  if (!Number.isFinite(s.seconds)) s.seconds = 0
  const list = <T>(v: unknown, ok: (x: unknown) => boolean) => (Array.isArray(v) ? [...new Set(v.filter(ok))] : []) as T[]
  s.oranges = list<number>(s.oranges, (x) => Number.isInteger(x) && (x as number) >= 0 && (x as number) < jackets.length)
  if (!isDen(s.at)) delete s.at
  // An invitation from an older edition still counts.
  s.flags = list<string>(s.flags, (x) => typeof x === 'string').map((f) => (/^k:moj/.test(f) ? 'k:guest' : f))
  s.endings = list<string>(s.endings, (x) => typeof x === 'string' && x in endings)
  return s
}
// Browsers keep a home-screen game apart from its page. A short code carries the save.
const pack = (s: Save) => btoa(JSON.stringify([s.chapter, s.step, Math.round(s.seconds), s.oranges, s.flags, s.caught, s.best, s.tea, +s.done, s.endings, s.edition]))
export function unpack(code: string): Save | null {
  try {
    const [chapter, step, seconds, oranges, flags, caught, best, tea, done, seen, edition] = JSON.parse(atob(code.replace(/\s/g, '')))
    if (!Number.isInteger(chapter) || !Number.isInteger(best)) return null
    return tidy({ chapter, step, seconds, oranges, flags, caught: Number.isInteger(caught) ? caught : 0, best, tea, done: !!done, endings: seen, edition: edition ?? 2 })
  } catch {
    return null
  }
}
export const codePanel = (s: Save) =>
  `<h2 id="panel-title">کد ادامه</h2><div class="detail"><p>با این کد، داستانت را به نسخهٔ روی صفحهٔ اصلی یا گوشی دیگر ببر.</p>
  <div class="codes"><div><textarea id="code" readonly rows="3" dir="ltr" aria-label="کد تو">${pack(s)}</textarea>${button('code-copy', 'کپی کد من', 'map')}</div><div><textarea id="code-in" rows="3" dir="ltr" placeholder="کد را اینجا بچسبان" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>${button('code-use', 'ادامه با این کد', 'play')}</div></div>
  <small id="code-note" role="status">ادامه با کد، داستان فعلی این‌جا را عوض می‌کند.</small></div><nav>${button('back', 'بازگشت', 'arrow', 'secondary')}</nav>`
const hours = (t: number) => {
  const m = Math.floor(t / 60)
  return m < 60 ? fa(m) + ' دقیقه' : fa(Math.floor(m / 60)) + ' ساعت و ' + fa(m % 60) + ' دقیقه'
}
/** One button for every ending still unseen. It leads back to the last decision. */
const doorsTo = (s: Save) =>
  `<div class="endings">${(Object.keys(endings) as EndingId[]).filter((id) => !s.endings.includes(id)).map((id) => `<button data-do="seek-${id}">${icon('play')}<span>${endings[id].title}<small>برو به این پایان</small></span></button>`).join('')}</div>`
// Chapters reached, endings seen, jackets found.
export function journal(s: Save) {
  const seen = s.endings as EndingId[]
  return `<h2 id="panel-title">${icon('map')}دفتر محله</h2>
  <div class="detail"><p class="tally"><span>${icon('time')}${hours(s.seconds)}</span><span>${icon('coat')}<b dir="ltr">${fa(s.oranges.length)}/${fa(jackets.length)}</b></span><span>${icon('cup')}<b dir="ltr">${fa(seen.length)}/${fa(Object.keys(endings).length)}</b></span></p>
  <div class="chapters">${chapters
    .map((c, i) =>
      i <= s.best || s.done
        ? `<button data-do="chapter-${i}"${i === s.chapter && !s.done ? ' class="now"' : ''}><i>${fa(i + 1)}</i><span>${c.title}<small>${c.tag}</small></span></button>`
        : `<div class="shut"><i>${icon('lock')}</i><span>فصل ${fa(i + 1)}</span></div>`,
    )
    .join('')}</div>
  <h3>پایان‌ها</h3><div class="endings">${(Object.keys(endings) as EndingId[])
    .map((id) => s.done || seen.length ? `<button data-do="seek-${id}"${seen.includes(id) ? ' class="seen"' : ''}>${icon(seen.includes(id) ? 'cup' : 'play')}<span>${endings[id].title}<small>${seen.includes(id) ? 'دیده‌ای. دوباره ببین' : 'برو به این پایان'}</small></span></button>` : `<div class="${seen.includes(id) ? 'seen' : ''}">${icon(seen.includes(id) ? 'cup' : 'lock')}<span>${seen.includes(id) ? endings[id].title : '؟؟؟'}<small>${endings[id].hint}</small></span></div>`)
    .join('')}</div></div>
  <nav>${seen.length ? button('credits', 'تیتراژ پایانی', 'note') : ''}${s.done ? button('last-word', 'برگرد به تصمیم آخر', 'retry') : ''}${s.chapter || s.step || s.done ? button('story-new', 'داستان از اول', 'home') : ''}${button('code', 'کد ادامه', 'key')}${button('back', 'بازگشت', 'arrow', 'secondary')}</nav>`
}
const falls: Record<Street['fall'], [string, string]> = {
  caught: ['کاپشن‌پیچ شدی!', 'زیپ را تا بالای دماغت کشیدند. اوس‌جواد با قیچی نجاتت داد.'],
  cold: ['یخ زدی!', 'ننه‌گلی با سه لحاف و یک نصیحت، گرمت کرد.'],
  lost: ['گمش کردی!', 'رد پا زیر برف پنهان شد. دوباره امتحان کن.'],
  late: ['دیر رسیدی!', 'وقت تمام شد. این بار از کوچه‌های میانبر برو.'],
}
const area = (d: number) => (d < 2.6 ? ['داغ!', 1] : d < 6 ? ['گرم', 0.72] : d < 12 ? ['ولرم', 0.42] : ['سرد', 0.16]) as [string, number]

// The closing roll. Built once, then moved by the song and not by CSS, so that
// a slow frame can never pull the names away from the music.
const roll: [string, ...string[]][] = [
  ['بازی اصلی، داستان خانه، طراحی و مدل‌ها', 'امیرحسین آویژه — AiVizheh'],
  ['ادامهٔ داستان', 'بر پایهٔ نسخهٔ متن‌باز بازی'],
  ['مجسمه‌سازی شخصیت‌ها', 'Blender'],
  ['صفحهٔ گرامافون‌خانه‌ها', '«دیگه دیره»', 'اثر تورج شعبانخانی، از SoundCloud و آپارات'],
  ['رادیوی درِ بی‌نام', '«Homage»', 'اثر Mild High Club، از SoundCloud'],
  ['موسیقی پایانی', '«پس از برف»', 'سنتور، کمانچه، تنبک و دف', 'همه ساختهٔ کد، بدون هیچ نمونهٔ ضبط‌شده'],
  ['صدای شخصیت‌ها', 'صداهای ساختگی، ساختهٔ Gemini TTS', 'صدای هیچ آدم واقعی‌ای تقلید نشده'],
  ['موتور تصویر', 'نویسندگان Three.js'],
  ['فشرده‌سازی مدل‌ها', 'meshoptimizer — Arseny Kapoulkine'],
  ['قلم فارسی', 'وزیرمتن — The Vazirmatn Project Authors'],
  ['با هنرمندی', 'یک گربهٔ خیابانی', 'خپل، آدم‌برفی محله', 'و صد و چهارده بخاری'],
]
const creditsPage = `<div class="bill"></div><div class="crawl"><div><h2>فرار از پزشکیان</h2>${roll
  .map(([part, ...names]) => `<small>${part}</small>${names.map((n) => `<p>${n}</p>`).join('')}`)
  .join('')}<p class="note">همهٔ آدم‌ها کاریکاتورند و همهٔ اتفاق‌ها و حرف‌ها ساختگی.<br>هیچ جمله‌ای نقل‌قول واقعی نیست.</p><h3>برای همهٔ آن‌هایی که<br>خانه‌شان گرم نبود.</h3></div></div>`

export async function createStory(host: Host) {
  const { view, sound, screen } = host
  const [faces, kit, beyond] = await prepare()
  const { m, actor, house, environment } = view.share
  const city = createCity(view.renderer, view.camera, m, actor, environment, faces, kit, beyond, (id, opening) => cue(opening ? 'open' : 'shut', id === 'home' ? homeGate : places[id].door))
  await city.warm()
  const map = createMap($<HTMLCanvasElement>('minimap'), city.sketch('me'))
  const turntable = createTurntable($('player'), sound)
  let paper = false,
    sure = -1,
    inked: unknown = null,
    told = '',
    ledger = readLedger(),
    audit = 0,
    toastTime = 0
  const news: string[] = []
  let g!: Street
  let paused = false,
    shown = '',
    typed = 0,
    line = '',
    heard = '',
    board: ((dt: number) => void) | null = null,
    cardTime = 0,
    fromX = 0,
    fromZ = 0,
    left = 0,
    owed = 0,
    painted = 0,
    odd = false,
    prompt = '\0'
  const texts = new Map<string, string>()
  const set = (el: Element, v: string) => {
    const id = el.id || (el.id = 't' + texts.size)
    if (texts.get(id) === v) return
    texts.set(id, v)
    el.textContent = v
  }
  const wide = (el: HTMLElement, percent: number) => {
    const v = Math.round(percent * 2) / 2 + '%'
    if (el.style.width !== v) el.style.width = v
  }
  const cue = (name: StreetCue, at?: Point) => sound.townCue(name, g?.player, at, { run: !!g?.sprinting, inside: !!g?.indoors && !g.indoors.yard })
  const saved = (s: Save) => writeSave(s)
  function deed(name: string, amount = 1) {
    if (name.startsWith('met:')) {
      const who = name.slice(4)
      if (!ledger.met.includes(who)) ledger.met.push(who)
    } else if (name in ledger.sums) ledger.sums[name as Sum] += amount
  }
  // Twice a minute the ledger goes to the drawer, and at once when it matters.
  function check(dt: number) {
    if ((audit -= dt) < 0) {
      audit = 0.7
      const roof = places.lab,
        a = g.player
      if (g.mode === 'play' && !g.indoors && a.z < roof.z - roof.d / 2 && a.pitch > 0.24 && distance(a, { x: roof.x - 5.6, z: roof.z - roof.d / 2 }) < 15) {
        const want = Math.atan2(a.x - (roof.x - 5.6), a.z - (roof.z - roof.d / 2))
        if (Math.abs(Math.sin((a.yaw - want) / 2)) < 0.14) deed('pizza')
      }
      const fresh = reached(ledger, g.save)
      if (fresh.length) {
        news.push(...fresh.map((f) => `<b class="trophy ${f.grade}">${icon('cup')}</b><span><small>تروفی ${grades[f.grade]} گرفتی</small>${f.title}</span>`))
        writeLedger(ledger)
      }
    }
    // Good news waits while someone is after the player, or a scene is on.
    const quiet = g.mode !== 'scene' && !(g.mode === 'play' && g.chased)
    toastTime -= quiet ? dt : 0
    if (toastTime < -0.4 && news.length && quiet) {
      toastTime = 5
      const item = news.shift()!
      $('toast').innerHTML = item
      cue(item.includes('platinum') ? 'platinum' : 'trophy')
    }
    const told = toastTime >= 0 && quiet
    if ($('toast').hidden === told) {
      $('toast').hidden = !told
      $('hud').classList.toggle('news', told)
    }
  }
  function enter(save: Save) {
    paused = false
    shown = ''
    prompt = '\0'
    texts.clear()
    if (!save.flags.includes('out')) save.flags.push('out')
    paper = false
    sure = -1
    told = ''
    ledger = readLedger()
    ledger.sums.escape = Math.max(1, ledger.sums.escape)
    g = new Street(cue, save, saved)
    g.onDeed = deed
    fromX = g.player.x
    fromZ = g.player.z
    left = 0
    city.reset()
    $('hud').classList.remove('outside')
    $('hud').classList.add('in-town')
    for (const id of ['haskey', 'insulated', 'alert', 'subtitle', 'slats'].map($)) {
      if (id.id === 'subtitle') id.textContent = ''
      else id.hidden = true
    }
    tint('ice', 0)
    tint('threat', 0)
    $('town').hidden = false
    saved(save)
    sync()
  }
  function leave() {
    if (g) saved(g.save)
    if (g) writeLedger(ledger)
    turntable.stop()
    city.leave()
    sound.stopSong(0.4)
    for (const id of ['town', 'map', 'toast', 'plate', 'heat', 'eye', 'bars', 'speech', 'card', 'credits', 'photo', 'skip', 'alert', 'slats']) $(id).hidden = true
    tint('ice', 0)
    tint('threat', 0)
    $('hud').classList.remove('in-town', 'news')
    house.add(actor.root)
    board = null
    screen.refresh()
  }
  // Voices are fetched a chapter at a time, and decoded a few lines ahead.
  let voiced = false,
    late = 0
  function listen() {
    const v = sound.voices
    if (!v || !g) return
    void v.load('town')
    if (g.rolling.startsWith('end-') || g.mode === 'finale' || g.save.done) void v.load('ends')
    const bring = (n: number) => v.load(String(n).padStart(2, '0'))
    void bring(g.save.chapter).then(() => {
      // The next chapter opens with a voice, so its pack comes early.
      if (g.save.chapter + 1 < chapters.length) void bring(g.save.chapter + 1)
      if (g.mode === 'talk') for (const l of g.lines.slice(g.lineIndex, g.lineIndex + 4)) v.prepare(...(l.split('|') as [string, string]))
      else if (g.shot) for (const s of g.shot.list.slice(g.shot.index, g.shot.index + 3)) if (s.text || s.read) v.prepare(s.by ?? 'narrator', (s.text || s.read)!)
    })
  }
  // The last words of an ending appear one by one, as the narrator reads them.
  let reading: { lines: string[]; at: number; live: boolean; rest: number } | null = null,
    read = ''
  function readOut(dt: number) {
    if (!reading) return
    if (g.mode !== 'finale') return void (reading = null)
    const said = sound.voices?.said
    if (said && said.text === reading.lines[reading.at]) return void (reading.live = true)
    reading.rest = reading.live ? 0.45 : reading.rest - dt
    reading.live = false
    if (reading.rest > 0) return
    const text = reading.lines[++reading.at]
    if (!text) return void (reading = null)
    document.querySelectorAll('.words p')[reading.at]?.classList.add('told')
    // Without a recording the next line follows after a moment to read this one.
    reading.rest = sound.voice('narrator', text, null) ? 2.5 : 1.1
    if (reading.lines[reading.at + 1]) sound.voices?.prepare('narrator', reading.lines[reading.at + 1])
  }
  // Panels follow the engine's mode. Nothing here decides the story.
  function sync(force = false) {
    const key = paused ? (paper ? 'map' : 'paused') : g.mode + (g.mode === 'scene' ? '' : ':' + g.save.chapter + ':' + g.save.step)
    if (key === shown && !force) return
    const last = shown
    shown = key
    const mode = paused ? 'paused' : g.mode
    board = null
    $('bars').hidden = !(mode === 'scene' || mode === 'talk' || mode === 'card')
    $('bars').classList.toggle('slim', mode === 'talk')
    $('skip').hidden = mode !== 'scene'
    $('card').hidden = mode !== 'card'
    $('credits').hidden = !(mode === 'scene' && g.rolling === 'credits')
    $('speech').hidden = mode !== 'talk' && (mode !== 'scene' || g.rolling === 'credits')
    $('speech').className = mode
    line = heard = ''
    if (!['play', 'paused'].includes(mode)) sound.hush()
    listen()
    set($('hint'), '')
    if (mode === 'card') {
      cardTime = 0
      $('card').innerHTML = `<small>فصل ${fa(g.save.chapter + 1)}</small><h2>${g.chapter.title}</h2><p>${g.chapter.tag}</p>`
      cue('chapter')
    }
    if (g.rolling.startsWith('end-')) sound.loadSong().catch(() => {})
    $('photo').hidden = $('plate').hidden = true
    $('fade').style.opacity = '0'
    if (paper && paused) {
      const c = g.chapter
      screen.present(
        'map',
        `<div class="atlas"><canvas id="atlas" aria-label="نقشهٔ محله"></canvas><section><small>فصل ${fa(g.save.chapter + 1)}: ${c.title}</small><h2 id="panel-title">${fa(g.objective)}</h2><p>${advice(g)}</p>
        <ul><li class="me">تو</li><li class="pin">مقصد</li><li class="fire">آتش</li><li class="wool">کاپشن</li><li class="note">گرامافون (ذخیره)</li></ul><nav>${button('resume', 'بریم!', 'play', 'primary')}</nav></section></div>`,
      )
      map.open($<HTMLCanvasElement>('atlas'), g)
    } else if (mode === 'den') {
      screen.present('den', denPanel(g.indoors?.name ?? 'گرامافون', chapters.map((c) => c.title), told, sure))
    } else if (mode === 'paused') {
      screen.present(
        'town-pause',
        `<h2 id="panel-title">${icon('pause')}توقف بازی</h2><div class="detail"><p class="where">فصل ${fa(g.save.chapter + 1)}: ${g.chapter.title}<br><b>${fa(g.objective)}</b></p></div><nav>${button('resume', 'ادامهٔ بازی', 'play', 'primary')}${button('map', 'نقشه', 'map')}${button('journal', 'دفتر محله', 'book')}${button('scores', 'تروفی‌ها', 'cup')}${button('settings', 'تنظیمات', 'settings')}${button('home', 'ذخیره و منوی اصلی', 'home')}</nav>`,
      )
    } else if (mode === 'choice') {
      const s = g.step
      screen.present(
        'choice',
        s.t === 'choice' ? `<h2 id="panel-title">${s.ask}</h2><div class="options-list">${g.options.map((o, i) => `<button data-do="option-${i}">${o.label}</button>`).join('')}${g.closed.map((o) => `<p class="closed">${icon('lock')}<span>این راه هنوز بسته است: ${o.flag in endings ? endings[o.flag as EndingId].hint : 'به یک تصمیم قبلی بستگی دارد'}</span></p>`).join('')}</div>` : '',
      )
    } else if (mode === 'game') {
      const s = g.step
      if (s.t === 'use' && s.game) {
        screen.present('puzzle', `<h2 id="panel-title">${s.label}</h2><div id="board"></div><nav>${button('leave', 'بعداً برمی‌گردم', 'arrow', 'secondary')}</nav>`)
        board = openBoard($('board'), s.game, s.level ?? 1, (name) => cue(name), () => {
          if (g.mode !== 'game' || g.step !== s) return
          g.solved(true)
          sync()
        }, g.note)
      }
    } else if (mode === 'fallen') {
      const [title, text] = falls[g.fall]
      screen.present('fallen', `<h2 id="panel-title">${icon(g.fall === 'cold' ? 'snow' : 'coat')}${title}</h2><div class="detail"><p>${text}</p><small>از همین مرحله ادامه می‌دهی. چیزهایی که پیدا کرده‌ای سر جایش است.</small></div><nav>${button('recover', 'دوباره', 'retry', 'primary')}${button('home', 'ذخیره و منوی اصلی', 'home')}</nav>`)
    } else if (mode === 'finale') {
      sound.loadSong().catch(() => {})
      if (read !== g.ending) reading = { lines: endings[g.ending].lines, at: -1, live: false, rest: 0.8 }
      const e = endings[g.ending],
        n = g.save.endings.length,
        all = Object.keys(endings).length
      screen.present(
        'finale',
        `<small class="over">پایان ${fa(n)} از ${fa(all)}</small><h2 id="panel-title">${e.title}</h2><div class="detail"><div class="words">${e.lines.map((l) => `<p${read === g.ending ? ' class="told"' : ''}>${l}</p>`).join('')}</div>
        <div class="result"><div>زمان بازی<b>${hours(g.save.seconds)}</b></div><div>کاپشن‌ها<b dir="ltr">${fa(g.save.oranges.length)}/${fa(jackets.length)}</b></div><div>کاپشن‌پیچ<b>${fa(g.save.caught)} بار</b></div></div>
        ${n < all ? `<h3>پایان‌های دیگر</h3>${doorsTo(g.save)}` : ''}<small>همهٔ آدم‌ها کاریکاتورند و همهٔ اتفاق‌ها و حرف‌ها ساختگی. هیچ جمله‌ای نقل‌قول واقعی نیست.</small></div>
        <nav>${button('credits', 'تیتراژ پایانی', 'note', 'primary')}${n < all ? button('last-word', 'تصمیم دیگر', 'retry') : ''}${button('journal', 'همهٔ پایان‌ها', 'map')}${button('home', 'منوی اصلی', 'home')}</nav>`,
      )
      read = g.ending
    } else screen.present('', '', mode === 'play')
    if (!['finale', 'paused'].includes(mode)) read = ''
    if (['paused', 'choice', 'game', 'fallen', 'finale', 'den'].includes(mode)) host.release()
    else if (last && mode === 'play') host.grab()
    if (mode !== 'play') $('eye').hidden = $('alert').hidden = true
    $('map').hidden = false
  }
  function next() {
    if (paused) return
    if (g.mode === 'talk') {
      if (typed < line.length) typed = line.length
      else {
        g.nextLine()
        sync()
      }
    } else if (g.mode === 'scene') {
      if (g.rolling !== 'credits') g.nextShot()
    }
    else if (g.mode === 'card' && cardTime > 0.5) g.mode = 'play'
    sync()
  }
  // Names on the frame, then the crawl. Everything is a function of song time.
  let titled = -1,
    waited = 0
  function openCredits() {
    paused = false
    g.credits()
    titled = -1
    waited = 0
    $('credits').innerHTML = creditsPage
    sound.playSong().catch((e) => {
      console.warn(e)
      waited = 99
    })
  }
  function drawCredits() {
    const s = g.shot
    if (!s) return
    const page = $('credits'),
      bill = page.firstElementChild as HTMLElement,
      crawl = page.lastElementChild as HTMLElement
    if (titled !== s.index) {
      titled = s.index
      const b = s.now.bill
      bill.className = 'bill' + (s.index === 0 ? ' main' : s.index % 2 ? ' left' : '')
      bill.innerHTML = s.index === 0 ? '<small>تیتراژ پایانی</small><h2>فرار از پزشکیان</h2><p>Jacket or Run</p>' : b ? `<h3>${b[0]}</h3><p>${b[1]}</p>` : ''
    }
    const fade = clamp(Math.min(s.t - 0.25, s.now.secs - 0.3 - s.t) / 0.5, 0, 1)
    bill.style.opacity = String(fade)
    bill.style.transform = `translateY(${(1 - clamp((s.t - 0.25) / 0.9, 0, 1)) ** 3 * 16}px)`
    const t = g.reel - crawlFrom
    crawl.style.visibility = t > 0 ? 'visible' : 'hidden'
    if (t > 0) {
      // The dedication stops in the middle and stays for the last chord.
      const inner = crawl.firstElementChild as HTMLElement,
        last = inner.lastElementChild as HTMLElement
      const h = page.clientHeight,
        stop = last.offsetTop + last.offsetHeight / 2 - h / 2
      const k = clamp(t / (bar * 15.2), 0, 1)
      inner.style.transform = `translateY(${h - (h + stop) * k}px)`
    }
  }
  function hud(dt: number) {
    const s = g.step
    const cut = g.mode === 'scene' ? g.shot : null
    const dim = cut?.now.fade ? Math.max(cut.now.fade === 'out' ? 0 : 1 - cut.t / 0.9, cut.now.fade === 'in' ? 0 : 1 - (cut.now.secs - cut.t) / 0.8) : 0
    $('fade').style.opacity = String(clamp(dim, 0, 1))
    const plate = cut?.now.plate
    $('plate').hidden = !plate
    if (plate) {
      if (inked !== cut!.now) {
        inked = cut!.now
        $('plate').innerHTML = `${plate[1] ? `<small>${plate[1]}</small>` : ''}${plate[2] ? `<small>${plate[2]}</small>` : ''}<b>${plate[0]}</b>`
      }
      $('plate').style.setProperty('--in', String(clamp(Math.min((cut!.t - 0.5) / 1.1, (cut!.now.secs - cut!.t) / 0.7), 0, 1)))
      $('plate').style.setProperty('--wide', String(cut!.t))
    }
    const a = g.player
    if (g.mode === 'talk' || (g.mode === 'scene' && g.rolling !== 'credits')) {
      const raw = g.mode === 'talk' ? g.lines[g.lineIndex] : (g.shot?.now.by ?? '') + '|' + (g.shot?.now.text ?? '')
      const [who, text] = raw.split('|')
      // Words without a subtitle count as well: the opening plate has only those.
      const aloud = text || (g.mode === 'scene' && g.shot?.now.read) || ''
      if (aloud !== heard) {
        heard = aloud
        line = text
        typed = g.mode === 'scene' ? text.length : 0
        const name = who && who in cast ? cast[who as keyof typeof cast].name : ''
        $('speech').innerHTML = (name ? `<b>${name}</b>` : '') + '<p></p>' + (g.mode === 'talk' ? `<i>${sign(touch ? icon('arrow') : '<kbd>E</kbd>', 'cross')}</i>` : '')
        $('speech').hidden = !text
        const other = who === 'me' || g.mode === 'scene' ? null : g.speaker
        if (text) voiced = sound.voice(who || 'narrator', text, other && [a, other], g.mode === 'scene' ? 0.28 : 0.04, g.mode === 'scene' ? 2.5 : 8)
        else if (aloud) sound.voice('narrator', aloud, null, 1, 5)
        else sound.hush()
        late = 0
        listen()
      }
      // The words appear as they are spoken.
      const said = sound.voices?.said
      late += dt
      if (said?.text === line) typed = Math.max(typed, line.length * Math.min(1, sound.voices!.progress * 1.07))
      else if (!voiced || late > 0.45) typed = Math.min(line.length, typed + dt * 52)
      // A scene may open without a word, before the box has ever held one.
      const p = $('speech').querySelector('p')
      const n = Math.floor(typed)
      // Hidden letters keep their place, so the box never reflows.
      if (p && p.dataset.n !== String(n)) {
        p.dataset.n = String(n)
        p.innerHTML = n >= line.length ? line : line.slice(0, n) + '<s>' + line.slice(n) + '</s>'
      }
    }
    const print = g.mode === 'scene' ? g.shot?.now.photo : undefined
    const after = print ? g.shot!.t - (g.shot!.now.secs - 4.6) : -1
    $('photo').hidden = after < 0
    if (after >= 0) {
      set($('photo').lastElementChild!, print!)
      $('photo').style.setProperty('--flash', String(clamp(1 - after / 0.7, 0, 1)))
      $('speech').hidden = true
    }
    if (g.mode === 'card' && (cardTime += dt) > 3.6) {
      g.mode = 'play'
      sync()
    }
    $('slats').hidden = !g.hidden || g.mode !== 'play'
    tint('ice', g.mode === 'play' ? (35.4 - g.temp) * 0.26 : 0)
    tint('threat', g.mode === 'play' && g.chased ? 0.42 + 0.18 * Math.sin(g.time * 7) : 0)
    // A shout from the street must not hang under the words of a scene.
    if (g.mode !== 'play') return set($('subtitle'), '')
    set($('degrees'), fa(g.temp.toFixed(1)) + '°C')
    // A bar that grows by a hair makes the whole page paint again.
    wide($('warmth'), clamp((g.temp - 32) * 20, 0, 100))
    wide($('energy'), g.stamina)
    const faint = g.fatigue ? '0.38' : '1'
    if ($('energy').style.opacity !== faint) $('energy').style.opacity = faint
    set($('objective'), fa(g.objective))
    const [tea, wool] = $('town').querySelectorAll('b')
    set(tea, fa(g.save.tea))
    set(wool, fa(Math.ceil(g.coat)))
    $('town').querySelector<HTMLElement>('.wool')!.hidden = !g.coat
    $('hud').classList.toggle('woolly', g.coat > 0)
    map.small(g, dt)
    $('tea').classList.toggle('ready', g.save.tea > 0 && g.temp < 35.4)
    // Timed steps borrow the clock row.
    const t = g.countdown
    set($('clock'), t > 0 ? fa(Math.floor(t / 60)) + ':' + fa(String(Math.floor(t % 60)).padStart(2, '0')) : '')
    $('clock').classList.toggle('hurry', t > 0 && t < 20 && s.t !== 'hold' && s.t !== 'evade')
    const heat = g.goal ? null : g.heat,
      meter = $('heat')
    meter.hidden = heat === null
    if (heat !== null) {
      const [word, f] = area(heat)
      set(meter.lastElementChild!, word)
      const bar = meter.querySelector('em')!
      wide(bar, f * 100)
      meter.dataset.level = String(Math.round(f * 4))
    }
    const wary = g.suspicion
    $('eye').hidden = wary < 0.04 || g.chased
    wide($('eye').querySelector('em')!, wary * 100)
    $('alert').hidden = !g.chased || !!g.hidden
    set($('alert'), g.guards.some((q) => q.boss && q.state === 'chase') ? 'پزشکیان دنبالت است!' : 'مأمورها دنبالت هستند!')
    let hint = g.hintTime > 0 ? g.hint : ''
    if (s.t === 'tail') hint = g.tailWarn > 0.4 ? 'زیادی نزدیکی!' : g.tailGap > 17 ? 'داری گمش می‌کنی!' : hint
    set($('hint'), hint)
    set($('subtitle'), g.shoutTime > 0 ? g.shout : '')
    const action = g.near?.label ?? ''
    if (action !== prompt) {
      prompt = action
      $('action').innerHTML = action ? sign(touch ? icon('hand') : '<kbd>E</kbd>', 'cross') + action : ''
      $('use').classList.toggle('ready', !!action)
    }
  }
  return {
    enter,
    leave,
    sync,
    next,
    get street() {
      return g
    },
    get live() {
      return !paused && g.mode === 'play'
    },
    get paused() {
      return paused
    },
    pause() {
      if (paused || g.mode === 'finale' || g.mode === 'fallen') return
      paused = true
      paper = false
      saved(g.save)
      writeLedger(ledger)
      turntable.update(0, null, null, 0)
      sync()
    },
    // The map stops the street, so there is time to read it.
    pan: map.pan,
    chart() {
      if (paused || g.mode !== 'play') return
      paused = paper = true
      sync()
    },
    resume() {
      paused = paper = false
      sync()
    },
    interact() {
      g.interact()
      sync()
    },
    drink: () => g.drink(),
    look(x: number, y: number) {
      if (g.hidden) return
      g.player.yaw -= x
      g.player.pitch = clamp(g.player.pitch - y, -1.48, 1.48)
    },
    act(action: string) {
      const [name, n] = action.split(/-(?=\d+$)/)
      if (name === 'option') g.choose(+n)
      else if (name === 'chapter') {
        paused = false
        g.replay(+n)
      } else if (action === 'map') {
        if (g.mode !== 'play') return false
        paused = paper = true
      } else if (action === 'den-leave') {
        g.mode = 'play'
        told = ''
        sure = -1
      } else if (name === 'slot-save') {
        const at = g.record
        if (!at) return true
        sure = -1
        told = writeSlot(+n, { save: { ...g.save, at }, when: Date.now(), den: at }) ? 'ضبط شد. این صفحه همیشه همین‌جا می‌ماند.' : 'حافظهٔ مرورگر پر است یا بسته است. ضبط نشد.'
        deed('keep')
        cue('done')
      } else if (name === 'slot-load') {
        const kept = readSlots()[+n]
        if (!kept) return true
        if (sure !== +n) {
          sure = +n
          told = 'جلو رفتنِ بعد از این صفحه پاک می‌شود. اگر لازمش داری، اول ضبطش کن.'
        } else {
          this.enter(tidy({ ...freshSave(), ...structuredClone(kept.save) }))
          return true
        }
      } else if (action === 'credits') openCredits()
      else if (action === 'skip') {
        if (g.rolling === 'credits') sound.stopSong(0.8)
        g.endScene()
      }
      else if (action === 'leave') g.solved(false)
      else if (action === 'recover') g.recover()
      else if (action === 'last-word') {
        paused = false
        g.lastWord()
      } else if (action.startsWith('seek-') && action.slice(5) in endings) {
        paused = false
        g.seek(action.slice(5) as EndingId)
      } else return false
      fromX = g.player.x
      fromZ = g.player.z
      sync(true)
      return true
    },
    update(dt: number, input: StreetInput, turn: { x: number; y: number }) {
      const fixed = 1 / 60
      g.tongue = sound.lips(dt)
      readOut(dt)
      if (!paused) {
        const credits = g.mode === 'scene' && g.rolling === 'credits'
        if (credits) {
          // The song is the clock. Without sound the frame time does.
          const at = sound.songTime
          waited += dt
          g.direct(at === null ? (waited > 4 ? dt : 0) : clamp(at - g.reel, 0, 1))
          left = 0
          drawCredits()
        } else if (g.mode === 'scene') {
          g.tick(dt, input)
          left = 0
          if (g.encore) {
            g.encore = false
            openCredits()
          }
        } else {
          // The head turns by the clock of the screen: in whole steps it would stutter.
          if (g.mode === 'play') this.look(turn.x * dt, turn.y * dt)
          left += dt
          while (left >= fixed) {
            fromX = g.player.x
            fromZ = g.player.z
            g.tick(fixed, input)
            left -= fixed
          }
        }
        sync()
        if (g.mode === 'game') board?.(dt)
        // Eyes and ears take every other picture for a steady one, and a slow processor gets a breath.
        owed += dt
        odd = !odd
        if (!ps4 || g.mode !== 'play' || odd) {
          let fire = 99
          for (const i of g.lit) fire = Math.min(fire, distance(barrels[i], g.player))
          sound.town(
            {
              live: !credits,
              inside: credits || (!!g.indoors && !g.indoors.yard && g.mode !== 'scene'),
              storm: !!g.env.storm,
              dawn: !!g.env.dawn,
              wary: g.mode === 'play' && g.suspicion > 0.12,
              chased: g.mode === 'play' && g.chased,
              hidden: !!g.hidden,
              fire: credits ? 99 : g.mode === 'scene' ? 6 : fire,
              record: turntable.playing,
            },
            owed,
          )
          owed = 0
        }
        painted += dt
        if (!ps4 || g.mode !== 'play' || painted > 0.045) {
          hud(painted)
          painted = 0
        }
        check(dt)
        if (g.murmur) {
          const { who, text, at } = g.murmur
          if (g.mode === 'play' && sound.voice(who, text, [g.player, at])) g.shoutTime = Math.max(g.shoutTime, 0.6 + text.length * 0.09)
          g.murmur = null
        }
      } else if (paper) map.full(g, dt)
      const near = (p: Point) => distance(p, g.player) < 13
      const den = Object.values(places).find((p) => (isDen(p.id) || p.id === 'lab') && near(p.door))
      const quiet = paused || !['play', 'den'].includes(g.mode)
      const song = quiet ? null : g.record ? 'den' : g.indoors?.id === 'lab' ? 'lab' : null
      if (!paused || !paper) turntable.update(dt, den ? (den.id === 'lab' ? 'lab' : 'den') : null, song, host.loudness())
      // The horn shakes with our own tune, or sways along with a player we cannot hear into.
      const t = g.time
      g.beat = sound.beat || (turntable.playing ? 0.5 + 0.3 * Math.sin(t * 2.3) * Math.sin(t * 0.7) + 0.2 * Math.sin(t * 5.1) : 0)
      // A teleport is never a stride.
      const jump = Math.hypot(g.player.x - fromX, g.player.z - fromZ) > 1
      const k = jump ? 1 : left / fixed
      city.draw(g, paused ? 0 : dt, fromX + (g.player.x - fromX) * k, fromZ + (g.player.z - fromZ) * k)
    },
  }
}
export type Story = Awaited<ReturnType<typeof createStory>>
