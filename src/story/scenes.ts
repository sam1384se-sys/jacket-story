import type { Env, Who } from './chapters.ts'
type V = [number, number, number]
type P = [number, number]
// Gestures that a figure adds to standing or walking.
export type Act = 'haul' | 'point' | 'raise' | 'cheer' | 'warm' | 'shiver' | 'wave' | 'bow' | 'hips'
export type Shot = {
  cam: V
  look: V
  to?: V
  lookTo?: V
  // The camera flies through these points, and its eye wanders over those.
  via?: V[]
  lookVia?: V[]
  follow?: Who | 'truck'
  ease?: 'linear' | 'in' | 'out'
  // Degrees of tilt, metres of hand shake, and the lens at the end of the shot.
  roll?: [number, number]
  shake?: number
  zoom?: number
  fade?: 'in' | 'out' | 'both'
  // The narrator reads this aloud, without a subtitle.
  read?: string
  // Large words on the picture itself.
  plate?: [title: string, small?: string, below?: string]
  act?: Partial<Record<Who, Act>>
  squadAct?: Act
  truck?: { from: P; to: P; yaw?: number; empty?: boolean; ease?: 'stop' | 'go' }
  // The mains fail, or come back, in a growing circle.
  wave?: { at: P; from: number; to: number; on?: boolean }
  pace?: number
  // Everybody holds still this long. The gate of your house swings open, then shut.
  wait?: number
  gate?: [open: number, shut: number]
  snowman?: P
  secs: number
  fov?: number
  by?: Who
  text?: string
  // The closing credits put a name and a part on the frame.
  bill?: [name: string, part: string]
  // Marks and moves for the people in the frame, in metres on the map.
  cast?: Partial<Record<Who, P>>
  walk?: Partial<Record<Who, P[]>>
  squad?: P[][]
  env?: Env
  lit?: number[]
  // Snow shovels, on the shoulder or at work.
  tools?: Partial<Record<Who, 'dig' | 'carry'>>
  // A camera flash near the end leaves this caption on a printed photo.
  photo?: string
  sound?: 'spot' | 'chapter' | 'fire' | 'cold' | 'done' | 'boom' | 'power'
}
const all = Array.from({ length: 12 }, (_, i) => i)
const party: Partial<Record<Who, P>> = { golly: [-2, -1], rahmat: [-0.8, -1.8], taghi: [0.6, -1.4], shirin: [1.8, -1.9], kami: [3, -0.8], javad: [-3.2, -2], negar: [-1.2, 0.2], ali: [0.2, 0.3], sara: [1.3, 0], hamami: [-4, -0.6] }
const korsi: Partial<Record<Who, P>> = { boss: [-31.4, 11.9], golly: [-32.9, 11.2], taghi: [-29.7, 11.3], negar: [-33.4, 10.1] }
// One bar of the closing song. Every cut in the credits lands on a downbeat.
export const bar = 0.338 * 6
export const crawlFrom = bar * 36
const crowd: Partial<Record<Who, P>> = { ...party, mina: [4.1, -1.4], farrokh: [-5, -1.7], hassan: [1.4, -3.1], mahmoud: [-4.1, -3], zarif: [4.9, -2.7], boss: [-2.8, -3.3] }
const crew = (kind: 'dig' | 'carry') => ({ hassan: kind, mahmoud: kind, zarif: kind, farrokh: kind, rahmat: kind, javad: kind })
const row: Partial<Record<Who, P>> = { hassan: [13, -0.7], zarif: [13, 0.7], mahmoud: [13.6, -2], farrokh: [13.8, 2], rahmat: [14.6, 3.1], javad: [14.6, -3.1] }
const digging: Partial<Record<Who, P>> = { mahmoud: [-0.6, -1.6], hassan: [1.2, -2.2], farrokh: [3, -1.6], rahmat: [4.8, -2.3], zarif: [6.6, -1.7], javad: [8.4, -2.3] }
export const scenes: Record<string, Shot[]> = {
  credits: [
    { cam: [-30, 21, 44], to: [-8, 12, 34], look: [-6, 4, 0], lookTo: [4, 3, 0], secs: bar * 4, fov: 50, env: { dark: false, storm: false, cold: false, dawn: false, party: true }, lit: all },
    { cam: [-29.2, 1.5, 10.6], to: [-29.9, 1.48, 10.5], look: [-31.2, 1.25, 13], secs: bar * 2, fov: 42, cast: { golly: [-31.2, 13] }, bill: ['ننه‌گلی', 'صاحب کرسی و همهٔ نصیحت‌ها'] },
    { cam: [-28.4, 1.5, -10], to: [-29.2, 1.55, -10.2], look: [-30.4, 1.35, -12.8], secs: bar * 2, fov: 42, cast: { rahmat: [-30.4, -12.8] }, bill: ['آقا رحمت', 'نانوا؛ با یک راز زیر آرد'] },
    { cam: [-11.6, 1.5, -11.4], to: [-10.8, 1.5, -11.6], look: [-9, 1.3, -14.3], secs: bar * 2, fov: 42, cast: { shirin: [-9, -14.3] }, bill: ['دکتر شیرین', 'داروی سرما: پتو و رفیق'] },
    { cam: [-6.6, 1.5, 7.6], to: [-7.2, 1.5, 8], look: [-9.4, 1.35, 10.7], secs: bar * 2, fov: 42, cast: { kami: [-9.4, 10.7] }, bill: ['کامی', 'صدای محله، رمز وای‌فای'] },
    { cam: [32.6, 1.5, -9.8], to: [31.8, 1.5, -10.2], look: [30, 1.35, -12.6], secs: bar * 2, fov: 42, cast: { javad: [30, -12.6] }, bill: ['اوس‌جواد', 'تعمیرکار، در جست‌وجوی آچار ده'] },
    { cam: [6.6, 1.5, -10.6], to: [7.3, 1.5, -10.9], look: [9, 1.4, -13.6], secs: bar * 2, fov: 42, cast: { taghi: [9, -13.6] }, bill: ['آقا تقی', 'چای، دیزی و خبرهای تازه'] },
    { cam: [13.4, 1.45, 27.8], to: [12.7, 1.45, 27.2], look: [10.8, 1.25, 25], secs: bar * 2, fov: 42, cast: { hamami: [10.8, 25] }, bill: ['اوستا یدالله', 'نگهبان خواب «خانم‌بزرگ»'] },
    { cam: [-8.4, 1.5, 25.8], to: [-9, 1.5, 25.2], look: [-11, 1.35, 22.4], secs: bar * 2, fov: 42, cast: { baghban: [-11, 22.4] }, bill: ['مش‌قربون', 'هم‌صحبت گوجه‌ها'] },
    { cam: [-25.8, 1.45, -25.6], to: [-26.2, 1.45, -25.4], look: [-28.3, 1.35, -22.2], secs: bar * 2, fov: 40, cast: { mina: [-28.3, -22.2] }, bill: ['خانم مینا', 'کلاس «چگونه یخ نزنیم»'] },
    { cam: [-24.6, 1.25, -26.6], to: [-25.2, 1.25, -26.2], look: [-27.2, 1.05, -22.6], secs: bar * 2, fov: 46, cast: { sara: [-27.4, -22.9], ali: [-26.6, -22.5], negar: [-25.8, -22.9] }, bill: ['سارا، علی و نگار', 'سه امضا پای یک آدم‌برفی'] },
    { cam: [-6.6, 1.5, -26], to: [-7.2, 1.5, -25.6], look: [-9.4, 1.35, -23], secs: bar * 2, fov: 42, cast: { doc: [-9.4, -23] }, bill: ['پرستار سمیعی', 'تنها تب‌سنجی که یخ نزد'] },
    { cam: [13.4, 1.45, 27.8], to: [12.7, 1.45, 27.2], look: [10.8, 1.35, 25], secs: bar * 2, fov: 42, cast: { farrokh: [10.8, 25] }, bill: ['مأمور فرخ', 'اولین کسی که چشم‌پوشی کرد'] },
    { cam: [56.6, 1.5, -1.2], to: [57, 1.52, -1.7], look: [57.8, 1.36, -4.6], secs: bar * 2, fov: 42, cast: { boss: [57.8, -4.6] }, bill: ['مسعود پزشکیان', 'فقط دو درجه کمتر!'] },
    { cam: [26.4, 1.45, -29.9], to: [26.2, 1.45, -29.6], look: [25.4, 1.25, -27.6], secs: bar * 2, fov: 46, cast: { mahmoud: [25.3, -27.9] }, bill: ['محمود احمدی‌نژاد', 'مخترع آستین'] },
    { cam: [54.4, 1.5, -0.3], to: [54, 1.52, 0], look: [51.2, 1.45, 1.2], secs: bar * 2, fov: 42, cast: { zarif: [51.2, 1.1] }, bill: ['محمدجواد ظریف', 'یک لبخند یخ‌زده'] },
    { cam: [54.4, 1.5, 0.3], to: [54, 1.52, 0], look: [51.2, 1.45, -1.2], secs: bar * 2, fov: 42, cast: { hassan: [51.2, -1.1] }, bill: ['حسن روحانی', 'یک کلید گم‌شده'] },
    { cam: [2, 1.6, 3.8], to: [-2.4, 2.6, 6.8], look: [-0.2, 1.7, -1.4], secs: bar * 6, fov: 50, env: { dawn: true, party: false }, lit: all, cast: crowd },
    { cam: [-34, 3, 1.6], to: [-14, 5.5, 2.4], look: [-6, 3.4, -1], lookTo: [14, 3, -1], secs: bar * 5, fov: 50, env: { dawn: true }, lit: all, cast: party },
    { cam: [-12, 13, 47], to: [-2, 31, 60], look: [-14, 4, 20], lookTo: [0, 4, 0], secs: bar * 5 + 5, fov: 48, env: { dawn: true }, lit: all, cast: party },
  ],
  open: [
    { cam: [34, 34, 66], via: [[14, 24, 56], [-4, 13, 44]], to: [-15, 7.5, 40.4], look: [6, 0, -6], lookVia: [[-8, 1, 10]], lookTo: [-26, 1, 29], secs: 11, fov: 52, zoom: 40, fade: 'in', plate: ['فرار از پزشکیان', 'ساختهٔ امیرحسین آویژه', 'با همکاری <bdi>Saman Asekhi</bdi> · <bdi>Saman Designer</bdi>'], read: 'فرار از پزشکیان. ساختهٔ امیرحسین آویژه، با همکاری سامان آسخی.', sound: 'chapter' },
    { cam: [-15, 7.5, 40.4], via: [[-20, 3.4, 39]], to: [-24.4, 1.2, 36.8], look: [-26, 1, 29], lookTo: [-28, 1.3, 32], secs: 5.5, fov: 40, ease: 'out', text: 'یک محله. یک زمستان. و صد و چهارده بخاریِ گم‌شده.' },
    { cam: [-24.6, 1.1, 36.6], to: [-25.4, 1.35, 35.4], look: [-28, 1.25, 31.8], follow: 'me', shake: 0.03, secs: 6.4, gate: [0.5, 4.3], wait: 1.5, cast: { me: [-28, 30.2] }, walk: { me: [[-28, 32], [-27.4, 33.9]] }, pace: 1.7, by: 'me', text: 'در رفتم… واقعاً در رفتم!' },
    { cam: [-30.8, 2.1, 36.8], via: [[-29.6, 1.7, 37.4]], to: [-26.4, 2.4, 36.8], look: [-20, 1.2, 34], follow: 'me', secs: 6, cast: { me: [-27.4, 33.9] }, act: { me: 'shiver' }, walk: { me: [[-21, 34.6]] }, text: 'ولی آن‌طرف در، هیچ پنجره‌ای بوی گرما نمی‌داد.' },
  ],
  raid: [
    { cam: [-20.4, 0.42, 3.3], to: [-22, 0.7, 3.5], look: [4, 0.9, 0.5], follow: 'truck', secs: 4.6, fov: 44, shake: 0.03, truck: { from: [16, 0.4], to: [-24.6, 0.4], ease: 'stop' }, sound: 'spot' },
    { cam: [-34.6, 1.2, 2.6], via: [[-33, 1.5, 0.6]], to: [-30.4, 1.7, -1.4], look: [-31, 1.2, 4.4], lookTo: [-27, 1, 0.8], secs: 6, shake: 0.03, truck: { from: [-24.6, 0.4], to: [-24.6, 0.4], yaw: 3.1416 }, squad: [[[-29.6, -0.8], [-29.2, -0.5]], [[-31, 4.4], [-31, 1.4], [-27.6, 0.6]], [[-32, 4.6], [-32, 2], [-28.4, 0.2]]], squadAct: 'haul', act: { boss: 'point' }, text: 'همان شب، در به در، بخاری‌ها را بردند.' },
    { cam: [-28.6, 1.5, 1.2], to: [-28.9, 1.5, 1.5], look: [-31.3, 1.35, 4.2], secs: 4.4, fov: 38, zoom: 32, cast: { golly: [-31.2, 4.4] }, act: { golly: 'shiver' }, by: 'golly', text: 'اون مال جهیزیه‌مه! …آستینش کو؟!' },
    { cam: [-30, 2.4, 3.4], via: [[-31, 4.4, 2.6]], to: [-31.4, 7.6, 1.6], look: [-36, 0.9, 0.4], follow: 'truck', secs: 5.6, truck: { from: [-26, 0.4], to: [4, 0.4], ease: 'go' }, fade: 'out', text: 'و به هر خانه، یک کاپشن بی‌آستین دادند.' },
  ],
  bread: [
    { cam: [-26, 5.6, 3], to: [-28, 2.2, 0.4], look: [-31, 3, -5], lookTo: [-31, 1.7, -5], secs: 5.5, text: 'نانوایی رحمت، چهل سال یک شب هم خاموش نبود.', sound: 'chapter' },
    { cam: [-28.2, 1.7, -7.4], to: [-29.2, 1.6, -9.6], look: [-31, 1.2, -13.6], secs: 5, cast: { rahmat: [-31.9, -12.2] }, by: 'rahmat', text: 'روشن شو دیگه عزیزم… به خاطر من. به خاطر بربری.' },
  ],
  blackout: [
    { cam: [-14, 3.2, 3.4], to: [-8, 3.8, 2.6], look: [16, 3, -2], secs: 3.4, text: 'ساعت یازده و چهل دقیقه.' },
    { cam: [8.6, 1.5, -25.6], to: [9, 1.5, -26.2], look: [11.4, 1.35, -28.4], secs: 3, fov: 36, zoom: 28, squad: [[[11.2, -28.2]]], act: { boss: 'point' }, text: 'یک دست. یک دسته.', sound: 'spot' },
    { cam: [-20, 17, 34], via: [[-10, 20, 38]], to: [2, 23, 42], look: [8, 0, -8], lookTo: [2, 0, 0], secs: 6.4, fov: 50, ease: 'linear', roll: [0, -3], wave: { at: [11, -29], from: 0, to: 66 }, sound: 'power', text: 'محله نفسش را نگه داشت.' },
    { cam: [16, 16, 30], to: [8, 20, 34], look: [6, 0, -4], secs: 5, wave: { at: [11, -29], from: 99, to: 99 }, env: { dark: true }, fade: 'out', text: 'فقط یک ساختمان روشن ماند. آن‌طرف خیابان شرقی.' },
  ],
  dark: [
    { cam: [18.6, 1.4, -36.8], to: [16.8, 1.6, -36], look: [11, 1.6, -31], secs: 5, env: { dark: true }, squad: [[[11, -30], [11, -33.6]], [[11.7, -28.2], [11.9, -32], [13.4, -34]]], text: 'یکی از داخل، دستهٔ برق را پایین کشیده بود.', sound: 'chapter' },
    { cam: [6, 7, -38], to: [0, 5, -37.4], look: [-10, 0, -34], secs: 4.5, env: { dark: true }, text: 'و فیوزها را در برف پاشیده بود.' },
  ],
  storm: [
    { cam: [37, 9, 26], via: [[39, 5, 18]], to: [39.6, 1.6, 9], look: [41, 1, 0], lookTo: [41, 1.4, -10], secs: 6.4, env: { storm: true }, shake: 0.06, roll: [-3, 3], ease: 'linear', fade: 'in', text: 'هواشناسی گفته بود: «کمی برف».', sound: 'cold' },
    { cam: [-5.4, 1.7, -2.6], to: [-6.6, 1.6, -3.4], look: [-9, 1.5, -6], follow: 'shirin', secs: 5, zoom: 38, env: { storm: true }, cast: { shirin: [-9, -4.2] }, act: { shirin: 'shiver' }, by: 'shirin', text: 'ماشین دارو نرسید. یکی باید بره!' },
  ],
  fallen: [
    { cam: [17.2, 0.8, -19.5], to: [17.7, 1, -19.2], look: [20.4, 1.2, -17.6], secs: 5, env: { storm: true }, cast: { farrokh: [20.4, -17.6] }, by: 'farrokh', text: 'کسی… اون‌جاست؟ پام… نمی‌تونم…', sound: 'cold' },
  ],
  school: [
    { cam: [-20, 6, -38], to: [-23, 2.6, -37], look: [-27, 3, -31], lookTo: [-27, 1.6, -31], secs: 5, text: 'آخرین جای گرم محله، یک کلاس درس بود.', sound: 'chapter' },
    { cam: [-21.6, 1.35, -28.2], to: [-22.4, 1.3, -26.8], look: [-27, 0.95, -23.4], secs: 5.5, cast: { sara: [-27.7, -23.4], ali: [-26.8, -23], negar: [-26.1, -23.7], mina: [-28.6, -22.6] }, by: 'negar', text: 'خانم اجازه؟ اگه پزشکیان بیاد، خپل رو هم می‌بره؟' },
    { cam: [-28.4, 1.5, -33.6], to: [-28, 1.6, -33.4], look: [-40, 1.2, -36], lookTo: [-35, 1.25, -35.2], secs: 5, squad: [[[-41, -37], [-33, -35]], [[-43, -35], [-36, -35.4], [-34.4, -34.8]], [[-43.5, -37], [-35, -36.6]]], text: 'پزشکیان، همان لحظه، در راه بود.', sound: 'spot' },
  ],
  radio: [
    { cam: [-3, 6.5, -1.6], to: [-5.6, 3, 0.8], look: [-9, 4.4, 5], lookTo: [-9, 2.6, 5], secs: 5, text: 'سرما آدم‌ها را ساکت می‌کند. کامی از سکوت بدش می‌آمد.', sound: 'chapter' },
    { cam: [-6.4, 1.55, 8.4], to: [-7, 1.5, 9.2], look: [-9, 1.4, 11], secs: 4.6, cast: { kami: [-9.5, 10.5] }, by: 'kami', text: 'یک، دو… یک، دو… کسی صدام رو داره؟' },
  ],
  boss: [
    { cam: [-24, 2.3, 1.2], to: [-22.6, 2.1, 0.9], look: [30, 2, 0], secs: 5.6, fov: 34, zoom: 30, ease: 'linear', wave: { at: [44, 0], from: 2, to: 62 }, sound: 'power', text: 'چراغ‌های خیابان، یکی‌یکی، از او اطاعت کردند.' },
    { cam: [38.4, 0.24, 1.3], to: [38.2, 0.3, 1.1], look: [43.4, 0.4, 0], secs: 3.6, fov: 38, roll: [-5, -2], shake: 0.02, wave: { at: [44, 0], from: 99, to: 99 }, cast: { boss: [44, 0] }, walk: { boss: [[40.4, 0.3]] }, pace: 1.05, sound: 'boom' },
    { cam: [38, 0.5, 1.6], via: [[37.6, 1.1, 0.4]], to: [38.4, 1.5, -1.4], look: [43.4, 1, 0], follow: 'boss', secs: 5, wave: { at: [44, 0], from: 99, to: 99 }, cast: { boss: [42.6, 0] }, walk: { boss: [[41, 0.3]] }, text: 'و بعد، خودش آمد.' },
    { cam: [38.7, 1.62, 0.7], to: [39.4, 1.62, 0.6], look: [41, 1.6, 0.3], secs: 4.6, fov: 34, zoom: 25, wave: { at: [44, 0], from: 99, to: 40 }, cast: { boss: [41, 0.3] }, act: { boss: 'hips' }, by: 'boss', text: 'کی به اینا اجازه داد گرم حرف بزنن؟' },
  ],
  heist: [
    { cam: [38, 8, -38], via: [[34, 3, -39]], to: [31, 1.5, -37.8], look: [28, 2, -31], secs: 5.6, truck: { from: [36, -34.8], to: [27, -34.8], ease: 'stop' }, squad: [[[24, -33.6], [25, -33.6]]], act: { boss: 'point' }, text: 'انبار توقیفی‌ها. جایی که گرما را زندانی می‌کنند.', sound: 'chapter' },
    { cam: [28.6, 1.8, -22.8], via: [[27, 0.7, -22.4]], to: [24.8, 1.2, -22.9], look: [21.6, 0.6, -21.7], secs: 6.4, roll: [3, 0], text: 'روی هر بخاری یک برچسب. روی هر برچسب، اسم یک خانه.' },
  ],
  traitor: [
    { cam: [5.6, 2.5, -7], to: [6.2, 1.7, -8.2], look: [9, 1.1, -13.4], secs: 5.5, cast: { rahmat: [7.2, -12.6], baghban: [9, -13], hamami: [10.8, -12.6], taghi: [9, -14.15] }, text: 'همه دور یک میز. یکی‌شان نگاهش را می‌دزدید.', sound: 'chapter' },
    { cam: [5.2, 1.2, 2.6], to: [4.8, 1.3, 1.9], look: [2, 1.2, 1.6], secs: 4.4, text: 'و صندوق پست، هر شب یک پاکت بیشتر داشت.' },
  ],
  confess: [
    { cam: [35.6, 1.5, -36.6], to: [36.4, 1.55, -36], look: [39, 1.45, -34.6], secs: 5, cast: { rahmat: [39, -34.6] }, by: 'rahmat', text: 'می‌دونستم آخرش تو می‌فهمی.' },
  ],
  boiler: [
    { cam: [16.4, 0.9, 30], to: [14.6, 1.2, 28.8], look: [11, 1.9, 23.6], secs: 6, cast: { hamami: [9.4, 25.6] }, text: 'زیر دود و کاشی، «خانم‌بزرگ» سی سال خواب بود.', sound: 'chapter' },
    { cam: [8.6, 1.55, 27.4], to: [8.8, 1.55, 27], look: [9.6, 1.5, 25.4], secs: 4.6, fov: 38, cast: { hamami: [9.6, 25.4] }, by: 'hamami', text: 'بیدار شو خانم. مهمون داریم.' },
  ],
  ignite: [
    { cam: [11, 1.2, 28.6], to: [11, 1.5, 26.2], look: [11, 1.4, 23.5], secs: 4.5, shake: 0.03, zoom: 38, cast: { hamami: [9.4, 24.6] }, act: { hamami: 'warm' }, text: 'اول یک صدا آمد. مثل خنده، ته یک چاه.', sound: 'boom' },
    { cam: [26, 6, 41], via: [[16, 11, 43], [2, 17, 42]], to: [-14, 24, 40], look: [11, 1, 22], lookTo: [0, 0, 2], secs: 8, ease: 'linear', wave: { at: [11, 23], from: 0, to: 72, on: true }, lit: all, text: 'بعد، لوله‌ها یکی‌یکی یادشان آمد که گرما چه شکلی است.', sound: 'fire' },
    { cam: [-5.4, 1.4, 1.4], to: [-4.6, 1.5, 0.6], look: [-1.8, 1.2, -4.2], secs: 5, fov: 44, lit: all, cast: { golly: [-3, -4.4], rahmat: [-1.8, -5.6], negar: [-0.6, -4.6] }, act: { golly: 'warm', rahmat: 'warm', negar: 'cheer' }, by: 'golly', text: 'ننه… پاهام یادشون اومد مال منن!' },
  ],
  blizzard: [
    { cam: [-16, 9, 2.6], via: [[-2, 5, 2]], to: [10, 1.8, 1.6], look: [30, 0, 1], secs: 6.4, ease: 'linear', shake: 0.07, roll: [4, -4], env: { storm: true, cold: true }, text: 'توفانی که پدربزرگ‌ها از آن قصه می‌گفتند.', sound: 'cold' },
    { cam: [30.8, 0.9, 14.6], to: [32, 0.9, 13.8], look: [34, 0.85, 12.6], secs: 5, env: { storm: true, cold: true }, shake: 0.03, cast: { sara: [34, 12.6] }, act: { sara: 'shiver' }, by: 'sara', text: 'آدم‌برفی جون… تو راه خونه رو بلدی؟' },
  ],
  office: [
    { cam: [34, 1, 5], to: [36, 2.2, 3.6], look: [45, 4, 0], secs: 5.4, text: 'ادارهٔ گرمایش. تنها دری که برف جلویش آب می‌شود.', sound: 'chapter' },
    { cam: [56.4, 2.6, 5.6], to: [57, 2.1, 3], look: [57.6, 1, -7], secs: 5.6, text: 'شش بخاری. یک اتاق. یک نفر.' },
  ],
  curtain: [
    { cam: [55.6, 1.5, -6.4], to: [55.9, 1.55, -4.6], look: [58.6, 1.5, -1], lookTo: [58.4, 1.5, 2.4], secs: 5.2, cast: { boss: [57.2, 2.9] }, text: 'پشت پردهٔ سرخ، بخاری هفتم. و صاحبِ همهٔ آن امضاها.', sound: 'chapter' },
    { cam: [55.6, 1.6, 1.2], to: [55.9, 1.62, 1.5], look: [57.2, 1.56, 2.9], secs: 4.8, fov: 38, cast: { boss: [57.2, 2.9] }, by: 'boss', text: 'در رو ببند، کوران میاد… نه، باز بذار. پختیم.' },
  ],
  frames: [
    { cam: [54.2, 1.1, 2.4], to: [53.8, 1.3, 1.4], look: [50.1, 1.8, 0], secs: 5.4, text: 'ساعت سه صبح. راهروی اداره. دو قاب، بدون عکس.', sound: 'chapter' },
    { cam: [53.9, 1.5, -0.2], to: [53.5, 1.52, 0.1], look: [51.2, 1.45, -0.2], secs: 5.6, fov: 54, cast: { hassan: [51.2, -1.2], zarif: [51.2, 1.2] }, text: 'سرما میخ‌ها را شل کرده بود. دو قاب، پایین آمده بودند قدم بزنند.' },
    { cam: [53.1, 1.52, -0.7], to: [52.9, 1.52, -0.8], look: [51.2, 1.5, -1.2], secs: 4.4, fov: 38, cast: { hassan: [51.2, -1.2], zarif: [51.2, 1.2] }, by: 'hassan', text: 'این لوستر را من نخریدم. گفته باشم.' },
  ],
  council: [
    { cam: [6.4, 2.5, -6.6], to: [7, 1.8, -7.6], look: [9.4, 1.2, -12.2], secs: 5.6, cast: { hassan: [7.4, -12.4], zarif: [8.8, -12.8], mahmoud: [10.6, -10.8], golly: [7.3, -11] }, text: 'آن شب، گرم‌ترین جلسهٔ تاریخ در یک قهوه‌خانه برگزار شد.', sound: 'chapter' },
    { cam: [9.6, 1.5, -8.6], to: [9.8, 1.5, -8.9], look: [11.3, 1.4, -11.4], secs: 4.6, fov: 42, cast: { zarif: [10.6, -12.4], mahmoud: [10.7, -11.2] }, by: 'mahmoud', text: 'اول مشخص کنیم کی کنار بخاری می‌شینه!' },
  ],
  alarm: [
    { cam: [57.6, 1.55, 2.6], to: [57.5, 1.55, 2.5], look: [58.6, 1.2, 6], lookTo: [55.7, 1.5, -1.6], secs: 1.7, ease: 'in', shake: 0.03, cast: { boss: [55.7, -1.6] }, sound: 'spot' },
    { cam: [57.4, 1.55, 2.4], to: [56.6, 1.56, 1], look: [55.7, 1.5, -1.6], secs: 4.4, fov: 40, zoom: 30, roll: [0, 4], cast: { boss: [55.7, -1.6] }, act: { boss: 'hips' }, by: 'boss', text: 'وایسا… اون سند توی دستت چیه؟ نگهبان!' },
  ],
  uprising: [
    { cam: [-46, 5, 0.4], via: [[-30, 3, 0.6]], to: [-13, 2, 0.6], look: [0, 1.4, -1], secs: 6.6, fov: 42, ease: 'out', fade: 'in', cast: party, act: { golly: 'raise', rahmat: 'hips', javad: 'point' }, sound: 'chapter', text: 'آن شب، هیچ‌کس نخوابید.' },
    { cam: [2.6, 1.5, 1.6], to: [1.4, 1.55, 0.9], look: [-1, 1.4, -1.6], secs: 5, fov: 42, zoom: 36, cast: party, by: 'golly', text: 'یا همه‌مون گرم می‌شیم، یا هیچ‌کدوم.' },
    { cam: [0, 1.1, 5.4], via: [[0, 4, 9]], to: [0, 15, 17], look: [0, 1.4, -1], secs: 6.4, fov: 46, lit: all, cast: party, act: { golly: 'cheer', rahmat: 'cheer', taghi: 'cheer', shirin: 'cheer', kami: 'cheer', javad: 'cheer', negar: 'cheer', ali: 'cheer', sara: 'cheer', hamami: 'cheer' }, plate: ['یا همه گرم، یا هیچ‌کس'], sound: 'boom' },
  ],
  sunrise: [
    { cam: [30, 1.5, 4], via: [[29, 2.6, 5]], to: [28, 5.5, 5], look: [44, 3, 0], secs: 6.5, fade: 'in', env: { dawn: true }, cast: { golly: [35, 1], rahmat: [34, -0.4], kami: [35.6, -1.6], taghi: [33.4, 1.9], negar: [36, 0.4], boss: [40.4, 1.2], farrokh: [36.8, -1.8] }, act: { negar: 'wave', boss: 'bow' }, text: 'و بعد از آن همه شب، خورشید یادش آمد که این محله هم هست.', sound: 'done' },
    { cam: [-32, 14, 1], via: [[-10, 8, 1]], to: [14, 5, 1], look: [10, 4, 0], lookTo: [44, 6, 0], secs: 7, ease: 'linear', env: { dawn: true }, lit: all },
  ],
  home: [
    { cam: [-27, 1.3, 36.6], to: [-26.4, 1.5, 36], look: [-28, 1.4, 31.6], secs: 7, env: { dawn: true }, gate: [0.6, 5], wait: 1.6, pace: 1.5, cast: { me: [-28, 33.5] }, walk: { me: [[-28, 29.8]] }, text: 'همان در. این‌بار از بیرون، و با کلید.' },
    { cam: [-20, 9, 42], to: [0, 30, 58], look: [-24, 2, 26], lookTo: [0, 0, 0], secs: 8, env: { dawn: true }, text: 'بعضی زمستان‌ها با بهار تمام نمی‌شوند. با آدم‌ها تمام می‌شوند.', sound: 'done' },
  ],
  'end-warm': [
    { cam: [3.4, 1.5, 3.4], to: [2.4, 1.9, 4.4], look: [-1, 1.3, -1.4], secs: 6, env: { dawn: true }, lit: all, cast: party, text: 'آن زمستان، بخاری‌ها برگشتند. این یکی را همه یادشان ماند.' },
    { cam: [14, 1.4, 3.2], to: [9, 1.5, 3], look: [22, 1.2, 0.4], lookTo: [6, 1.2, -0.6], secs: 6, env: { dawn: true }, lit: all, cast: { boss: [22, 0.4], farrokh: [20.6, -0.8] }, walk: { boss: [[13, 0.2]], farrokh: [[12, -1]] }, by: 'boss', text: 'صد و دوازده… صد و سیزده… این زنگ مال کیه؟' },
  ],
  'end-cloudy': [
    { cam: [-5, 7, 5], to: [-2, 10, 9], look: [0, 1, -3], secs: 6, env: { dawn: true }, lit: [0, 2, 4, 6], cast: { golly: [-2, -1], rahmat: [-0.8, -1.8], kami: [2.6, -0.8] }, text: 'بعضی‌ها ماندند و چای خوردند. بعضی‌ها از پشت پنجره دست تکان دادند.' },
  ],
  'end-cold': [
    { cam: [0, 1.6, 9], to: [0, 5, 15], look: [0, 1.3, 0], secs: 6.5, env: { dawn: true }, lit: [], cast: { me: [0, 0] }, text: 'خیابان گرم بود. فقط کسی توی آن نبود.' },
  ],
  'end-vote': [
    { cam: [35, 1.7, 5], to: [33.6, 2.3, 5.4], look: [39, 1.3, -0.6], secs: 6, env: { dawn: true }, lit: all, cast: { kami: [39.4, 0.2], golly: [38, -1.2], rahmat: [37, -1.9], shirin: [36, -0.8], taghi: [38.8, -2.4], javad: [37.8, 0.6], negar: [36.6, 1], ali: [35.6, 0.6], boss: [40.6, -1.6] }, by: 'kami', text: 'رأی صد و چهاردهم… خونده شد! کی گفته خپل حق رأی نداره؟' },
    { cam: [32, 1.2, 6], to: [30, 6, 9], look: [45, 3.2, 0], secs: 5.5, env: { dawn: true }, lit: all, text: 'و سردترین در شهر، برای همیشه باز ماند.' },
  ],
  'end-korsi': [
    { cam: [-30.2, 1.75, 6.2], to: [-30.6, 1.6, 6.9], look: [-31.6, 1.05, 12], secs: 6.5, cast: korsi, text: 'یک کرسی. یک سینی چای. و هیچ صندلیِ بالاتری.' },
    { cam: [-30.7, 1.58, 9.9], to: [-30.8, 1.58, 10.1], look: [-31.4, 1.52, 11.9], secs: 5, fov: 40, cast: korsi, by: 'boss', text: 'این چایی… تو هیچ گزارشی نبود.' },
  ],
  'end-throne': [
    { cam: [54.6, 1.4, 1.6], to: [55.6, 1.55, 0.7], look: [58.5, 1.45, 0], secs: 6, cast: { me: [58.5, 0] }, by: 'me', text: 'فقط دو درجه کمتر. به نفع خودشونه.', sound: 'cold' },
    { cam: [-24.4, 1.1, 36.8], to: [-25.6, 1.5, 36.2], look: [-28, 1.4, 32.6], secs: 7, env: { storm: true }, gate: [4.6, 99], cast: { me: [-24, 35] }, walk: { me: [[-27.9, 33.2]] }, squad: [[[-22.6, 35.8], [-26.2, 34.4]], [[-22, 34.4], [-26, 33.2]]], text: 'زمستان بعد. همان کوچه. همان در. این‌بار، تو در زدی.', sound: 'spot' },
  ],
  'end-parade': [
    { cam: [2.6, 0.5, 0.2], to: [1.4, 0.75, 0.1], look: [9, 1.35, 0], secs: 7, fov: 40, env: { dawn: true, party: false }, lit: all, cast: row, walk: { hassan: [[4.6, -0.7]], zarif: [[4.6, 0.7]], mahmoud: [[5.2, -2]], farrokh: [[5.4, 2]], rahmat: [[6.2, 3.1]], javad: [[14, -2.3], [9.4, -2.1], [6.2, -2.8]] }, tools: crew('carry'), text: 'صبح، صدای عجیبی محله را بیدار کرد. صدای کار کردن.', sound: 'chapter' },
    { cam: [-3.4, 1.5, 2], to: [0.4, 1.6, 2.6], look: [1.4, 1.1, -2], lookTo: [5, 1.1, -2], secs: 6.4, env: { dawn: true }, lit: all, cast: { ...digging, negar: [3.6, 0.2] }, tools: crew('dig'), by: 'negar', text: 'عمو محمود! اون گوشه مونده!' },
    { cam: [1.3, 1.5, 1], to: [1.5, 1.5, 0.7], look: [2.1, 1.35, -2], secs: 4.8, fov: 42, env: { dawn: true }, lit: all, cast: digging, tools: crew('dig'), by: 'hassan', text: 'با کلید هم می‌شود یخ شکست. امتحان کردم!' },
    { cam: [5.2, 1.5, 0.9], to: [5.4, 1.52, 0.6], look: [5.8, 1.4, -2], secs: 5.4, fov: 42, env: { dawn: true }, lit: all, cast: digging, tools: crew('dig'), by: 'zarif', text: 'سال‌ها توی قاب بودیم. هیچ‌کس یک پارو دست ما نداد.' },
    { cam: [8.2, 1.5, 0.8], to: [8.3, 1.52, 0.4], look: [8.4, 1.42, -2.3], secs: 4.8, fov: 40, env: { dawn: true }, lit: all, cast: digging, tools: crew('dig'), by: 'javad', text: 'گزارش امروز: برف سی سانت. پارو شد. امضا: همه.' },
    { cam: [-1.9, 2.1, 6.2], to: [-2.4, 6.2, 9.6], look: [0, 2, -4], lookTo: [0, 5.4, -8], secs: 6.4, fov: 56, env: { dawn: false, party: true }, lit: all, cast: crowd, text: 'و همان شب، صد و چهارده پنجره با هم روشن شد.', sound: 'boom' },
    { cam: [0.2, 1.75, 5.2], to: [0.2, 1.75, 5], look: [0.1, 2.5, -2], secs: 8.4, fov: 56, env: { dawn: false, party: true }, lit: all, cast: crowd, by: 'kami', text: 'همه به خپل نگاه کنن… یک، دو، گرم!', photo: 'محله، زمستانِ صد ساله', sound: 'done' },
  ],
  'cliff-door': [
    { cam: [56.8, 1.5, -2.4], to: [56, 1.45, -1.4], look: [58.6, 1.3, 0.9], secs: 5, fov: 40, fade: 'in', cast: { boss: [58.45, 0.2] }, act: { boss: 'warm' }, by: 'boss', text: 'یکی… بدون کاپشن… بیرونه؟' },
    { cam: [57.35, 1.62, -1.0], to: [57.5, 1.62, -0.85], look: [58.45, 1.6, 0.2], secs: 4.4, fov: 30, zoom: 24, fade: 'out', cast: { boss: [58.45, 0.2] }, text: 'پروندهٔ شمارهٔ صد و پانزده باز شد.', sound: 'spot' },
  ],
  'cliff-windows': [
    { cam: [30, 1.4, 1.8], via: [[34, 1.8, 2.4]], to: [37.6, 2.6, 2], look: [45, 3.4, 0], secs: 6, fov: 46, zoom: 36, shake: 0.03, text: 'همهٔ شهر شب بود. جز شش پنجره.', sound: 'chapter' },
    { cam: [55.6, 1.5, -3.4], to: [56, 1.5, -1.8], look: [58.4, 1.5, 2.6], secs: 5, roll: [0, -4], zoom: 34, fade: 'out', cast: { boss: [57.4, 3.6] }, text: 'و پشت پرده، سایه‌ای یک نامه را مُهر زد.', sound: 'spot' },
  ],
  'cliff-truck': [
    { cam: [22, 0.5, -33.2], to: [21, 0.7, -33], look: [30, 0.9, -34.6], follow: 'truck', secs: 5.4, shake: 0.03, truck: { from: [38, -34.7], to: [14, -34.7] }, text: 'وانت آن شب پر رفت و خالی برگشت. هر شب، همین ساعت.', sound: 'spot' },
    { cam: [21.6, 1.5, -22.8], to: [22.6, 1.45, -22.4], look: [26, 1, -21.6], secs: 5, fade: 'out', roll: [-3, 0], zoom: 38, text: 'روی تازه‌ترین برچسب نوشته بود: «خودِ شما».' },
  ],
  'cliff-letter': [
    { cam: [2.8, 1.3, 3.2], to: [2.6, 1.25, 2.6], look: [2, 1.2, 1.6], secs: 4.6, fov: 36, zoom: 28, fade: 'in', text: 'همان شب، یک پاکت دیگر توی صندوق افتاد.', sound: 'chapter' },
    { cam: [-3.4, 1.1, 2.6], to: [-4.2, 1.3, 2.4], look: [-16, 1.2, 0], secs: 5, shake: 0.04, zoom: 40, fade: 'out', squad: [[[-9, 0.6], [-22, 0.4]]], text: 'و کسی، بی‌آنکه سرش را برگرداند، دور شد.' },
  ],
  records: [
    { cam: [12, 7.6, 2.4], via: [[14, 4, -0.6]], to: [16, 2, -2.2], look: [17.5, 5, -5], lookTo: [17.5, 1.6, -5], secs: 6, fade: 'in', text: 'ساعت دو بعد از نیمه‌شب، وقتی همه خواب بودند، یکی می‌خواند.', sound: 'chapter' },
    { cam: [18.8, 1.2, -9.4], via: [[18.4, 1.7, -10.4]], to: [17.9, 1.35, -11], look: [17.5, 1.2, -11.9], secs: 6, fov: 44, zoom: 34, roll: [-3, 0], text: 'گرامافونی که هیچ‌کس کوکش نکرده بود.' },
  ],
  song: [
    { cam: [-20.4, 1.7, 7.6], via: [[-20.8, 1.5, 8.6]], to: [-21.2, 1.45, 9.4], look: [-22, 1.3, 11.4], secs: 6.5, fov: 44, cast: { golly: [-23.2, 9.8] }, text: 'سوزن نشست. و یک صدای بیست‌ساله، اتاق را پر کرد.', sound: 'chapter' },
    { cam: [-21.4, 1.5, 11.2], to: [-21.8, 1.5, 10.9], look: [-22.8, 1.42, 9.6], secs: 5.4, fov: 32, zoom: 25, cast: { golly: [-23.2, 9.6] }, act: { golly: 'bow' }, by: 'golly', text: 'این… این منم.' },
    { cam: [-27, 3.4, 1.8], via: [[-18, 4.4, 1.4]], to: [-6, 5.6, 2], look: [-15, 4.4, -7], lookTo: [9, 4.2, -7], secs: 6.5, ease: 'linear', fade: 'out', text: 'آن شب، پنجره‌ها یکی‌یکی کمی باز شدند. سرد بود. ولی باز شدند.' },
  ],
  convoy: [
    { cam: [24, 0.5, -33], to: [22, 0.8, -32.8], look: [38, 1, -35], follow: 'truck', secs: 5.6, shake: 0.03, truck: { from: [39, -35.2], to: [15, -35.2] }, text: 'هر شب، همین ساعت، گرما از کوچهٔ ما رد می‌شد.', sound: 'chapter' },
    { cam: [38.6, 5, -14], via: [[38, 3, -8]], to: [36.8, 2, -4], look: [40, 1, -26], follow: 'truck', secs: 5.6, truck: { from: [40, -30], to: [40.4, -3], ease: 'stop' }, fade: 'out', text: 'و جلوی گرم‌ترین در شهر می‌ایستاد.' },
  ],
  snowtrap: [
    { cam: [-18.2, 0.7, -33.6], to: [-18.6, 0.8, -33.4], look: [-4, 1, -35.4], follow: 'truck', secs: 4.8, shake: 0.03, truck: { from: [2, -35.2], to: [-16.6, -35.2], ease: 'stop' }, snowman: [-20, -35.4], sound: 'spot' },
    { cam: [-22.4, 1.3, -33.6], to: [-22, 1.35, -33.9], look: [-19.4, 1.1, -35.4], secs: 5.4, fov: 44, truck: { from: [-16.6, -35.2], to: [-16.6, -35.2], yaw: 3.1416 }, snowman: [-20, -35.4], squad: [[[-17.8, -33.6], [-18.8, -34.6]], [[-17, -33.4], [-18.6, -33.6]]], act: { boss: 'point' }, text: '«شما. بله، شما. کارت شناسایی، لطفاً.»' },
    { cam: [-20.2, 1.15, -33.2], to: [-20, 1.2, -33.8], look: [-20, 1.1, -35.4], secs: 4.4, fov: 36, zoom: 28, snowman: [-20, -35.4], text: 'آدم‌برفی هیچ نگفت. حرفه‌ای بود.' },
  ],
  ride: [
    { cam: [38.4, 1.1, -20], to: [38, 1.4, -18], look: [40, 1, -30], follow: 'truck', secs: 5.6, shake: 0.03, truck: { from: [40, -32], to: [40.4, -9] }, text: 'دو تا کوتاه. یکی بلند. یکی از ته دل.', sound: 'chapter' },
    { cam: [35, 0.9, 3.4], via: [[34, 2, 3]], to: [32.6, 4, 2.4], look: [44, 2, 0], secs: 6, fade: 'out', truck: { from: [40.4, -5], to: [40.4, -2.6], ease: 'stop' }, wave: { at: [44, 0], from: 0, to: 7 }, text: 'و سردترین در شهر، برای اولین بار، از تو نپرسید که هستی.' },
  ],
  yalda: [
    { cam: [-24, 12, 30], via: [[-10, 9, 26], [4, 10, 18]], to: [14, 8, 8], look: [0, 1, 0], lookTo: [9, 2.6, -6], secs: 8.5, ease: 'linear', fade: 'in', plate: ['شب یلدا', 'یک دقیقه بیشتر'], sound: 'chapter' },
    { cam: [5.4, 1.4, -2.4], to: [6.6, 1.5, -3.6], look: [9, 1.5, -6], secs: 5, cast: { golly: [8.2, -4.4], negar: [9.4, -4.2] }, act: { golly: 'warm', negar: 'wave' }, by: 'golly', text: 'امشب کسی زود نمی‌خوابه!' },
  ],
  'yalda-feast': [
    { cam: [5.6, 2.6, -7.6], via: [[7, 2, -8.2]], to: [8.6, 1.6, -8.8], look: [9, 1, -12.4], secs: 7, fov: 54, cast: { golly: [7.4, -11.4], rahmat: [10.6, -11.2], taghi: [9.6, -14.2], shirin: [8.9, -12.8], kami: [11.2, -12.6], mina: [7, -13], negar: [8.2, -10.6], ali: [9.6, -10.4], hamami: [9.9, -13.2] }, act: { negar: 'cheer', ali: 'cheer', kami: 'raise', rahmat: 'wave' }, text: 'انار بود و هندوانه، و نُه نفر دور میزی که برای چهار نفر ساخته شده بود.', sound: 'done' },
    { cam: [8.6, 1.5, -9.2], to: [8.3, 1.5, -9.4], look: [7.4, 1.4, -11.4], secs: 4.8, fov: 36, zoom: 30, cast: { golly: [7.4, -11.4], negar: [8.4, -11.6] }, by: 'golly', text: 'به سلامتی هر کی امشب جاش خالیه.' },
  ],
  'yalda-window': [
    { cam: [6.4, 1.5, -2], via: [[5.6, 1.5, -2.8]], to: [5.4, 1.55, -3.6], look: [7, 1.5, -5.4], secs: 6, fov: 44, zoom: 36, cast: { boss: [6.8, -4.2] }, act: { boss: 'shiver' }, text: 'بیرون، مردی ایستاده بود و انارها را می‌شمرد.', sound: 'cold' },
    { cam: [3.4, 1.9, 0.6], to: [1.4, 3, 2.2], look: [7, 1.6, -5], secs: 5.4, cast: { boss: [6.8, -4.2] }, fade: 'out', text: 'یادش نمی‌آمد آخرین بار، کی کسی برایش یک کاسه نگه داشته بود.' },
  ],
  'end-yalda': [
    { cam: [-5.4, 1.4, 4.4], to: [-4, 1.9, 5], look: [-0.6, 1.15, -1.2], secs: 6.5, lit: all, cast: party, by: 'golly', text: 'سی تا کاپشن! ننه، تو از کجا فهمیدی امشب چه شبیه؟' },
    { cam: [2, 4, 9], to: [0, 24, 34], look: [0, 1, -1], secs: 7, lit: all, cast: party, text: 'بلندترین شب سال، کوتاه گذشت.', sound: 'done' },
  ],
}
