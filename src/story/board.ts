import { fa, sign } from '../ui'
import type { Puzzle } from './chapters'
import { clarity, drift, flow, guess, load, makeCode, makeFuse, makeLock, makeMemory, makePipes, makeTune, makeValve, press, runLock, runTune, runValve, strike, turn, wave } from './puzzles'

// Touch-first panels for the puzzle rules. Each returns its own frame step.
type Sfx = 'pick' | 'deny' | 'done' | 'boom'
type Board = { how: string; html: string; wire: (el: HTMLElement) => ((dt: number) => void) | void }
const svg = (w: number, h: number, inner: string, cls = '') => `<svg class="board ${cls}" viewBox="0 0 ${w} ${h}">${inner}</svg>`
const ring = (cx: number, cy: number, r: number, from: number, to: number) => {
  const p = (a: number) => (cx + r * Math.sin(a)).toFixed(2) + ' ' + (cy - r * Math.cos(a)).toFixed(2)
  return `M${p(from)}A${r} ${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${p(to)}`
}
const dough = [
  '<path d="M4 15Q4 8 12 8T20 15Q20 19 12 19T4 15Z"/><path d="M8 12L10 14M13 11L15 13"/>',
  '<path d="M12 3Q17 8 17 13A5 5 0 0 1 7 13Q7 10 9 8Q10 11 12 11Q11 7 12 3Z"/>',
  '<circle cx="7" cy="8" r="1.5"/><circle cx="14" cy="6" r="1.5"/><circle cx="17" cy="12" r="1.5"/><circle cx="9" cy="15" r="1.5"/><circle cx="15" cy="18" r="1.5"/>',
  '<path d="M4 20L14 10M13 5L19 11L16 14L10 8Z"/>',
]
const names = ['خمیر', 'آتش', 'کنجد', 'پارو']

export function openBoard(host: HTMLElement, kind: Puzzle, level: number, sfx: (s: Sfx) => void, finish: () => void, note: { digits: number[]; read: boolean } | null = null) {
  const rand = Math.random
  let over = false
  const win = () => {
    if (over) return
    over = true
    sfx('done')
    host.classList.add('solved')
    setTimeout(finish, 620)
  }
  const boards: Record<Puzzle, () => Board> = {
    pipes() {
      const p = makePipes(level, rand),
        s = 56
      const spin = p.cells.map(() => 0)
      const arm = ['M0 0V-28', 'M0 0H28', 'M0 0V28', 'M0 0H-28']
      const cells = p.cells
        .map((m, i) => {
          const d = arm.filter((_, k) => m & (1 << k)).join('')
          return `<g data-i="${i}" transform="translate(${44 + (i % p.w) * s} ${28 + Math.floor(i / p.w) * s})"><rect x="-26" y="-26" width="52" height="52" rx="7"/><g class="pipe"><path class="shell" d="${d}"/><path class="bore" d="${d}"/><circle r="9"/></g></g>`
        })
        .join('')
      const end = (x: number, y: number, on: string) => `<g class="end ${on}" transform="translate(${x} ${28 + y * s})"><path class="shell" d="M-14 0H14"/><path class="bore" d="M-14 0H14"/></g>`
      return {
        how: 'روی لوله‌ها بزن تا بچرخند و گاز از چپ به راست برسد',
        html: svg(p.w * s + 32, p.h * s, end(6, p.from, 'wet') + cells + end(p.w * s + 26, p.to, 'sink'), 'pipes'),
        wire(el) {
          const tiles = [...el.querySelectorAll<SVGGElement>('[data-i]')]
          const paint = () => {
            const f = flow(p)
            tiles.forEach((t, i) => t.classList.toggle('wet', f.wet.has(i)))
            el.querySelector('.sink')!.classList.toggle('wet', f.done)
            return f.done
          }
          tiles.forEach((t, i) =>
            t.addEventListener('pointerdown', () => {
              if (over) return
              p.cells[i] = turn(p.cells[i])
              t.querySelector<SVGGElement>('.pipe')!.style.transform = `rotate(${++spin[i] * 90}deg)`
              sfx('pick')
              if (paint()) win()
            }),
          )
          paint()
        },
      }
    },
    fuse() {
      const f = makeFuse(level, rand)
      return {
        how: 'فیوزهایی را بالا بزن که جمعشان دقیقاً به بار لازم برسد',
        html: `<div class="load"><span>بار لازم<b>${fa(f.need)}</b></span><i><em></em></i><span>بار فعلی<b class="now">${fa(0)}</b></span></div><div class="breakers">${f.amps.map((a, i) => `<button data-i="${i}" aria-pressed="false"><i></i><b>${fa(a)}</b></button>`).join('')}</div>`,
        wire(el) {
          el.querySelectorAll<HTMLButtonElement>('[data-i]').forEach((b, i) =>
            b.addEventListener('pointerdown', () => {
              if (over) return
              f.on[i] = !f.on[i]
              b.setAttribute('aria-pressed', String(f.on[i]))
              const sum = load(f)
              el.querySelector('.now')!.textContent = fa(sum)
              const bar = el.querySelector<HTMLElement>('.load em')!
              bar.style.width = Math.min(100, (sum / f.need) * 100) + '%'
              el.querySelector('.load')!.classList.toggle('over', sum > f.need)
              sfx(sum > f.need ? 'deny' : 'pick')
              if (sum === f.need) win()
            }),
          )
        },
      }
    },
    valve() {
      const v = makeValve(level)
      const span = (p: number) => -2.2 + 4.4 * p
      let open = false
      return {
        how: 'دکمه را نگه دار تا فشار بالا برود و عقربه را در ناحیهٔ سبز نگه دار',
        html: svg(240, 168, `<path class="dial" d="${ring(120, 100, 78, -2.2, 2.2)}"/><path class="green"/><path class="red" d="${ring(120, 100, 78, 1.98, 2.2)}"/><path class="held" d="${ring(120, 100, 60, -2.2, 2.2)}" pathLength="1"/><path class="needle" d="M120 104V36"/><circle class="hub" cx="120" cy="100" r="9"/><text x="120" y="142"></text>`, 'gauge') + '<button class="press primary"><span>باز کردن شیر</span></button>',
        wire(el) {
          const b = el.querySelector<HTMLElement>('.press')!
          const key = (e: KeyboardEvent) => {
            if (!el.isConnected) return document.removeEventListener('keydown', key), document.removeEventListener('keyup', key)
            if (e.code === 'Space' || e.code === 'KeyE') {
              e.preventDefault()
              open = e.type === 'keydown'
            }
          }
          document.addEventListener('keydown', key)
          document.addEventListener('keyup', key)
          b.addEventListener('pointerdown', (e) => {
            open = true
            // A controller has no pointer to capture.
            if (e.isTrusted) b.setPointerCapture(e.pointerId)
          })
          for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => (open = false))
          const green = el.querySelector('.green')!,
            needle = el.querySelector<SVGElement>('.needle')!,
            held = el.querySelector<SVGElement>('.held')!,
            text = el.querySelector('text')!
          return (dt) => {
            if (over) return
            const done = runValve(v, dt, open)
            if (v.burst) sfx('boom')
            green.setAttribute('d', ring(120, 100, 78, span(v.mid - v.half), span(v.mid + v.half)))
            needle.style.transform = `rotate(${span(v.p)}rad)`
            held.style.strokeDashoffset = String(1 - Math.min(1, v.held / v.need))
            text.textContent = fa(Math.max(0, Math.ceil(v.need - v.held))) + ' ثانیه'
            el.classList.toggle('good', Math.abs(v.p - v.mid) < v.half)
            if (done) win()
          }
        },
      }
    },
    code() {
      const c = makeCode(level, rand)
      if (note) c.secret = [...note.digits]
      let list: number[] = []
      const n = c.secret.length
      return {
        how: !note ? `رمز ${fa(n)} رقم متفاوت دارد. سبز یعنی رقم و جا درست، زرد یعنی فقط رقم درست` : note.read ? 'رمزی را که روی برگه خواندی بزن، از چپ به راست' : `رمز ${fa(n)} رقم دارد و روی برگهٔ دیوار همین اتاق نوشته شده. زرد یعنی رقم درست، جا غلط`,
        html: `<div class="safe"><div class="tries">${note?.read ? `<p class="slip" dir="ltr">${c.secret.map(fa).join(' ')}</p>` : ''}</div><div class="entry"><div class="slots">${'<b></b>'.repeat(n)}</div><div class="digits">${Array.from({ length: c.max }, (_, i) => `<button data-n="${i + 1}">${fa(i + 1)}</button>`).join('')}<button data-n="0" aria-label="پاک کردن">⌫</button></div></div></div>`,
        wire(el) {
          const slots = [...el.querySelectorAll<HTMLElement>('.slots b')],
            tries = el.querySelector('.tries')!,
            slip = el.querySelector('.slip')
          const paint = () => {
            slots.forEach((s, i) => (s.textContent = list[i] ? fa(list[i]) : ''))
            el.querySelectorAll<HTMLButtonElement>('[data-n]').forEach((b) => (b.disabled = list.includes(+b.dataset.n!)))
          }
          el.querySelectorAll<HTMLButtonElement>('[data-n]').forEach((b) =>
            b.addEventListener('click', () => {
              if (over || list.length === n) return
              const d = +b.dataset.n!
              if (d) list.push(d)
              else list.pop()
              sfx('pick')
              paint()
              if (list.length < n) return
              const ok = guess(c, list)
              const t = c.tries.at(-1)!
              ;(slip ?? tries).insertAdjacentHTML(slip ? 'afterend' : 'afterbegin', `<div><span dir="ltr">${t.guess.map(fa).join(' ')}</span><em dir="ltr">${'<i class="green"></i>'.repeat(t.green)}${'<i class="amber"></i>'.repeat(t.amber)}${'<i></i>'.repeat(n - t.green - t.amber)}</em></div>`)
              if (ok) return win()
              sfx('deny')
              // Nobody stays locked out. Later tries give a digit away.
              if (c.tries.length === 7) el.querySelector('.how')!.textContent = `روی در، جای انگشت مانده: رقم اول ${fa(c.secret[0])} است`
              setTimeout(() => {
                list = []
                paint()
              }, 380)
            }),
          )
          paint()
        },
      }
    },
    lock() {
      const l = makeLock(level, rand)
      return {
        how: 'وقتی عقربه روی شکاف طلایی رسید بزن. اشتباه، یک پین را برمی‌گرداند',
        html: svg(200, 168, `<circle class="dial" cx="100" cy="84" r="66"/><path class="notch"/><path class="needle" d="M100 84V24"/><circle class="hub" cx="100" cy="84" r="24"/><path class="hole" d="M100 76a6 6 0 0 1 3 11l2 10h-10l2-10a6 6 0 0 1 3-11z"/>`, 'lock') + `<div class="pins">${'<i></i>'.repeat(l.pins)}</div><button class="press primary"><span>بزن!</span></button>`,
        wire(el) {
          const pins = [...el.querySelectorAll('.pins i')],
            notch = el.querySelector('.notch')!,
            needle = el.querySelector<SVGElement>('.needle')!
          const paint = () => {
            notch.setAttribute('d', ring(100, 84, 66, l.notch - l.half, l.notch + l.half))
            pins.forEach((p, i) => p.classList.toggle('on', i < l.done))
          }
          const hit = () => {
            if (over) return
            const ok = strike(l, rand)
            sfx(ok ? 'pick' : 'deny')
            el.classList.remove('miss')
            void el.offsetWidth
            if (!ok) el.classList.add('miss')
            paint()
            if (l.done === l.pins) win()
          }
          el.querySelector('.press')!.addEventListener('pointerdown', hit)
          const key = (e: KeyboardEvent) => {
            if (!el.isConnected) return document.removeEventListener('keydown', key)
            if (!e.repeat && (e.code === 'Space' || e.code === 'KeyE')) {
              e.preventDefault()
              hit()
            }
          }
          document.addEventListener('keydown', key)
          paint()
          return (dt) => {
            if (!over) runLock(l, dt)
            needle.style.transform = `rotate(${l.angle}rad)`
          }
        },
      }
    },
    tune() {
      const r = makeTune(level, rand)
      const label = ['موج', 'قدرت', 'زاویه']
      return {
        how: 'پیچ‌ها را بچرخان تا موج طلایی روی موج آبی بنشیند و همان‌جا بماند',
        html: svg(320, 110, '<path class="grid" d="M0 55H320M80 0V110M160 0V110M240 0V110"/><path class="target"/><path class="mine"/>', 'scope') + `<div class="clear"><em></em></div><p class="hands">${sign('', 'updown')} عوض کردن پیچ ${sign('', 'sides')} چرخاندن پیچ</p><div class="dials">${r.dial.map((d, i) => `<label>${label[i]}<input type="range" dir="ltr" min="0" max="1" step="0.002" value="${d}" data-i="${i}"></label>`).join('')}</div>`,
        wire(el) {
          el.querySelectorAll<HTMLInputElement>('input').forEach((a, i) => a.addEventListener('input', () => (r.dial[i] = a.valueAsNumber)))
          const target = el.querySelector('.target')!,
            mine = el.querySelector('.mine')!,
            bar = el.querySelector<HTMLElement>('.clear em')!
          const draw = (d: number[], noise: number) => {
            let s = ''
            for (let x = 0; x <= 320; x += 4) s += (x ? 'L' : 'M') + x + ' ' + (55 - 48 * wave(x / 320, d) + (Math.random() - 0.5) * noise).toFixed(1)
            return s
          }
          return (dt) => {
            if (over) return
            const done = runTune(r, dt)
            const c = clarity(r)
            target.setAttribute('d', draw(r.aim.map((_, i) => drift(r, i)), 0))
            mine.setAttribute('d', draw(r.dial, 9 * (1 - c)))
            bar.style.width = c * 100 + '%'
            el.classList.toggle('good', c > 0.8)
            if (done) win()
          }
        },
      }
    },
    memory() {
      const m = makeMemory(level, rand)
      return {
        how: 'خوب نگاه کن و همان ترتیب را تکرار کن',
        html: `<div class="simon">${dough.map((d, i) => `<button data-i="${i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>${names[i]}</button>`).join('')}</div><div class="pins">${'<i></i>'.repeat(m.order.length)}</div>`,
        wire(el) {
          const b = [...el.querySelectorAll<HTMLButtonElement>('[data-i]')],
            pins = [...el.querySelectorAll('.pins i')]
          let clock = 0,
            shown = 0,
            live = false
          const replay = (wait = 0.7) => {
            live = false
            shown = 0
            clock = -wait
          }
          const flash = (n: number) => {
            b[n].classList.add('lit')
            setTimeout(() => b[n].classList.remove('lit'), 330)
          }
          b.forEach((a, n) =>
            a.addEventListener('pointerdown', () => {
              if (over || !live) return
              flash(n)
              const r = press(m, n)
              sfx(r === 'wrong' ? 'deny' : 'pick')
              pins.forEach((p, i) => p.classList.toggle('on', i < (r === 'ok' ? m.next : r === 'wrong' ? 0 : m.round)))
              if (r === 'done') win()
              else if (r !== 'ok') replay(1.1)
            }),
          )
          return (dt) => {
            if (live || over) return
            clock += dt
            el.classList.add('watch')
            if (clock < 0.62 || shown > m.round) return
            clock = 0
            if (shown === m.round) {
              live = true
              el.classList.remove('watch')
              pins.forEach((p) => p.classList.remove('on'))
            } else {
              flash(m.order[shown++])
              sfx('pick')
            }
          }
        },
      }
    },
  }
  const b = boards[kind]()
  host.className = 'puzzle ' + kind
  host.innerHTML = `<p class="how">${b.how}</p>${b.html}`
  return b.wire(host) ?? (() => {})
}
