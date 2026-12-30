import * as T from 'three'

// How much a device can carry. It is judged twice: once when the game opens,
// for what cannot change later, and then every second while it runs.
//   2  a computer: shadows, sharp mirrors, far detail
//   1  a phone
//   0  an old phone: shorter reach, fewer flakes, a calmer mirror
const store = 'jacket.weak.v2'
/** A PS4 has a fair graphics card behind a slow processor, and always the same screen. */
export const ps4 = !!import.meta.env?.VITE_PS4
const starting = 'jacket.start.v1',
  sixty = 'jacket.sixty.v2'
let shaky = false
if (ps4)
  try {
    // Earlier packages changed the quality by themselves, and saved that.
    if (!localStorage.getItem(sixty)) {
      const kept = JSON.parse(localStorage.getItem('jacket.snow.v1') || '{}')
      delete kept.high
      localStorage.setItem('jacket.snow.v1', JSON.stringify(kept))
      for (const old of [store, starting, 'jacket.pace.v1', 'jacket.sixty.v1']) localStorage.removeItem(old)
      localStorage.setItem(sixty, '1')
    }
    // Three starts in a row that never reached the title: this one is modest, and only this one.
    const tries = +(localStorage.getItem(starting) ?? 0)
    localStorage.setItem(starting, String(tries + 1))
    shaky = tries > 2
  } catch {}
/** The title is there, so the device can carry this quality. */
export function started() {
  try {
    if (ps4) localStorage.setItem(starting, '0')
  } catch {}
}
function old() {
  if (shaky) return true
  try {
    const kept = localStorage.getItem(store)
    if (kept) return kept === '1'
  } catch {}
  if (ps4) return false
  const { userAgent: ua } = navigator,
    memory = (navigator as { deviceMemory?: number }).deviceMemory
  // The iPhone X and 8 stop at iOS 16. Newer ones have moved on.
  const ios = ua.match(/(?:iPhone|iPad|iPod).*? OS (\d+)_/)
  if (ios) return +ios[1] < 17
  const android = ua.match(/Android (\d+)/)
  return !!android && ((memory ?? 4) <= 4 || +android[1] < 11)
}
const plain = old()
const handheld = !ps4 && typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches
export const level = {
  /** Plain surfaces and half-size pictures, for as long as this page is open. */
  plain,
  /** The light copies of all shapes: what a phone in a hand can tell apart. */
  light: plain || handheld,
  /** A shorter sum for each pixel, with the same picture from a few steps away. */
  lean: plain || handheld,
  now: 1 as 0 | 1 | 2,
  /** Share of the full resolution, 1 when there is time to spare. */
  scale: 1,
}
/** What the player picked in the settings stands. The clock may only fill a blank. */
export function remember(weak: boolean, picked = true) {
  try {
    if (!picked && localStorage.getItem(store)) return
    localStorage.setItem(store, weak ? '1' : '0')
  } catch {}
}
/** Half as wide and high on an old phone, which is a quarter of the memory. */
export function fit<A extends T.Texture>(t: A): A {
  const image = t.image as HTMLImageElement
  if (!level.plain || !image?.width || image.width <= 256) return t
  const c = document.createElement('canvas')
  c.width = image.width >> 1
  c.height = image.height >> 1
  c.getContext('2d')!.drawImage(image, 0, 0, c.width, c.height)
  t.image = c as unknown as HTMLImageElement
  t.anisotropy = 1
  t.needsUpdate = true
  return t
}
/** The graphics card has its own copy of a still shape. Give the first one back. */
export function release(geo: T.BufferGeometry) {
  for (const a of [geo.index, ...Object.values(geo.attributes)])
    if (a instanceof T.BufferAttribute)
      a.onUpload(function (this: T.BufferAttribute) {
        ;(this as { array: unknown }).array = null
      })
}

/** A screen shows pictures at a steady beat, but the clock that reports them trembles.
 * Close to one or two beats of sixty means exactly that: then every picture moves the
 * street by the same step, and nothing jerks at a full sixty. */
export function beat(dt: number) {
  const slack = ps4 ? 0.006 : 0.0025
  for (const n of [1, 2]) if (Math.abs(dt - n / 60) < slack) return n / 60
  return dt
}

/** Watches the clock while someone plays, and trades sharpness for smoothness. */
export function createPace(changed: () => void): { readonly strained: boolean; frame(dt: number): void } {
  const times: number[] = []
  let trial = 0,
    calm = 0,
    patience = 8,
    rest = 0,
    strained = 0
  const steps = [1, 0.85, 0.72, 0.6]
  let at = 0
  const set = (next: number) => {
    at = next
    level.scale = steps[Math.min(at, steps.length - 1)]
    times.length = 0
    changed()
  }
  // On a television every change shows, and the console's time goes elsewhere: what the player picked stays.
  if (ps4) return { strained: false, frame() {} }
  return {
    /** Steps beyond the last size shorten the reach of the eye as well. */
    get strained() {
      return at >= steps.length
    },
    frame(dt: number) {
      // A pause, a new shader or a phone call is no judgement of the device.
      if (dt > 0.3 || dt <= 0) return
      if (rest > 0) return void (rest -= dt)
      times.push(dt)
      if (times.length < 50) return
      const median = [...times].sort((a, b) => a - b)[25]
      times.length = 0
      if (at >= steps.length) {
        strained += median * 50
        if (strained > 25) remember(true, false)
      }
      if (median > 1 / 51) {
        calm = 0
        if (!at) trial = median
        if (at < steps.length) {
          // It got worse right after it was made sharper: wait longer next time.
          if (patience < 120 && at) patience *= 1.5
          set(at + 1)
          rest = 0.4
        } else if (median > trial * 0.9) {
          // Nothing helped, so the pixels were not to blame. A phone that saves
          // its battery shows 30 pictures a second whatever we do.
          strained = 0
          set(0)
          rest = 90
        }
      } else if (median < 1 / 56 && at) {
        calm += median * 50
        if (calm < patience) return
        calm = 0
        patience *= 2
        set(at - 1)
        rest = 0.4
      } else calm = 0
    },
  }
}
