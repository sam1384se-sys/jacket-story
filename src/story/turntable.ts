import type { Sound } from '../audio'
import { carried } from '../files'

// The two songs of the hidden rooms come from their own SoundCloud players.
// Where SoundCloud is filtered, Aparat's player takes over for the songs it has.
// A private package may carry them inside. Whoever has none of these hears a
// quiet tune of our own.
export type Song = 'den' | 'lab'
const songs: Record<Song, { track: string; title: string; loud: number; clip?: string }> = {
  // Mastered far louder than the other one, for a room where people rest.
  den: { track: 'https://soundcloud.com/milad-eshraghi/touraj-shaabankhani-cheshmaye', title: 'Touraj Shabankhani — Digeh Direh', loud: 0.5, clip: 'idD2l' },
  lab: { track: 'https://api.soundcloud.com/tracks/637594467', title: 'Homage (Slowed)', loud: 1 },
}
const origin = 'https://w.soundcloud.com'
const aparat = 'https://www.aparat.com'
// Safari, and every browser of an iPhone, starts no sound in another site's frame before a tap inside it.
const strict = 'GestureEvent' in window

export function createTurntable(root: HTMLElement, sound: Sound) {
  let ready: Song | null = null,
    now: Song | null = null,
    frame: HTMLIFrameElement | null = null,
    heard = false,
    own = false,
    wait = 0,
    volume = -1,
    able = false,
    reach: 'unknown' | 'asked' | 'yes' | 'no' = 'unknown',
    card: HTMLIFrameElement | null = null
  const post = (method: string, value?: unknown) => frame?.contentWindow?.postMessage(JSON.stringify({ method, value }), origin)
  window.addEventListener('message', (e) => {
    if (e.origin !== origin || !frame || e.source !== frame.contentWindow || typeof e.data !== 'string') return
    let method = ''
    try {
      method = JSON.parse(e.data).method
    } catch {
      return
    }
    if (method === 'ready') {
      able = true
      for (const name of ['play', 'pause', 'finish']) post('addEventListener', name)
      volume = -1
      if (now) post('play')
    } else if (method === 'play') heard = !!now
    else if (method === 'pause') heard = false
    else if (method === 'finish') {
      post('seekTo', 0)
      post('play')
    }
  })
  // Aparat's page answers nobody else's script. An answer of any kind means that it is not blocked here.
  function probe() {
    if (reach === 'yes' || reach === 'asked') return
    reach = 'asked'
    const stop = new AbortController(),
      late = setTimeout(() => stop.abort(), 8000)
    fetch(aparat + '/robots.txt', { mode: 'no-cors', cache: 'no-store', signal: stop.signal })
      .then(() => (reach = 'yes'))
      .catch(() => (reach = 'no'))
      .finally(() => clearTimeout(late))
  }
  // Heard, not seen, like the other player.
  function show(song: Song | null) {
    if (!song) {
      card?.remove()
      card = null
      return
    }
    if (card) return
    frame?.remove()
    frame = null
    card = document.createElement('iframe')
    card.allow = 'autoplay; encrypted-media'
    card.referrerPolicy = 'strict-origin-when-cross-origin'
    card.title = songs[song].title
    card.tabIndex = -1
    card.src = `${aparat}/video/video/embed/videohash/${songs[song].clip}/vt/frame?autoplay=true&recom=self`
    root.append(card)
  }
  function load(song: Song | null) {
    if (song === ready) return
    ready = song
    frame?.remove()
    frame = null
    heard = able = false
    root.replaceChildren()
    if (!song || import.meta.env.VITE_OFFLINE || !navigator.onLine) return
    const s = songs[song]
    if (s.clip && !strict) probe()
    frame = document.createElement('iframe')
    frame.allow = 'autoplay'
    frame.title = s.title
    frame.src = origin + '/player/?url=' + encodeURIComponent(s.track) + '&color=%23d6a14f&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=false'
    // Heard, not seen. The closing credits name both musicians.
    frame.tabIndex = -1
    root.append(frame)
  }
  return {
    /** `near` loads the player ahead of time, `song` is the one to play now. */
    update(dt: number, near: Song | null, song: Song | null, level: number) {
      if (carried(`songs/${song ?? near ?? now}.ogg`)) {
        const fine = sound.record(song ?? near, !!song)
        if (song !== now) wait = 0
        now = song
        heard = sound.needle !== null
        if (now && !heard) wait += dt
        own = !!now && !heard && (!fine || wait > 12)
        sound.tune(own ? now : null)
        return
      }
      sound.record(null, false)
      load(song ?? near)
      if (song !== now) {
        if (now) post('pause')
        now = song
        heard = own = false
        wait = 0
        show(null)
        if (now) post('play')
      }
      const loud = Math.round(level * (ready ? songs[ready].loud : 1))
      if (volume !== loud) {
        volume = loud
        post('setVolume', loud)
      }
      if (now && !heard) wait += dt
      // Give the player a moment. The room must not stay silent for long.
      const clip = !!now && !heard && !!songs[now].clip && reach === 'yes' && !import.meta.env.VITE_OFFLINE && navigator.onLine
      if (clip && level > 0 && (card || wait > (!frame ? 0 : able ? 4 : 2.5))) show(now)
      else if (card) show(null)
      own = !!now && !heard && !card && wait > (frame ? 4 : 0.6)
      sound.tune(own ? now : null)
    },
    get playing() {
      return !!now && (heard || own || !!card)
    },
    stop() {
      post('pause')
      sound.record(null, false)
      now = null
      show(null)
      load(null)
      sound.tune(null)
    },
  }
}
