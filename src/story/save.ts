import type { Save } from './street'
import { blankLedger, type Ledger } from './feats'

// Everybody who plays on this device has a name and a drawer of their own:
// the running save, four records kept by hand, achievements and fast escapes.
// The first drawer uses the old names, so nobody loses a story.
const names = 'jacket.players.v1'
export type Player = { id: string; name: string }
export type Slot = { save: Save; when: number; den: string }
export const shelves = 4
function read<A>(key: string): A | null {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') as A | null
  } catch {
    return null
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
type Roster = { now: string; list: Player[] }
export function roster(): Roster {
  const r = read<Roster>(names)
  const list = Array.isArray(r?.list) ? r.list.filter((p) => typeof p?.id === 'string' && typeof p.name === 'string').slice(0, 12) : []
  if (!list.some((p) => !p.id)) list.unshift({ id: '', name: 'بازیکن ۱' })
  return { now: list.some((p) => p.id === r?.now) ? r!.now : '', list }
}
export const player = () => {
  const r = roster()
  return r.list.find((p) => p.id === r.now)!
}
const tidyName = (s: string) => s.replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 18)
export function addPlayer(name: string) {
  const r = roster(),
    clean = tidyName(name)
  if (!clean || r.list.length >= 12) return false
  const id = 'p' + Date.now().toString(36)
  return write(names, { now: id, list: [...r.list, { id, name: clean }] })
}
export function renamePlayer(name: string) {
  const r = roster(),
    clean = tidyName(name)
  if (!clean) return false
  return write(names, { ...r, list: r.list.map((p) => (p.id === r.now ? { ...p, name: clean } : p)) })
}
export const choosePlayer = (id: string) => void write(names, { ...roster(), now: id })
const drawer = (name: string, id = player().id) => 'jacket.' + name + '.v1' + (id ? '.' + id : '')

// The menu reads this before the neighbourhood itself has loaded.
export function readSave(id?: string): Partial<Save> | null {
  const s = read<Partial<Save>>(drawer('story', id))
  return s && typeof s === 'object' && Number.isInteger(s.chapter) ? s : null
}
export const writeSave = (s: Save) => void write(drawer('story'), s)
export function readSlots(): (Slot | null)[] {
  const list = read<(Slot | null)[]>(drawer('slots'))
  return Array.from({ length: shelves }, (_, i) => {
    const s = Array.isArray(list) ? list[i] : null
    return s && s.save && Number.isInteger(s.save.chapter) ? s : null
  })
}
export function writeSlot(i: number, slot: Slot) {
  const list = readSlots()
  list[i] = structuredClone(slot)
  return write(drawer('slots'), list)
}
export function readLedger(id?: string): Ledger {
  const l = read<Partial<Ledger>>(drawer('feats', id)),
    base = blankLedger()
  return l && typeof l === 'object' ? { earned: { ...l.earned }, sums: { ...base.sums, ...l.sums }, met: Array.isArray(l.met) ? l.met : [] } : base
}
export const writeLedger = (l: Ledger) => void write(drawer('feats'), l)
export function readRuns(old: number[]): number[] {
  const id = player().id
  const list = read<number[]>(drawer('runs', id)) ?? (id ? [] : old)
  return Array.isArray(list) ? list.filter(Number.isFinite).slice(0, 5) : []
}
export const writeRuns = (list: number[]) => void write(drawer('runs'), list)
// Once past the house gate, nobody has to escape the house again.
export const underway = (s: Partial<Save> | null) => !!s && !s.done && (s.chapter! > 0 || (s.step ?? 0) > 0 || (s.seconds ?? 0) > 0 || !!s.flags?.includes('out'))
