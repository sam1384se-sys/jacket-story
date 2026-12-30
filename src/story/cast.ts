import type { Who } from './chapters.ts'
export type Look = { coat: number; trousers: number; skin: number; hair: number; hat?: number; scarf?: number; size?: number; veil?: boolean; beard?: boolean; turban?: number; glasses?: boolean; robe?: number; tie?: number }
export const cast: Record<Who, { name: string; look: Look; idle: string[] }> = {
  me: { name: 'تو', look: { coat: 0x7b4b32, trousers: 0x2c3440, skin: 0xd9a47c, hair: 0x2a1d18 }, idle: [''] },
  golly: {
    name: 'ننه‌گلی',
    look: { coat: 0x8a3550, trousers: 0x47304a, skin: 0xe0b18d, hair: 0xe8dfd6, veil: true, scarf: 0xf0dcc0, size: 0.9 },
    idle: ['چایی‌ت یخ نکنه ننه!', 'جوراب پشمی پات هست؟', 'زمان ما برف تا کمر بود، گاز هم نبود، غر هم نبود!', 'این کرسی از شناسنامهٔ من قدیمی‌تره.'],
  },
  rahmat: {
    name: 'آقا رحمت',
    look: { coat: 0xe9e2d2, trousers: 0x55636f, skin: 0xcf9a72, hair: 0x2b211c, hat: 0xf4efe3, beard: true, size: 1.05 },
    idle: ['نون سرد مثل شوخی تکراریه!', 'خشخاشی یا ساده؟', 'صف رو رعایت کن، حتی اگه تنهایی.', 'خمیر حال آدم رو می‌فهمه.'],
  },
  shirin: {
    name: 'دکتر شیرین',
    look: { coat: 0xeef4f2, trousers: 0x3f5360, skin: 0xe3b48f, hair: 0x4b2f22, veil: true, scarf: 0x3f8f7f },
    idle: ['روزی دو تا نارنگی، زیر یه کاپشن خوب!', 'سرما خوردگی نسخه نمی‌خواد، پتو می‌خواد.', 'دستت رو بشور، بعد بپرس.'],
  },
  kami: {
    name: 'کامی',
    look: { coat: 0x5b45a8, trousers: 0x272b38, skin: 0xd8a57e, hair: 0x1d1716, hat: 0xe2553d, size: 0.93 },
    idle: ['وای‌فای قطعه ولی من وصلم!', 'یه آنتن دیگه بیار، فضا رو می‌گیریم.', 'رمز وای‌فای؟ «بخاری۱۲۳». نگو من گفتم.'],
  },
  javad: {
    name: 'اوس‌جواد',
    look: { coat: 0x3d5f86, trousers: 0x2f3c4b, skin: 0xbf8b66, hair: 0x6d6761, hat: 0x2c3f57, beard: true, size: 1.06 },
    idle: ['هرچی صدا می‌ده، زنده‌ست.', 'آچار ده کو؟ همیشه آچار ده گمه!', 'با چسب پنج‌سانتی دنیا رو نگه داشتم.'],
  },
  mina: {
    name: 'خانم مینا',
    look: { coat: 0xb1722f, trousers: 0x43352f, skin: 0xe0ae87, hair: 0x3a241c, veil: true, scarf: 0x7a2f3e },
    idle: ['انشای امشب: «چگونه یخ نزنیم».', 'بچه‌ها صف! دست هم رو بگیرین.', 'غیبت موجه فقط برای آدم‌برفی‌ها.'],
  },
  taghi: {
    name: 'آقا تقی',
    look: { coat: 0x6b3f2c, trousers: 0x3a312e, skin: 0xc79068, hair: 0x807a74, hat: 0x443029, beard: true, size: 1.08 },
    idle: ['دیزی بار گذاشتم، صبر داشته باش.', 'این‌جا هر حرفی می‌مونه… تا فردا صبح.', 'قند پهلو؟'],
  },
  doc: {
    name: 'پرستار سمیعی',
    look: { coat: 0xd9eef7, trousers: 0x5c7f92, skin: 0xd9a981, hair: 0x2c1f1b, hat: 0xf5fbff },
    idle: ['تب‌سنج هم یخ زده!', 'نفس عمیق… بخارش قشنگه نه؟'],
  },
  baghban: {
    name: 'مش‌قربون',
    look: { coat: 0x4c7a45, trousers: 0x3c4632, skin: 0xb98560, hair: 0xcfcac2, hat: 0xa58a55, beard: true },
    idle: ['با گل‌هات حرف بزن، جواب نمی‌دن ولی می‌شنون.', 'این گوجه از من بیشتر بیمه داره.'],
  },
  hamami: {
    name: 'اوستا یدالله',
    look: { coat: 0x3f8189, trousers: 0x33525a, skin: 0xc08b65, hair: 0xe3dfd8, beard: true, size: 0.96 },
    idle: ['لنگ نو داریم!', 'دیگ این حمام اسم داره: «خانم‌بزرگ».'],
  },
  farrokh: {
    name: 'مأمور فرخ',
    look: { coat: 0x24385f, trousers: 0x1c2740, skin: 0xcf9b74, hair: 0x241b18, hat: 0x1b2b4b, size: 1.02 },
    idle: ['من چیزی ندیدم. تو هم من رو ندیدی.', 'کاپشن سایز خودم هم تموم شده!'],
  },
  sara: { name: 'سارا', look: { coat: 0xe26d8f, trousers: 0x4e4a72, skin: 0xe6b891, hair: 0x33211b, hat: 0xffd36b, size: 0.7 }, idle: ['می‌شه آدم‌برفی بسازیم؟', 'من سردم نیست! فقط دندونام می‌رقصن.'] },
  ali: { name: 'علی', look: { coat: 0x3fa06a, trousers: 0x34435a, skin: 0xdba57d, hair: 0x201714, hat: 0x2f5fb5, size: 0.74 }, idle: ['مشق‌هام یخ زده، قسم می‌خورم!', 'من از همه تندتر می‌دوئم.'] },
  negar: { name: 'نگار', look: { coat: 0xf0a13c, trousers: 0x56406e, skin: 0xe2b088, hair: 0x2b1c18, hat: 0x9d3b56, size: 0.66 }, idle: ['عروسکم سرما خورده.', 'پزشکیان شب‌ها کجا می‌خوابه؟'] },
  hassan: {
    name: 'حسن روحانی',
    look: { coat: 0x8f8a80, trousers: 0x5a5650, skin: 0xdfb38f, hair: 0x7d766f, beard: true, turban: 0xece8de, glasses: true, robe: 0x6a5238, size: 1.03 },
    idle: ['کلید داشتم. همین‌جا توی جیبم بود.', 'من هم صبح جمعه فهمیدم گاز قطع شده.', 'این قفل با تدبیر باز می‌شود. یا با آچار.'],
  },
  mahmoud: {
    name: 'محمود احمدی‌نژاد',
    look: { coat: 0xc9b48c, trousers: 0x55585c, skin: 0xc7936a, hair: 0x2b221d, beard: true, size: 0.92 },
    idle: ['کاپشن رو من مد کردم! اینا آستینش رو دزدیدن.', 'سرما؟ کدوم سرما؟ آمار من می‌گه بهاره.', 'سؤال رو با سؤال جواب می‌دم: تو چرا نمی‌لرزی؟'],
  },
  zarif: {
    name: 'محمدجواد ظریف',
    look: { coat: 0x39424f, trousers: 0x2a303a, skin: 0xe0b592, hair: 0xc4bfb7, beard: true, glasses: true, size: 1.03 },
    idle: ['لبخند می‌زنم، ولی فکم یخ زده.', 'با آدم‌برفی هم می‌شه مذاکره کرد. طرف محکمیه.', 'سه بار استعفا دادم. پستچی نرسید.'],
  },
  // Two strangers from another story, behind a door that is on no map.
  walter: { name: 'والتر', look: { coat: 0xe8c02c, trousers: 0xe0b824, skin: 0xddb497, hair: 0x7a5a40, hat: 0x1a1a1f, glasses: true, size: 1.05 }, idle: ['در رو ببند. سوز میاد.', 'تو چیزی ندیدی. فقط نبات.', 'اگه کسی پرسید، ما خشک‌شویی داریم.', 'به هیچی دست نزن. مخصوصاً به اون مگس.'] },
  jesse: { name: 'جسی', look: { coat: 0xe8c02c, trousers: 0xe0b824, skin: 0xe6bd9b, hair: 0x6b4a2e, hat: 0x26282e, size: 0.98 }, idle: ['یو! تو چطوری این‌جا رو پیدا کردی؟', 'یه نبات بردار، ولی به آقای وایت نگو.', 'اون ون بیرون مال ماست. تهویه نداره.', 'پیتزا رو پشت‌بوم؟ داستانش مفصله.'] },
  boss: { name: 'پزشکیان', look: { coat: 0x223c86, trousers: 0x28365c, skin: 0xd3a27d, hair: 0xbfc3c7 }, idle: ['فقط دو درجه کمتر!'] },
}
