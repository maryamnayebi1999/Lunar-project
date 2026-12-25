// Massive offline illustrated die-cut SVG scrapbook sticker pack for Journal & Calendar
const svgUrl = (body: string, vb = '0 0 120 120') =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`)

const die = (inner: string, pad = '#fffaf4') =>
  `<defs><filter id="ds" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#2a1450" flood-opacity="0.28"/></filter></defs><g filter="url(#ds)">${inner}</g>`

const washi = (c1: string, c2: string, pat: string) =>
  svgUrl(
    die(
      `<defs><linearGradient id="wg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>` +
      `<path d="M6 6H154L148 15L154 24L148 33L154 42H6L12 33L6 24L12 15Z" fill="url(#wg)" fill-opacity=".92"/>${pat}`
    ),
    '0 0 160 48'
  )

const labelTag = (bg: string, border: string, ink: string, text: string, sub = '') =>
  svgUrl(
    die(
      `<rect x="6" y="14" width="148" height="48" rx="22" fill="${bg}" stroke="${border}" stroke-width="2.4"/>` +
      `<rect x="12" y="20" width="136" height="36" rx="16" fill="none" stroke="${border}" stroke-opacity=".45" stroke-dasharray="3 3"/>` +
      `<text x="80" y="${sub ? 39 : 44}" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="16" fill="${ink}">${text}</text>` +
      (sub ? `<text x="80" y="52" text-anchor="middle" font-family="Georgia,serif" font-size="9.5" fill="${ink}" opacity=".75">${sub}</text>` : '')
    ),
    '0 0 160 76'
  )

const stamp = (bg: string, accent: string, title: string, glyph: string) =>
  svgUrl(
    die(
      `<path d="M12 8h8a4 4 0 0 0 8 0h8a4 4 0 0 0 8 0h8a4 4 0 0 0 8 0h8a4 4 0 0 0 8 0h12v10a4 4 0 0 0 0 8v10a4 4 0 0 0 0 8v10a4 4 0 0 0 0 8v10a4 4 0 0 0 0 8v10a4 4 0 0 0 0 8v12H76a4 4 0 0 0-8 0h-8a4 4 0 0 0-8 0h-8a4 4 0 0 0-8 0h-8a4 4 0 0 0-8 0H12v-12a4 4 0 0 0 0-8v-10a4 4 0 0 0 0-8v-10a4 4 0 0 0 0-8v-10a4 4 0 0 0 0-8V8Z" fill="#fffaf0" stroke="#c9b489" stroke-width="1.5"/>` +
      `<rect x="20" y="18" width="60" height="72" rx="4" fill="${bg}"/>` +
      `${glyph}` +
      `<text x="50" y="102" text-anchor="middle" font-family="Georgia,serif" font-size="8.5" font-weight="700" fill="${accent}" letter-spacing="1.2">${title}</text>`
    ),
    '0 0 100 120'
  )

const wax = (c1: string, c2: string, icon: string) =>
  svgUrl(
    die(
      `<defs><radialGradient id="wx" cx=".38" cy=".32"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient></defs>` +
      `<path d="M60 8c14 0 18 10 30 14s20 16 14 28 4 24-6 34-8 24-24 26-18 10-32 4-24-12-26-26-12-22-4-34 4-24 16-30 18-12 32-16Z" fill="url(#wx)"/>` +
      `<circle cx="60" cy="60" r="32" fill="none" stroke="#fff3d2" stroke-opacity=".55" stroke-width="2.2"/>` +
      `<circle cx="60" cy="60" r="27" fill="none" stroke="#fff3d2" stroke-opacity=".28" stroke-dasharray="2 3"/>${icon}`
    )
  )

const sp = (x: number, y: number, r: number, c: string) =>
  `<path d="M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z" fill="${c}"/>`

const flower = (cx: number, cy: number, r: number, pc: string, cc = '#ffe28a', n = 5) =>
  `<g transform="translate(${cx} ${cy})">${Array.from({ length: n }, (_, i) =>
    `<ellipse cy="${-r * 0.72}" rx="${r * 0.42}" ry="${r * 0.68}" fill="${pc}" transform="rotate(${(360 / n) * i})"/>`
  ).join('')}<circle r="${r * 0.34}" fill="${cc}"/></g>`

const dots = (c = '#fff') =>
  Array.from({ length: 11 }, (_, i) => `<circle cx="${18 + i * 12}" cy="${i % 2 ? 16 : 30}" r="3" fill="${c}" fill-opacity=".68"/>`).join('')
const stripes = (c = '#fff') =>
  Array.from({ length: 10 }, (_, i) => `<path d="M${12 + i * 14} 6L${2 + i * 14} 42" stroke="${c}" stroke-opacity=".45" stroke-width="5"/>`).join('')
const starsPat = (c = '#fff6cf') =>
  [24, 52, 82, 112, 136].map((x, i) => sp(x, i % 2 ? 19 : 29, 5.5, c)).join('')

export type ScrapCat = 'washi' | 'floral' | 'celestial' | 'cozy' | 'study' | 'stamps' | 'labels' | 'fantasy'
export type ScrapSticker = { id: string; cat: ScrapCat; n: string; src: string; w: number }

export const SCRAP_CATS: [ScrapCat, string][] = [
  ['washi', 'نوار چسب واشیتِیپ'],
  ['floral', 'گل و گیاه آبرنگی'],
  ['celestial', 'ماه و کهکشان'],
  ['cozy', 'قهوه، شیرینی و دنج'],
  ['study', 'کتاب، دفتر و مطالعه'],
  ['stamps', 'تمبر و مهر مومی'],
  ['labels', 'برچسب و تیتر'],
  ['fantasy', 'فانتزی و ناز'],
]

export const SCRAP_PACK: ScrapSticker[] = [
  // WASHI TAPES (8)
  { id: 'w-rose', cat: 'washi', n: 'واشی صورتی خال‌دار', w: 145, src: washi('#f8c4dc', '#f4a8cc', dots()) },
  { id: 'w-lav', cat: 'washi', n: 'واشی یاسی راه‌راه', w: 145, src: washi('#c8b2f6', '#a98fe8', stripes()) },
  { id: 'w-mint', cat: 'washi', n: 'واشی نعنایی لطیف', w: 145, src: washi('#bfe9d2', '#95d6b7', stripes('#fff')) },
  { id: 'w-gold', cat: 'washi', n: 'واشی ستاره‌باران طلایی', w: 145, src: washi('#2d1a52', '#52328c', starsPat('#ffe28a')) },
  { id: 'w-peach', cat: 'washi', n: 'واشی هلویی بهاری', w: 145, src: washi('#ffd4bc', '#f7b298', dots('#fff5ea')) },
  { id: 'w-sky', cat: 'washi', n: 'واشی آسمانی ابر', w: 145, src: washi('#bfdfff', '#9cc6f8', starsPat('#fff')) },
  { id: 'w-check', cat: 'washi', n: 'واشی چهارخانه کرم', w: 145, src: washi('#f6ebd4', '#ead9b8', Array.from({ length: 12 }, (_, i) => `<rect x="${12 + i * 12}" y="${i % 2 ? 6 : 24}" width="12" height="18" fill="#c9a87a" fill-opacity=".28"/>`).join('')) },
  { id: 'w-night', cat: 'washi', n: 'واشی شب پرستاره', w: 145, src: washi('#16143a', '#35266b', dots('#ffeaa8')) },

  // FLORAL (8)
  { id: 'f-sakura', cat: 'floral', n: 'شکوفه گیلاس ساکورا', w: 112, src: svgUrl(die(`<path d="M18 102Q58 68 102 22" stroke="#7d5848" stroke-width="5" stroke-linecap="round" fill="none"/>${flower(48, 72, 16, '#ffb8d6', '#ffe492')}${flower(74, 48, 19, '#ffd0e4', '#ffe492')}${flower(90, 32, 12, '#ff9ec8', '#fff0b2')}${sp(28, 36, 6, '#ffe9a8')}`)) },
  { id: 'f-lav', cat: 'floral', n: 'دسته اسطوخودوس', w: 108, src: svgUrl(die(`<path d="M60 108L48 34M60 108L60 22M60 108L72 36" stroke="#6c8d6a" stroke-width="3.6" stroke-linecap="round" fill="none"/>${[44,54,64,74].map((y,i)=>`<ellipse cx="${48+i*1}" cy="${y-10}" rx="7" ry="4.5" fill="#b48ff0"/>`).join('')}${[28,40,52,64].map(y=>`<ellipse cx="60" cy="${y}" rx="8" ry="5" fill="#9c72e4"/>`).join('')}${[42,52,62].map(y=>`<ellipse cx="71" cy="${y}" rx="7" ry="4.5" fill="#c9a8f8"/>`).join('')}<path d="M46 82Q60 92 74 82" stroke="#f6b2d4" stroke-width="7" stroke-linecap="round" fill="none"/>`)) },
  { id: 'f-daisy', cat: 'floral', n: 'گل بابونه آفتابی', w: 104, src: svgUrl(die(`<circle cx="60" cy="60" r="50" fill="#fffaf0"/>${flower(60, 60, 34, '#ffffff', '#ffd666', 10)}<circle cx="60" cy="60" r="11" fill="#f7b93e"/>`)) },
  { id: 'f-rose', cat: 'floral', n: 'رز خشک‌شده کلاسیک', w: 106, src: svgUrl(die(`<path d="M60 106C58 84 62 70 60 54" stroke="#6d8f72" stroke-width="5" stroke-linecap="round"/><ellipse cx="42" cy="80" rx="14" ry="7" fill="#88ac8c" transform="rotate(-26 42 80)"/><ellipse cx="76" cy="74" rx="13" ry="6" fill="#779d7c" transform="rotate(24 76 74)"/><circle cx="60" cy="40" r="24" fill="#d8688c"/><circle cx="60" cy="40" r="17" fill="#ea86a6"/><circle cx="60" cy="39" r="10" fill="#f6aec6"/><path d="M52 38C56 31 66 32 66 40C66 46 54 48 54 42" fill="none" stroke="#c04d73" stroke-width="2.6" stroke-linecap="round"/>`)) },
  { id: 'f-tulip', cat: 'floral', n: 'گل لاله یاسی', w: 100, src: svgUrl(die(`<path d="M60 106V52" stroke="#6d9c76" stroke-width="5" stroke-linecap="round"/><path d="M60 96Q36 86 34 62Q52 72 60 90Z" fill="#86b88e"/><path d="M38 40Q40 68 60 68Q80 68 82 40Q74 20 60 36Q46 20 38 40Z" fill="#c79bff"/><path d="M46 42Q54 16 60 34Q66 16 74 42Q68 60 60 60Q52 60 46 42Z" fill="#e5c8ff"/>`)) },
  { id: 'f-leaf', cat: 'floral', n: 'برگ خشک پاییزی', w: 100, src: svgUrl(die(`<path d="M60 108V82M60 88Q22 76 26 42Q54 14 60 12Q66 14 94 42Q98 76 60 88Z" fill="#fffaf0"/><path d="M60 84Q28 74 32 46Q54 20 60 18Q66 20 88 46Q92 74 60 84Z" fill="#e29460"/><path d="M60 86V28M60 66L42 52M60 54L78 42M60 72L76 62" stroke="#fff3e0" stroke-width="2.4" stroke-linecap="round"/>`)) },
  { id: 'f-bouquet', cat: 'floral', n: 'دسته‌گل مینیاتوری', w: 112, src: svgUrl(die(`<path d="M34 62L60 108L86 62Z" fill="#f3dfc0" stroke="#c8a878" stroke-width="2"/><path d="M46 60L60 108L74 60" stroke="#fff8e8" stroke-width="2" fill="none"/>${flower(44,44,14,'#ffb2d2')}${flower(74,46,14,'#c9a6ff')}${flower(60,34,16,'#ffe496')}${flower(56,56,12,'#f796b8')}<path d="M48 80H72" stroke="#ec82b2" stroke-width="6" stroke-linecap="round"/>`)) },
  { id: 'f-wreath', cat: 'floral', n: 'تاج گل دایره‌ای', w: 116, src: svgUrl(die(`<circle cx="60" cy="60" r="38" fill="none" stroke="#8ab08e" stroke-width="5"/>${[0,60,120,180,240,300].map(a=>{const x=60+Math.cos(a*Math.PI/180)*38,y=60+Math.sin(a*Math.PI/180)*38;return flower(x,y,11,a%120===0?'#ffb8d6':'#d4b4ff','#ffe48e')}).join('')}`)) },

  // CELESTIAL (8)
  { id: 'c-crescent', cat: 'celestial', n: 'هلال ماه طلایی', w: 106, src: svgUrl(die(`<defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4c4"/><stop offset="1" stop-color="#e8ad44"/></linearGradient></defs><path d="M74 16A44 44 0 1 0 74 104A34 34 0 1 1 74 16Z" fill="url(#cg)" stroke="#fffaf0" stroke-width="4"/>${sp(84,34,10,'#fff5c8')}${sp(94,68,7,'#ffd2e8')}${sp(66,24,6,'#e4d0ff')}`)) },
  { id: 'c-phases', cat: 'celestial', n: 'فازهای ماه', w: 150, src: svgUrl(die(`<rect x="8" y="16" width="144" height="44" rx="22" fill="#1e123e" stroke="#f6d88a" stroke-width="2.5"/><circle cx="32" cy="38" r="10" fill="#fff2be"/><circle cx="56" cy="38" r="10" fill="#fff2be"/><circle cx="59" cy="38" r="8" fill="#1e123e"/><circle cx="80" cy="38" r="11" fill="#fff2be"/><circle cx="104" cy="38" r="10" fill="#fff2be"/><circle cx="101" cy="38" r="8" fill="#1e123e"/><circle cx="128" cy="38" r="10" fill="#ffe08a"/>`), '0 0 160 76') },
  { id: 'c-planet', cat: 'celestial', n: 'سیاره رویایی یاسی', w: 112, src: svgUrl(die(`<circle cx="60" cy="60" r="30" fill="#a87ef4" stroke="#fffaf0" stroke-width="4"/><path d="M36 52Q60 66 84 48" stroke="#f4c4ff" stroke-width="4" fill="none" opacity=".6"/><ellipse cx="60" cy="64" rx="50" ry="13" transform="rotate(-18 60 64)" fill="none" stroke="#ffd27a" stroke-width="7"/>${sp(96,26,9,'#ffe898')}${sp(24,90,6,'#ffaad4')}`)) },
  { id: 'c-stars', cat: 'celestial', n: 'باران ستاره و اکلیل', w: 112, src: svgUrl(die(`${sp(34,36,20,'#ffd870')}${sp(82,58,24,'#c9a0ff')}${sp(40,86,14,'#ffa8d0')}${sp(90,26,11,'#fff2c4')}${sp(64,18,7,'#a8e4ff')}`)) },
  { id: 'c-sun', cat: 'celestial', n: 'خورشید تاروت طلایی', w: 110, src: svgUrl(die(`${Array.from({length:12},(_,i)=>`<polygon points="60,8 65,28 55,28" fill="#f4b94c" transform="rotate(${i*30} 60 60)"/>`).join('')}<circle cx="60" cy="60" r="24" fill="#ffe082" stroke="#fffaf0" stroke-width="4"/><circle cx="52" cy="56" r="2.6" fill="#6b3e12"/><circle cx="68" cy="56" r="2.6" fill="#6b3e12"/><path d="M52 67Q60 73 68 67" stroke="#6b3e12" stroke-width="2.4" fill="none" stroke-linecap="round"/>`)) },
  { id: 'c-constell', cat: 'celestial', n: 'صورت فلکی شب', w: 116, src: svgUrl(die(`<rect x="12" y="18" width="96" height="84" rx="18" fill="#1b1442" stroke="#e8c87a" stroke-width="3"/><path d="M28 76L44 46L66 56L84 32L96 58" stroke="#d9c6ff" stroke-width="2" fill="none" stroke-dasharray="3 2"/>${[[28,76,5],[44,46,7],[66,56,6],[84,32,8],[96,58,5]].map(([x,y,r])=>sp(x,y,r,'#ffe9a8')).join('')}`)) },
  { id: 'c-cloud', cat: 'celestial', n: 'ابر صورتی مهتابی', w: 118, src: svgUrl(die(`<path d="M24 80H96A18 18 0 0 0 92 44A26 26 0 0 0 44 38A20 20 0 0 0 24 80Z" fill="#ffd9ec" stroke="#fffaf0" stroke-width="5"/>${sp(48,54,7,'#fff')}${sp(78,42,6,'#ffe8a4')}`)) },
  { id: 'c-shooting', cat: 'celestial', n: 'شهاب‌سنگ آرزوها', w: 120, src: svgUrl(die(`<path d="M14 96Q44 74 88 28" stroke="#ffd89a" stroke-width="10" stroke-linecap="round" opacity=".45"/><path d="M22 92Q48 72 88 28" stroke="#ffaad4" stroke-width="5" stroke-linecap="round"/>${sp(88,28,18,'#ffe998')}${sp(50,62,6,'#fff')}`)) },

  // COZY (8)
  { id: 'z-latte', cat: 'cozy', n: 'ماگ لاته بخاردار', w: 108, src: svgUrl(die(`<path d="M84 52H92A12 12 0 0 1 92 76H84" stroke="#fffaf0" stroke-width="10" fill="none"/><path d="M84 52H92A12 12 0 0 1 92 76H84" stroke="#d8a27c" stroke-width="5" fill="none"/><rect x="24" y="42" width="60" height="54" rx="14" fill="#fff6eb" stroke="#b98664" stroke-width="4"/><ellipse cx="54" cy="44" rx="28" ry="8" fill="#a8704a"/><path d="M54 48C48 44 46 41 49 39C52 37 54 41 54 41C54 41 56 37 59 39C62 41 60 44 54 48Z" fill="#fff4ea"/><path d="M40 28Q36 20 42 12M56 26Q52 18 58 10M70 28Q66 20 72 12" stroke="#ffffff" stroke-width="4" stroke-linecap="round" fill="none"/>`)) },
  { id: 'z-croissant', cat: 'cozy', n: 'کروسان تازه فرانسوی', w: 112, src: svgUrl(die(`<path d="M18 76Q24 34 60 32Q96 34 102 76Q86 88 78 68Q60 80 42 68Q34 88 18 76Z" fill="#e6a256" stroke="#fffaf0" stroke-width="4"/><path d="M44 36L40 68M60 32V72M76 36L80 68" stroke="#c07c36" stroke-width="3" fill="none"/>`)) },
  { id: 'z-cake', cat: 'cozy', n: 'کیک توت‌فرنگی خامه‌ای', w: 108, src: svgUrl(die(`<polygon points="22,90 98,90 98,52 22,52" fill="#ffe6ee" stroke="#fffaf0" stroke-width="4"/><rect x="22" y="66" width="76" height="8" fill="#ff96b6"/><path d="M22 52Q60 28 98 52Z" fill="#fffaf4"/><circle cx="60" cy="34" r="10" fill="#e6466c"/><path d="M56 24Q60 18 66 24" stroke="#68a46c" stroke-width="3.5" fill="none"/>`)) },
  { id: 'z-macaron', cat: 'cozy', n: 'ماکارون یاسی و صورتی', w: 108, src: svgUrl(die(`<rect x="26" y="62" width="68" height="22" rx="11" fill="#f7b2ce" stroke="#fffaf0" stroke-width="4"/><rect x="28" y="54" width="64" height="10" rx="5" fill="#fff6eb"/><rect x="26" y="34" width="68" height="22" rx="11" fill="#f7b2ce" stroke="#fffaf0" stroke-width="4"/>${sp(90,26,8,'#ffe692')}`)) },
  { id: 'z-tea', cat: 'cozy', n: 'قوری چای معطر', w: 112, src: svgUrl(die(`<path d="M28 60C12 52 12 42 26 42" stroke="#d4b4f8" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M88 54C106 52 106 74 86 76" stroke="#d4b4f8" stroke-width="6" fill="none"/><ellipse cx="58" cy="64" rx="34" ry="26" fill="#d4b4f8" stroke="#fffaf0" stroke-width="4"/><ellipse cx="58" cy="40" rx="18" ry="6" fill="#f3e6ff"/><circle cx="58" cy="30" r="6" fill="#ffd27a"/>${flower(58,66,9,'#ffb8d8')}`)) },
  { id: 'z-candle', cat: 'cozy', n: 'شمع معطر دنج', w: 100, src: svgUrl(die(`<rect x="34" y="48" width="52" height="52" rx="10" fill="#f4d8e8" stroke="#fffaf0" stroke-width="4"/><path d="M34 62H86" stroke="#fff" stroke-width="2" opacity=".6"/><path d="M60 14C46 28 46 44 60 44C74 44 74 28 60 14Z" fill="#ffb84a"/><path d="M60 22C54 30 54 38 60 38C66 38 66 30 60 22Z" fill="#fff6b8"/>`)) },
  { id: 'z-boba', cat: 'cozy', n: 'بابل‌تی کاراملی', w: 100, src: svgUrl(die(`<line x1="68" y1="10" x2="58" y2="66" stroke="#ff96c0" stroke-width="7" stroke-linecap="round"/><polygon points="34,36 86,36 78,104 42,104" fill="#ecd2ba" stroke="#fffaf0" stroke-width="4"/><ellipse cx="60" cy="36" rx="28" ry="8" fill="#fff8f0"/>${[46,56,66,72,50,62].map((x,i)=>`<circle cx="${x}" cy="${i<4?92:80}" r="5.5" fill="#4e2e2a"/>`).join('')}`)) },
  { id: 'z-donut', cat: 'cozy', n: 'دونات شکوفه و ترافل', w: 104, src: svgUrl(die(`<circle cx="60" cy="60" r="42" fill="#e8ae72" stroke="#fffaf0" stroke-width="4"/><path d="M22 58A38 38 0 0 1 98 58Q88 70 76 62Q60 76 44 62Q32 72 22 58Z" fill="#ffa8d0"/><circle cx="60" cy="60" r="14" fill="#fffaf0"/><rect x="38" y="34" width="10" height="4" rx="2" fill="#ffe67a" transform="rotate(-20 38 34)"/><rect x="74" y="38" width="10" height="4" rx="2" fill="#9ce6ff" transform="rotate(24 74 38)"/><rect x="56" y="28" width="10" height="4" rx="2" fill="#c79bff"/>`)) },

  // STUDY (8)
  { id: 's-books', cat: 'study', n: 'پشته کتاب‌های کلاسیک', w: 112, src: svgUrl(die(`<rect x="18" y="72" width="84" height="22" rx="5" fill="#a87ce2" stroke="#fffaf0" stroke-width="3"/><rect x="24" y="50" width="76" height="22" rx="5" fill="#f09ec6" stroke="#fffaf0" stroke-width="3"/><rect x="16" y="28" width="80" height="22" rx="5" fill="#f4cf7a" stroke="#fffaf0" stroke-width="3"/><path d="M30 72v22M36 50v22M28 28v22" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>`)) },
  { id: 's-quill', cat: 'study', n: 'قلم پر و جوهر بنفش', w: 108, src: svgUrl(die(`<path d="M30 92Q48 34 94 14Q88 54 44 76Z" fill="#fff0fa" stroke="#a87ce2" stroke-width="3"/><path d="M24 98L48 64" stroke="#7c4ab8" stroke-width="4" stroke-linecap="round"/><rect x="66" y="68" width="32" height="34" rx="8" fill="#5e3298" stroke="#fffaf0" stroke-width="3"/><rect x="72" y="58" width="20" height="12" rx="3" fill="#e8b85a"/>`)) },
  { id: 's-glasses', cat: 'study', n: 'عینک مطالعه طلایی', w: 116, src: svgUrl(die(`<circle cx="34" cy="62" r="22" fill="#e8dcff" fill-opacity=".55" stroke="#d8a246" stroke-width="5"/><circle cx="86" cy="62" r="22" fill="#e8dcff" fill-opacity=".55" stroke="#d8a246" stroke-width="5"/><path d="M56 60Q60 54 64 60" stroke="#d8a246" stroke-width="5" fill="none"/><path d="M24 54Q30 46 38 48" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`)) },
  { id: 's-notes', cat: 'study', n: 'برگه یادداشت چسبان', w: 108, src: svgUrl(die(`<rect x="18" y="20" width="84" height="84" rx="8" fill="#fff3b8" stroke="#fffaf0" stroke-width="4"/><rect x="38" y="10" width="44" height="18" rx="4" fill="#ffb8d6" fill-opacity=".86"/><path d="M30 46H90M30 62H86M30 78H70" stroke="#cfa858" stroke-width="3" stroke-linecap="round"/>`)) },
  { id: 's-headph', cat: 'study', n: 'هدفون لو-فای پاستلی', w: 108, src: svgUrl(die(`<path d="M26 68V52A34 34 0 0 1 94 52V68" stroke="#c8a6ff" stroke-width="9" fill="none" stroke-linecap="round"/><rect x="14" y="58" width="22" height="36" rx="10" fill="#ffb8d8" stroke="#fffaf0" stroke-width="3"/><rect x="84" y="58" width="22" height="36" rx="10" fill="#ffb8d8" stroke="#fffaf0" stroke-width="3"/>`)) },
  { id: 's-tablet', cat: 'study', n: 'تبلت و قلم مطالعه', w: 112, src: svgUrl(die(`<rect x="16" y="22" width="88" height="72" rx="12" fill="#2e1858" stroke="#e8c8ff" stroke-width="4"/><rect x="24" y="30" width="72" height="56" rx="6" fill="#462880"/><circle cx="60" cy="58" r="18" fill="none" stroke="#ffaad4" stroke-width="4" stroke-dasharray="78 36"/><path d="M88 18L104 34L66 72L54 60Z" fill="#ffd884" stroke="#fffaf0" stroke-width="2"/>`)) },
  { id: 's-clock', cat: 'study', n: 'ساعت رومیزی طلایی', w: 104, src: svgUrl(die(`<circle cx="60" cy="62" r="38" fill="#fffaf0" stroke="#e4b254" stroke-width="6"/><path d="M60 38V62L76 70" stroke="#5b2d9e" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="60" cy="62" r="4" fill="#d868a0"/>`)) },
  { id: 's-medal', cat: 'study', n: 'نشان طلایی پایان درس', w: 104, src: svgUrl(die(`<path d="M40 68L28 106L52 94L60 108L68 94L92 106L80 68" fill="#d86ca8" stroke="#fffaf0" stroke-width="3"/><circle cx="60" cy="48" r="30" fill="#ffd86e" stroke="#fffaf0" stroke-width="4"/>${sp(60,48,16,'#fff8d6')}`)) },

  // STAMPS & WAX SEALS (8)
  { id: 'p-luna', cat: 'stamps', n: 'تمبر شب ماه', w: 94, src: stamp('#24124a', '#5c388e', 'LUNAR', `<path d="M56 32A18 18 0 1 0 56 68A14 14 0 1 1 56 32Z" fill="#ffe28a"/>${sp(62,40,5,'#fff')}${sp(32,68,4,'#ffa8d4')}`) },
  { id: 'p-paris', cat: 'stamps', n: 'تمبر سفر و خاطره', w: 94, src: stamp('#e8c4d8', '#7d3a62', 'MEMORY', `${flower(50,52,18,'#fff','#f4a8cc',6)}`) },
  { id: 'p-botan', cat: 'stamps', n: 'تمبر گیاه‌شناسی', w: 94, src: stamp('#cbe2cf', '#3b6a48', 'FLORA', `<path d="M50 78V32M50 56L36 44M50 48L64 38M50 66L66 56" stroke="#2f5c3d" stroke-width="3" stroke-linecap="round"/>`) },
  { id: 'p-dream', cat: 'stamps', n: 'تمبر رؤیاهای طلایی', w: 94, src: stamp('#3a2468', '#6b4aa2', 'DREAMS', `${sp(50,52,20,'#ffd874')}${sp(32,34,6,'#ffc6e8')}`) },
  { id: 'x-rose', cat: 'stamps', n: 'مهر مومی یاقوتی', w: 92, src: wax('#e2628c', '#82204a', `<path d="M68 38A22 22 0 1 0 68 82A17 17 0 1 1 68 38Z" fill="#ffe296"/>`) },
  { id: 'x-gold', cat: 'stamps', n: 'مهر مومی طلایی', w: 92, src: wax('#ffe088', '#b87c1e', sp(60,60,18,'#fff9dc')) },
  { id: 'x-lav', cat: 'stamps', n: 'مهر مومی بنفش', w: 92, src: wax('#b888f4', '#5c2e9c', flower(60,60,16,'#ffe8ff','#ffe082')) },
  { id: 'x-mint', cat: 'stamps', n: 'مهر مومی زمردی', w: 92, src: wax('#80cfa8', '#2f7a5a', `<path d="M60 76C44 62 46 46 54 46C58 46 60 50 60 52C60 50 62 46 66 46C74 46 76 62 60 76Z" fill="#fff7dc"/>`) },

  // LABELS & TICKETS (8)
  { id: 'l-today', cat: 'labels', n: 'برچسب امروز', w: 140, src: labelTag('#fff6e4', '#d8a656', '#5b2d9e', 'TODAY', '✦ لحظهٔ امروز ✦') },
  { id: 'l-focus', cat: 'labels', n: 'برچسب تمرکز عمیق', w: 140, src: labelTag('#efe6ff', '#9c72e4', '#3b1c72', 'DEEP FOCUS', 'مطالعه با آرامش') },
  { id: 'l-notes', cat: 'labels', n: 'برچسب یادداشت مهم', w: 140, src: labelTag('#ffe8f2', '#e07ca8', '#78264e', 'NOTES', 'مهم و یادآوری') },
  { id: 'l-love', cat: 'labels', n: 'برچسب خاطره خوب', w: 140, src: labelTag('#e8f8ee', '#6ab088', '#24583c', 'GOOD DAY', 'حال خوب امروز') },
  { id: 'l-mood', cat: 'labels', n: 'برچسب حال‌وهوا', w: 140, src: labelTag('#261448', '#f0cf80', '#fff4d4', 'MOON MOOD', 'شبِ مهتابی') },
  { id: 'l-done', cat: 'labels', n: 'برچسب انجام شد', w: 140, src: labelTag('#dff6ea', '#48a478', '#1d5e3e', 'ALL DONE ✓', 'آفرین به من') },
  { id: 'l-ticket', cat: 'labels', n: 'بلیت وینتیج ماه', w: 146, src: svgUrl(die(`<path d="M8 8H152V28A10 10 0 0 0 152 48V68H8V48A10 10 0 0 0 8 28Z" fill="#f8ecd2" stroke="#b88d42" stroke-width="2.4"/><path d="M112 12V64" stroke="#b88d42" stroke-dasharray="4 3"/><text x="58" y="36" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="14" fill="#5e328e">LUNAR PASS</text><text x="58" y="54" text-anchor="middle" font-family="Georgia,serif" font-size="9.5" fill="#9c7228">ADMIT ONE DREAMER</text><text x="131" y="45" text-anchor="middle" font-size="22" fill="#d05a8e">✦</text>`), '0 0 160 76') },
  { id: 'l-pola', cat: 'labels', n: 'قاب پولاروید خاطره', w: 118, src: svgUrl(die(`<rect x="8" y="6" width="104" height="122" rx="4" fill="#fffdf8" stroke="#e4d6b8" stroke-width="2"/><rect x="16" y="14" width="88" height="84" fill="#eadcf8"/><path d="M16 98L46 60L68 82L84 66L104 98Z" fill="#c6aee8"/><circle cx="78" cy="36" r="10" fill="#ffb8d6"/><text x="60" y="118" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="12" fill="#7c5aa8">memories ✦</text>`), '0 0 120 134') },

  // FANTASY & CUTE (8)
  { id: 'n-cat', cat: 'fantasy', n: 'گربه سفید ماه', w: 108, src: svgUrl(die(`<path d="M28 52L22 22L48 38H72L98 22L92 52A36 32 0 1 1 28 52Z" fill="#fffaf6" stroke="#c8b0e2" stroke-width="4"/><polygon points="28,42 26,28 40,36" fill="#ffc2dc"/><polygon points="92,42 94,28 80,36" fill="#ffc2dc"/><circle cx="46" cy="58" r="4" fill="#4e2e78"/><circle cx="74" cy="58" r="4" fill="#4e2e78"/><path d="M56 66Q60 70 64 66" stroke="#e682a8" stroke-width="2.6" fill="none" stroke-linecap="round"/><ellipse cx="38" cy="66" rx="6" ry="3.5" fill="#ffb8d2" opacity=".7"/><ellipse cx="82" cy="66" rx="6" ry="3.5" fill="#ffb8d2" opacity=".7"/>${sp(60,30,7,'#ffd86e')}`)) },
  { id: 'n-butter', cat: 'fantasy', n: 'پروانه یاسی اکلیلی', w: 112, src: svgUrl(die(`<path d="M60 60C34 12 8 18 12 46C16 68 42 66 60 60Z" fill="#b896f6" stroke="#fffaf0" stroke-width="4"/><path d="M60 60C86 12 112 18 108 46C104 68 78 66 60 60Z" fill="#d8a8ff" stroke="#fffaf0" stroke-width="4"/><path d="M60 60C36 98 18 94 24 76C28 64 46 62 60 60Z" fill="#ffb2d6" stroke="#fffaf0" stroke-width="4"/><path d="M60 60C84 98 102 94 96 76C92 64 74 62 60 60Z" fill="#ffcce4" stroke="#fffaf0" stroke-width="4"/><rect x="57" y="40" width="6" height="40" rx="3" fill="#4a286e"/>${sp(32,36,6,'#fff')}${sp(88,36,6,'#fff')}`)) },
  { id: 'n-bow', cat: 'fantasy', n: 'پاپیون ساتن صورتی', w: 112, src: svgUrl(die(`<path d="M56 54C26 26 10 42 18 60C24 74 44 70 56 58Z" fill="#ff9ac4" stroke="#fffaf0" stroke-width="4"/><path d="M64 54C94 26 110 42 102 60C96 74 76 70 64 58Z" fill="#ff9ac4" stroke="#fffaf0" stroke-width="4"/><path d="M56 58L36 98L50 88L58 98Z" fill="#f482b4"/><path d="M64 58L84 98L70 88L62 98Z" fill="#f482b4"/><circle cx="60" cy="56" r="11" fill="#ffc2dc" stroke="#fffaf0" stroke-width="3"/>`)) },
  { id: 'n-potion', cat: 'fantasy', n: 'شیشه معجون عشق', w: 104, src: svgUrl(die(`<rect x="50" y="14" width="20" height="14" rx="4" fill="#d8a254" stroke="#fffaf0" stroke-width="3"/><path d="M52 28H68V42C86 48 94 62 94 76A34 30 0 0 1 26 76C26 62 34 48 52 42Z" fill="#fff0fa" stroke="#a87ce2" stroke-width="4"/><path d="M29 72H91A31 27 0 0 1 29 72Z" fill="#ff8cc2"/><circle cx="46" cy="68" r="4" fill="#fff" opacity=".8"/>${sp(60,56,7,'#c79bff')}`)) },
  { id: 'n-crystal', cat: 'fantasy', n: 'کریستال آمیتیست', w: 102, src: svgUrl(die(`<polygon points="60,12 88,42 78,104 42,104 32,42" fill="#a46ef0" stroke="#fffaf0" stroke-width="4"/><polygon points="60,12 88,42 60,54" fill="#d8b8ff"/><polygon points="32,42 60,54 42,104" fill="#7c42cc"/>${sp(86,28,9,'#ffe89a')}`)) },
  { id: 'n-key', cat: 'fantasy', n: 'کلید طلایی رؤیا', w: 112, src: svgUrl(die(`<circle cx="34" cy="60" r="20" fill="#ffd86e" stroke="#fffaf0" stroke-width="4"/><circle cx="34" cy="60" r="9" fill="#2e1658"/><path d="M54 56H104V64H96V76H86V64H76V72H68V64H54Z" fill="#ffd86e" stroke="#fffaf0" stroke-width="3"/>${sp(34,26,7,'#ffaad4')}`)) },
  { id: 'n-crown', cat: 'fantasy', n: 'تاج هلال پرنسسی', w: 112, src: svgUrl(die(`<path d="M18 82L12 36L40 58L60 22L80 58L108 36L102 82Z" fill="#ffd86e" stroke="#fffaf0" stroke-width="4"/><rect x="18" y="80" width="84" height="12" rx="5" fill="#eab244"/><circle cx="60" cy="64" r="6" fill="#ff8ec2"/><circle cx="36" cy="68" r="4" fill="#c79bff"/><circle cx="84" cy="68" r="4" fill="#c79bff"/>`)) },
  { id: 'n-mush', cat: 'fantasy', n: 'قارچ جادویی جنگل', w: 102, src: svgUrl(die(`<rect x="44" y="58" width="32" height="42" rx="12" fill="#fff2e2" stroke="#c8a888" stroke-width="3"/><path d="M14 64C14 26 42 14 60 14C78 14 106 26 106 64Z" fill="#e6688c" stroke="#fffaf0" stroke-width="4"/><circle cx="40" cy="40" r="8" fill="#fff4ea"/><circle cx="76" cy="36" r="10" fill="#fff4ea"/><circle cx="58" cy="24" r="5" fill="#fff4ea"/>`)) },
]
