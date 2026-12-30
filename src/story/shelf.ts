import '../shelf.css'
import { button, fa, icon } from '../ui'
import { feats, grades, shelfOf, tally } from './feats'
import { player, readLedger, readSave, readSlots, roster, underway, type Slot } from './save'

// Panels about the people who play here and what they have done so far.
export const chip = () => icon('hand') + `<span>${player().name}</span><b dir="ltr">${fa(tally(readLedger()))}/${fa(feats.length)}</b>`
export function playersPanel(note = '') {
  const r = roster()
  return `<h2 id="panel-title">${icon('hand')}چه کسی بازی می‌کند؟</h2><div class="detail"><p>هر نفر داستان، ذخیره‌ها و تروفی‌های خودش را دارد. همه روی همین دستگاه می‌مانند.</p>
  <div class="players">${r.list
    .map((p, i) => {
      const s = readSave(p.id)
      return `<button data-do="player-${i}"${p.id === r.now ? ' class="now" aria-current="true"' : ''}>${icon(p.id === r.now ? 'play' : 'hand')}<span>${p.name}<small>${s?.done ? 'داستان تمام شده' : underway(s) ? 'فصل ' + fa(s!.chapter! + 1) : 'هنوز شروع نکرده'}، ${fa(tally(readLedger(p.id)))} تروفی</small></span></button>`
    })
    .join('')}</div>
  <div class="naming"><input id="player-name" maxlength="18" placeholder="اسم" aria-label="اسم بازیکن" autocomplete="off" enterkeyhint="done">${button('player-add', 'بازیکن جدید', 'play')}${button('player-rename', 'تغییر اسم «' + player().name + '»', 'retry')}</div>
  <small role="status">${note}</small></div><nav>${button('back', 'بازگشت', 'arrow', 'secondary')}</nav>`
}
export function featsPanel(best: string[]) {
  const l = readLedger(),
    s = readSave() ?? {}
  return `<h2 id="panel-title">${icon('cup')}تروفی‌های ${player().name}</h2><div class="detail"><p class="cups">${shelfOf(l).map(([g, n, of]) => `<span><b class="trophy ${g}">${icon('cup')}</b>${grades[g]} <bdi dir="ltr">${fa(n)}/${fa(of)}</bdi></span>`).join('')}</p>
  <div class="feats">${feats
    .map((f) => {
      const got = l.earned[f.id],
        n = f.of ? Math.min(f.of, Math.floor(Number(f.so(l, s)))) : 0
      return `<div class="${got ? 'got' : ''}"><b class="trophy ${got ? f.grade : 'none'}">${icon(got ? 'cup' : 'lock')}</b><span>${f.secret && !got ? '؟؟؟' : f.title}<small>${f.secret && !got ? 'یک راز' : f.text}</small>${f.of && !got ? `<i><em style="width:${(100 * n) / f.of}%"></em></i>` : ''}</span></div>`
    })
    .join('')}</div>
  <h3>سریع‌ترین فرارها از خانه</h3>${best.length ? best.map((t, i) => `<div class="record">${fa(i + 1)}<b dir="ltr">${t}</b></div>`).join('') : '<p>هنوز از خانه فرار نکردی!</p>'}</div>
  <nav>${button('players', 'عوض کردن بازیکن', 'hand')}${button('back', 'بازگشت', 'arrow', 'secondary')}</nav>`
}
const span = (t: number) => fa(Math.floor(t / 3600)) + ':' + fa(String(Math.floor(t / 60) % 60).padStart(2, '0'))
const day = (t: number) => {
  try {
    return new Intl.DateTimeFormat('fa-IR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(t)
  } catch {
    return ''
  }
}
export function denPanel(room: string, titles: string[], note = '', sure = -1) {
  const row = (s: Slot | null, i: number) => `<div class="disc${s ? ' full' : ''}"><i class="vinyl"></i><span>${s ? `فصل ${fa(s.save.chapter + 1)}: ${titles[s.save.chapter]}` : 'صفحهٔ خالی'}<small>${s ? `${day(s.when)}، ${span(s.save.seconds)} بازی` : 'هنوز چیزی رویش ضبط نشده'}</small></span>
    <div>${button('slot-save-' + i, s ? 'ضبط روی این' : 'ضبط', 'note')}${s ? button('slot-load-' + i, sure === i ? 'مطمئنی؟ برگرد' : 'برگشت به این', 'retry', sure === i ? 'choice sure' : 'choice') : ''}</div></div>`
  return `<h2 id="panel-title">${icon('note')}${room}</h2><div class="detail"><p>داستانت را روی یکی از صفحه‌ها ضبط کن تا هر وقت خواستی به همین‌جا برگردی. ذخیرهٔ خودکار هم مثل همیشه کار می‌کند.</p>
  <div class="discs">${readSlots().map(row).join('')}</div><small role="status">${note}</small></div><nav>${button('den-leave', 'برگشت به اتاق', 'arrow', 'primary')}</nav>`
}
