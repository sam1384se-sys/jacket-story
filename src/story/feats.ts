import type { icon } from '../ui'
import type { Save } from './street'

// Achievements. Each player on the device keeps a ledger of their own.
export type Sum = 'tea' | 'slip' | 'hide' | 'board' | 'metres' | 'chapter' | 'clean' | 'thaw' | 'keep' | 'caught' | 'pizza' | 'escape'
export type Ledger = { earned: Record<string, number>; sums: Record<Sum, number>; met: string[] }
export const blankLedger = (): Ledger => ({ earned: {}, sums: { tea: 0, slip: 0, hide: 0, board: 0, metres: 0, chapter: 0, clean: 0, thaw: 0, keep: 0, caught: 0, pizza: 0, escape: 0 }, met: [] })
export type Grade = 'bronze' | 'silver' | 'gold' | 'platinum'
export const grades: Record<Grade, string> = { bronze: 'برنز', silver: 'نقره', gold: 'طلا', platinum: 'پلاتین' }
type Feat = { id: string; grade: Grade; title: string; text: string; badge: Parameters<typeof icon>[0]; secret?: boolean; of?: number; so: (l: Ledger, s: Partial<Save>) => number | boolean }
const flags = (s: Partial<Save>, ...names: string[]) => names.filter((n) => s.flags?.includes(n)).length
export const feats: Feat[] = [
  { id: 'escape', grade: 'bronze', title: 'در باز شد', text: 'از خانه فرار کن', badge: 'key', so: (l, s) => l.sums.escape > 0 || flags(s, 'out') > 0 },
  { id: 'coat', grade: 'bronze', title: 'یک لایه بیشتر', text: 'اولین کاپشن را از روی برف بردار', badge: 'coat', so: (_, s) => (s.oranges?.length ?? 0) > 0 },
  { id: 'coats', grade: 'silver', title: 'چوب‌لباسی متحرک', text: 'پانزده کاپشن پیدا کن', badge: 'coat', of: 15, so: (_, s) => s.oranges?.length ?? 0 },
  { id: 'wardrobe', grade: 'gold', title: 'کمددیواری محله', text: 'هر سی کاپشن را پیدا کن', badge: 'coat', of: 30, so: (_, s) => s.oranges?.length ?? 0 },
  { id: 'slip', grade: 'bronze', title: 'لیز خوردی!', text: 'از دست پزشکیان در برو', badge: 'run', so: (l) => l.sums.slip > 0 },
  { id: 'slips', grade: 'silver', title: 'ماهی توی برف', text: 'ده بار از تعقیب فرار کن', badge: 'run', of: 10, so: (l) => l.sums.slip },
  { id: 'caught', grade: 'bronze', title: 'کاپشن‌پیچ', text: 'یک بار هم که شده، گیر بیفت', badge: 'exit', so: (l, s) => l.sums.caught > 0 || (s.caught ?? 0) > 0 },
  { id: 'hide', grade: 'bronze', title: 'سطل زبالهٔ باوقار', text: 'ده بار قایم شو', badge: 'lock', of: 10, so: (l) => l.sums.hide },
  { id: 'clean', grade: 'silver', title: 'بی‌ردپا', text: 'سه فصل را بدون زمین‌خوردن تمام کن', badge: 'snow', of: 3, so: (l) => l.sums.clean },
  { id: 'thaw', grade: 'bronze', title: 'از لب یخ', text: 'با دمای زیر ۳۳ درجه، خودت را به گرما برسان', badge: 'temp', so: (l) => l.sums.thaw > 0 },
  { id: 'tea', grade: 'bronze', title: 'قند پهلو', text: 'ده لیوان چای بخور', badge: 'tea', of: 10, so: (l) => l.sums.tea },
  { id: 'met', grade: 'silver', title: 'همسایهٔ خوب', text: 'با ده نفر از محله احوال‌پرسی کن', badge: 'hand', of: 10, so: (l) => l.met.length },
  { id: 'board', grade: 'bronze', title: 'آچار ده', text: 'ده دستگاه را راه بینداز', badge: 'settings', of: 10, so: (l) => l.sums.board },
  { id: 'walk', grade: 'silver', title: 'کفش آهنی', text: 'پنج کیلومتر توی برف راه برو', badge: 'map', of: 5000, so: (l) => l.sums.metres },
  { id: 'keep', grade: 'bronze', title: 'روی صفحه بماند', text: 'کنار یک گرامافون ذخیره کن', badge: 'note', so: (l) => l.sums.keep > 0 },
  { id: 'dens', grade: 'silver', title: 'سه صفحهٔ قدیمی', text: 'هر سه اتاق گرامافون را پیدا کن', badge: 'note', of: 3, so: (_, s) => flags(s, 'x:den1', 'x:den2', 'x:den3') },
  { id: 'five', grade: 'bronze', title: 'نیمهٔ شب', text: 'فصل پنجم را پشت سر بگذار', badge: 'book', so: (_, s) => (s.best ?? 0) >= 5 },
  { id: 'ten', grade: 'silver', title: 'نزدیک سحر', text: 'فصل دهم را پشت سر بگذار', badge: 'book', so: (_, s) => (s.best ?? 0) >= 10 },
  { id: 'end', grade: 'silver', title: 'بالاخره صبح', text: 'یک پایان ببین', badge: 'cup', so: (_, s) => (s.endings?.length ?? 0) > 0 },
  { id: 'ends', grade: 'gold', title: 'اگر آن‌طور می‌شد…', text: 'چهار پایان مختلف ببین', badge: 'cup', of: 4, so: (_, s) => s.endings?.length ?? 0 },
  { id: 'lab', grade: 'silver', title: 'درِ بی‌نام', text: 'اتاقی را پیدا کن که روی نقشه نیست', badge: 'lock', secret: true, so: (_, s) => flags(s, 'x:lab') > 0 },
  { id: 'kitchen', grade: 'gold', title: 'به شیمی احترام بذار', text: 'تا آخر به حرف‌هایشان گوش بده', badge: 'lock', secret: true, so: (_, s) => flags(s, 'x:kitchen') > 0 },
  { id: 'pizza', grade: 'bronze', title: 'پیتزای پرنده', text: 'یک نفر پیتزایش را روی پشت‌بام جا گذاشته', badge: 'snow', secret: true, so: (l) => l.sums.pizza > 0 },
  // Last in the list, so that it comes in the same moment as the one before it.
  { id: 'all', grade: 'platinum', title: 'گرم‌ترین آدم محله', text: 'همهٔ تروفی‌های دیگر را بگیر', badge: 'cup', so: (l) => feats.every((f) => f.id === 'all' || l.earned[f.id]) },
]
/** Marks whatever has just been reached and returns it. */
export function reached(l: Ledger, s: Partial<Save>) {
  return feats.filter((f) => {
    if (l.earned[f.id]) return false
    const n = f.so(l, s)
    if (typeof n === 'number' ? n < (f.of ?? 1) : !n) return false
    l.earned[f.id] = Date.now()
    return true
  })
}
export const shelfOf = (l: Ledger) => (Object.keys(grades) as Grade[]).map((g) => [g, feats.filter((f) => f.grade === g && l.earned[f.id]).length, feats.filter((f) => f.grade === g).length] as const)
export const tally = (l: Ledger) => feats.filter((f) => l.earned[f.id]).length
