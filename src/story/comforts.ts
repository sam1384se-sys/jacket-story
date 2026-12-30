import type { PlaceId } from './world'

// What stands, hangs and lies in the rooms, from tools/comforts.py.
// u runs along the street front, v from the door inwards, y up.
export type Face = 'in' | 'out' | 'left' | 'right'
export type Piece = [name: string, u: number, v: number, y: number, face?: Face, tint?: number, scale?: number, wide?: number]
type Shop = Exclude<PlaceId, 'power' | 'gas'>

/** Half the width of what hangs on a wall at the height of a picture. */
export const spans: Record<string, number> = {
  taghche: 0.52, spices: 0.64, pans: 0.74, tarset: 0.6, sconce: 0.22, pinboard: 0.68, iranmap: 0.82, eyechart: 0.26, calendar: 0.28, speaker: 0.2, flue: 0.24, basin: 0.6,
  mirrorframe: 0.56, coats: 0.55, plates: 0.6, pendulum: 0.24, discwall: 0.6,
}
/** What homes.ts hangs on the side walls. No picture goes behind it. */
export const hooks: readonly (readonly [PlaceId, string, number, number])[] = [
  ['nane', 'coats', -4.7, 1.55], ['teahouse', 'coats', 4.7, 1.55], ['radio', 'coats', -4.7, 3.6], ['bakery', 'coats', -4.7, 4.4], ['bakery', 'plates', 4.7, 8.6], ['school', 'coats', 8.7, 1.6], ['school', 'coats', 8.7, 4.3],
  ['clinic', 'coats', -4.7, 1.6], ['pharmacy', 'coats', -4.7, 4.4], ['workshop', 'coats', -5.7, 7.6], ['bath', 'coats', -6.7, 1.7],
]
/** Footprints of what nobody can walk through: width, depth, height. */
export const footprints: Record<string, readonly [number, number, number]> = {
  stool: [0.42, 0.42, 0.45], sidetable: [0.62, 0.62, 0.6], yarn: [0.42, 0.42, 0.3], picnic: [0.4, 0.36, 0.65], deskchair: [0.6, 0.55, 1.1], chair: [0.44, 0.5, 1], floorlamp: [0.34, 0.34, 1.5],
  sacks: [1.1, 0.5, 0.6], breadrack: [0.78, 0.56, 1.8], ivstand: [0.45, 0.45, 1.9], screen: [1.9, 0.4, 1.7], wheelchair: [0.7, 1, 1], medtrolley: [0.68, 0.48, 0.95], weighing: [0.42, 0.55, 1.4],
  toolbox: [0.62, 0.42, 0.35], engine: [0.85, 0.85, 1.2], drum: [0.6, 0.8, 1.2], handtruck: [0.6, 0.6, 1.2], pallet: [1.12, 1.02, 1.1], garden: [1.4, 0.6, 0.5], micstand: [0.4, 0.4, 1.5], safe: [0.72, 0.62, 1], cooler5: [0.4, 0.36, 1.3],
  basin: [1.1, 0.42, 0.8], satchels: [0.95, 0.35, 0.4],
}

export const comforts: Partial<Record<PlaceId, Piece[]>> = {
  nane: [
    ['calendar', -4.7, 8.4, 1.72, 'left'], ['taghche', -4.7, 7.05, 1.62, 'left'], ['taghche', -3.5, 10.7, 1.62, 'out'], ['pans', -4.7, 9.75, 1.95, 'left'], ['picnic', -4.2, 9.9, 0.03, 'left'],
    ['sidetable', -4.3, 7.1, 0.03, 'left'], ['yarn', -4.15, 2.3, 0.03, 'left'], ['kilim', -2.6, 8.7, 0.035, 'out', 0xa83a3a, 1.1], ['stool', 2.95, 6.1, 0.03], ['crystalbowl', -0.85, 10.1, 0.96, 'out'],
    ['teatray', -1.6, 10.1, 0.96, 'out'], ['herbs', -3.4, 9.5, 3.16, 'out'], ['floorlamp', 4.35, 9.35, 0.03], ['sconce', 1.0, 10.7, 1.95, 'out'], ['socket', 0.55, 10.7, 0.4, 'out'],
  ],
  teahouse: [
    ['calendar', -4.7, 8.45, 1.72, 'left'], ['taghche', -4.7, 7.05, 1.62, 'left'], ['tarset', -4.7, 4.3, 1.86, 'left'], ['spices', -1.1, 10.7, 1.5, 'out'], ['pans', 0.75, 10.7, 2.3, 'out'],
    ['stool', -1.2, 9.05, 0.03], ['stool', 1.1, 9.05, 0.03], ['sidetable', -4.3, 8.5, 0.03, 'left'], ['picnic', -2.35, 10.35, 0.03, 'out'], ['teatray', 0.55, 9.92, 1.07, 'out'], ['sconce', 4.7, 4.3, 1.95, 'right'],
    ['herbs', 0, 7.9, 3.16, 'out'], ['crystalbowl', -4.3, 8.5, 0.61, 'left', 0, 0.8], ['socket', 4.7, 8.6, 0.4, 'right'],
  ],
  radio: [
    ['calendar', 4.7, 8.9, 1.72, 'right'], ['speaker', 2.95, 10.7, 2.05, 'out'], ['speaker', -2.95, 10.7, 2.05, 'out'], ['micstand', -1.75, 8.2, 0.03, 'out'], ['micstand', 2.3, 7.2, 0.03, 'out'],
    ['pinboard', 4.7, 7.6, 1.7, 'right'], ['pinboard', -4.7, 2.3, 1.62, 'left'], ['reelplayer', -4.2, 6.3, 2.02, 'left'], ['stool', 1.2, 7.95, 0.03], ['floorlamp', 4.35, 2.15, 0.03], ['tarset', 4.7, 3.4, 1.86, 'right'],
    ['sidetable', -4.25, 9.9, 0.03, 'left'], ['kilim', 0, 9.3, 0.035, 'out', 0x54456f, 1.1], ['teatray', 3.6, 9.9, 0.46, 'out', 0, 0.8], ['stool', 3.6, 9.9, 0.03], ['socket', 3.5, 10.7, 0.4, 'out'], ['extinguisher', -3.5, 10.7, 1, 'out'],
  ],
  bakery: [
    ['calendar', -4.7, 2.75, 1.72, 'left'], ['breadrack', 3.75, 10.2, 0.03, 'out'], ['breadrack', -3.35, 10.2, 0.03, 'out'], ['peels', 2.6, 10.62, 0.03, 'out'], ['rolling', 4.15, 5.75, 0.965, 'right'], ['sacks', 4.3, 7.6, 0.03, 'right'],
    ['goods', -1.75, 3, 1.02, 'in', 0, 0.8], ['spices', 4.7, 3.1, 1.5, 'right'], ['pendant', -2.6, 3, 3.3, 'out', 0xa33a36], ['pendant', 3.7, 5.2, 3.3, 'out', 0xa33a36], ['pans', 4.7, 5.3, 2.1, 'right'], ['extinguisher', -4.7, 9.55, 1, 'left'],
    ['stool', -3.4, 4.25, 0.03], ['taghche', -4.7, 8.35, 1.7, 'left'], ['socket', -4.7, 3.6, 1.2, 'left'],
  ],
  school: [
    ['calendar', 3.65, 10.7, 1.72, 'out'], ['iranmap', -6.4, 10.7, 1.85, 'out'], ['abacus', -4.6, 9.75, 0.92, 'out'], ['chair', -3.3, 9.9, 0.03, 'out'], ['satchels', 8.35, 2.95, 0.03, 'right'], ['satchels', -8.35, 7.4, 0.03, 'left', 0, 1],
    ['extinguisher', 8.7, 6.2, 1, 'right'], ['pinboard', -8.7, 3.3, 1.62, 'left'], ['pinboard', 8.7, 7.6, 1.62, 'right'], ['kilim', 0, 8.9, 0.035, 'out', 0x2f6b62, 1.3], ['tube2', -4.5, 4.2, 3.3], ['tube2', 4.5, 4.2, 3.3], ['tube2', -4.5, 8, 3.3], ['tube2', 4.5, 8, 3.3],
    ['crystalbowl', 3.2, 6.6, 0.76, 'out', 0, 0.7], ['paperwork', -3.05, 4, 0.76, 'out', 0, 0.9], ['socket', 6.2, 10.7, 0.4, 'out'],
  ],
  clinic: [
    ['calendar', -2.1, 10.7, 1.85, 'out'], ['eyechart', 2.1, 10.7, 1.85, 'out'], ['ivstand', -4.35, 9.05, 0.03, 'left'], ['screen', -3.75, 5.75, 0.03, 'out', 0, 0.84], ['medtrolley', -2.4, 10.35, 0.03, 'out'], ['wheelchair', 2.7, 10, 0.03, 'out'],
    ['weighing', 4.3, 1.55, 0.03, 'right'], ['extinguisher', -4.7, 9.85, 1.1, 'left'], ['paperwork', 0, 10.05, 0.96, 'out', 0, 0.9], ['tube2', 0, 2.9, 3.3], ['tube2', 0, 8.2, 3.3], ['pinboard', 4.7, 3.4, 1.72, 'right'], ['socket', 1.5, 10.7, 1.2, 'out'],
    ['stool', -2.95, 7.3, 0.03],
  ],
  pharmacy: [
    ['calendar', -4.7, 7.15, 1.75, 'left'], ['goods', -1.45, 6, 1.07, 'in'], ['stool', -2.3, 7.15, 0.03], ['weighing', -4.2, 8, 0.03, 'left'], ['crystalbowl', 4.25, 2.7, 0.92, 'right', 0, 0.85], ['extinguisher', 4.7, 8.2, 1.1, 'right'],
    ['tube2', 0, 3, 3.3], ['tube2', 0, 8, 3.3], ['eyechart', -4.7, 5.75, 1.8, 'left'], ['pinboard', -4.7, 2.6, 1.72, 'left'], ['socket', -4.7, 6.6, 1.2, 'left'], ['paperwork', -2.4, 6, 1.07, 'in', 0, 0.8],
  ],
  workshop: [
    ['calendar', -5.7, 6.5, 1.72, 'left'], ['engine', 2.9, 5.9, 0.03, 'out'], ['drum', -5.15, 9.6, 0.03, 'left'], ['toolbox', 1.75, 5.2, 0.03, 'out'], ['stool', -1.1, 5.2, 0.03], ['extinguisher', -5.7, 1.5, 1, 'left'], ['pinboard', 4.95, 10.7, 1.65, 'out'],
    ['pendant', -2.4, 5.2, 3.3, 'out', 0x8c2f2a], ['pendant', 2.9, 5.6, 3.3, 'out', 0x8c2f2a], ['handtruck', 4.9, 10.2, 0.03, 'out'], ['ducting', -4.5, 8.8, 3.3], ['ducting', -2.5, 8.8, 3.3], ['ducting', -0.5, 8.8, 3.3], ['ducting', 1.5, 8.8, 3.3], ['ducting', 3.5, 8.8, 3.3],
    ['tube2', -5, 3.9, 3.3, 'left'], ['tube2', 5, 3.9, 3.3, 'right'], ['goods', 5.25, 4.9, 0.97, 'right'], ['socket', 5.7, 6, 1.2, 'right'],
  ],
  greenhouse: [
    ['calendar', 2.15, 0.3, 1.75, 'in'], ['hanging', -2.2, 3, 3.3], ['hanging', 2.2, 3.1, 3.3], ['hanging', -2.2, 6, 3.3], ['hanging', 2.2, 5.9, 3.3], ['hanging', 0, 9.2, 3.3], ['hanging', -5.2, 9.3, 3.3], ['hanging', 5.2, 9.2, 3.3],
    ['garden', -2.6, 10.2, 0.03, 'out'], ['sacks', 2.8, 10.35, 0.03, 'out'], ['stool', 1.5, 9.5, 0.03], ['pendant', 0, 4.6, 3.3, 'out', 0x2f7a6c],
  ],
  bath: [
    ['calendar', 6.7, 3.9, 1.8, 'right'], ['basin', 3.7, 8.7, 0.03, 'out'], ['basin', -3.7, 8.7, 0.03, 'out'], ['ladle', 4.4, 2.95, 0.52, 'out'], ['clogs', -6.35, 2.7, 0.03, 'left'], ['stool', 2.4, 4.2, 0.03], ['sconce', 6.7, 4.8, 1.95, 'right'], ['sconce', -6.7, 3.4, 1.95, 'left'],
    ['kilim', 0, 3.2, 0.035, 'out', 0x2f7a8c, 1.15], ['ladle', 5.0, 8.4, 0.03, 'out'], ['taghche', 6.7, 7.75, 1.95, 'right'],
  ],
  warehouse: [
    ['calendar', 0.35, 10.7, 1.85, 'out'], ['pallet', -3.1, 9.7, 0.03, 'out'], ['pallet', 3.3, 9.7, 0.03, 'out'], ['handtruck', -3.7, 1.6, 0.03, 'in'], ['safe', -1.75, 10.35, 0.03, 'out'], ['extinguisher', 7.7, 5, 1, 'right'], ['pinboard', -1.75, 10.7, 1.75, 'out'],
    ['pendant', -2.5, 5.9, 3.3, 'out', 0x2f5b52], ['pendant', 2.5, 5.9, 3.3, 'out', 0x2f5b52], ['pendant', 0, 2.4, 3.3, 'out', 0x2f5b52], ['pendant', 0, 8.8, 3.3, 'out', 0x2f5b52],
    ['ducting', -6, 9, 3.3], ['ducting', -4, 9, 3.3], ['ducting', -2, 9, 3.3], ['ducting', 2, 9, 3.3], ['ducting', 4, 9, 3.3], ['ducting', 6, 9, 3.3], ['paperwork', -0.05, 10.1, 1.02, 'out', 0, 0.55], ['stool', 1.35, 10.1, 0.03],
  ],
  office: [
    ['calendar', -2.3, 4.9, 1.75, 'out'], ['pinboard', 2.1, 4.9, 1.65, 'out'], ['cooler5', -7.95, 4.65, 0.03, 'out'], ['deskchair', 7.6, 9.55, 0.03, 'out', 0x35557f], ['deskchair', -7.6, 9.55, 0.03, 'out', 0x7d3b34], ['safe', -4.3, 14.3, 0.03, 'out'],
    ['floorlamp', 2.7, 10.55, 0.03], ['floorlamp', -2.7, 10.55, 0.03], ['paperwork', 0.1, 12.35, 0.92, 'out'], ['extinguisher', 9.7, 8.1, 1, 'right'], ['sconce', -1.3, 4.9, 1.98, 'out'], ['sconce', 1.0, 4.9, 1.98, 'out'], ['kilim', 0, 3.2, 0.035, 'out', 0x7d1f2b, 1.35],
    ['sidetable', -9.25, 4.45, 0.03, 'out'], ['chair', 7.95, 4.45, 0.03, 'out'], ['rose', 0, 2.7, 3.3], ['rose', 0, 11.6, 3.3], ['goods', 4.4, 13.6, 0.92, 'out'], ['iranmap', 6.6, 14.7, 1.85, 'out'], ['paperwork', -8.7, 2.3, 0.87, 'left'], ['paperwork', 8.7, 2.3, 0.87, 'right'],
  ],
  den1: [
    ['calendar', -3.2, 3.75, 1.75, 'left'], ['floorlamp', -2.65, 5.6, 0.03], ['sidetable', -2.65, 3.55, 0.03, 'left'], ['sconce', -3.2, 5.4, 1.95, 'left'], ['stool', 0.95, 5.55, 0.03], ['tarset', 1.95, 0.3, 1.8, 'in', 0, 0.8],
  ],
  den2: [
    ['calendar', -3.7, 3.75, 1.75, 'left'], ['floorlamp', -3.15, 5.6, 0.03], ['sidetable', -3.15, 3.55, 0.03, 'left'], ['sconce', -3.7, 5.4, 1.95, 'left'], ['stool', 0.95, 5.55, 0.03], ['reelplayer', 1.9, 6.72, 0.46, 'out'], ['stool', 1.9, 6.72, 0.03],
  ],
  den3: [
    ['calendar', -3.7, 3.75, 1.75, 'left'], ['floorlamp', -3.15, 5.6, 0.03], ['sidetable', -3.15, 3.55, 0.03, 'left'], ['sconce', -3.7, 5.4, 1.95, 'left'], ['stool', 0.95, 5.55, 0.03], ['yarn', 2.45, 6.7, 0.03, 'out'],
  ],
  lab: [
    ['calendar', 7.2, 6.85, 1.72, 'right'], ['tube2', -3.6, 2.4, 3.3], ['tube2', 0, 2.4, 3.3], ['tube2', 3.6, 2.4, 3.3], ['tube2', 0, 6.8, 3.3], ['extinguisher', 0.9, 8.7, 1.1, 'out'], ['drum', -6.7, 7.9, 0.03, 'out'], ['stool', 1.9, 6.75, 0.03], ['deskchair', -1.5, 6.9, 0.03, 'in', 0x2a2f36],
  ],
}

// How the wall and the ceiling of a room are dressed. Wood takes the colour.
export const trims: Partial<Record<PlaceId, { wood?: number; beams?: boolean; frieze?: boolean }>> = {
  nane: { wood: 0x6a452c, beams: true }, teahouse: { wood: 0x59391f, beams: true }, bakery: { wood: 0x6e4b2f, beams: true }, radio: { wood: 0x3a3266, frieze: true }, school: { wood: 0x3b6654, frieze: true },
  workshop: { wood: 0x4a5560 }, office: { wood: 0x4a2c1c, frieze: true }, warehouse: { wood: 0x4b5a66 }, clinic: { frieze: true }, pharmacy: { frieze: true }, bath: { frieze: true },
  den1: { wood: 0x6a452c, beams: true }, den2: { wood: 0x35564a, beams: true }, den3: { wood: 0x3a4560, beams: true },
}

// Every house stopped tearing off its pages on a day of its own.
export type Day = { season: 'بهار' | 'تابستان' | 'پاییز' | 'زمستان'; day: number; month: string; week: string; note: string }
export const days: Record<Shop, Day> = {
  nane: { season: 'زمستان', day: 10, month: 'بهمن ماه', week: 'جشن سده', note: 'چراغ رو براتون روشن گذاشتم' },
  radio: { season: 'زمستان', day: 24, month: 'بهمن ماه', week: 'روز رادیو', note: 'امشب پخش زنده داریم' },
  school: { season: 'زمستان', day: 3, month: 'دی ماه', week: 'چهارشنبه', note: 'امتحان ریاضی! مداد بیارید' },
  den3: { season: 'زمستان', day: 7, month: 'دی ماه', week: 'یکشنبه', note: 'کتری همیشه داغه' },
  clinic: { season: 'تابستان', day: 1, month: 'شهریور ماه', week: 'روز پزشک', note: 'شیفت شب: همه بیدار' },
  teahouse: { season: 'پاییز', day: 30, month: 'آذر ماه', week: 'شب یلدا', note: 'انار و حافظ، مهمون تقی' },
  bakery: { season: 'زمستان', day: 1, month: 'دی ماه', week: 'دوشنبه', note: 'پخت اول: پنج صبح' },
  pharmacy: { season: 'زمستان', day: 22, month: 'دی ماه', week: 'دوشنبه', note: 'شربت سینه رسید' },
  workshop: { season: 'زمستان', day: 5, month: 'دی ماه', week: 'جمعه', note: 'روغن نیسان آبی یادت نره' },
  office: { season: 'زمستان', day: 29, month: 'دی ماه', week: 'دوشنبه', note: 'بخشنامه: سردتون نیست' },
  bath: { season: 'زمستان', day: 12, month: 'دی ماه', week: 'جمعه', note: 'آب گرم تا نُه شب' },
  greenhouse: { season: 'زمستان', day: 15, month: 'اسفند ماه', week: 'روز درختکاری', note: 'نهال‌ها رو ببر بیرون' },
  warehouse: { season: 'زمستان', day: 25, month: 'دی ماه', week: 'پنجشنبه', note: 'تحویل بخاری: شاید فردا' },
  den1: { season: 'پاییز', day: 7, month: 'آبان ماه', week: 'روز کوروش', note: 'صفحهٔ نو رسید' },
  den2: { season: 'بهار', day: 13, month: 'فروردین ماه', week: 'سیزده‌به‌در', note: 'سبزه رو گره بزن' },
  lab: { season: 'پاییز', day: 7, month: 'مهر ماه', week: 'پخت آخر', note: 'بازی بعدی…' },
}
