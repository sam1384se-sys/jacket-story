// Draws the home-screen icon: a quilted jacket in front of a glowing heater.
// Run: node tools/icon.mjs (needs Playwright's Chromium).
import { chromium } from 'playwright'
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
<radialGradient id="sky" cx=".5" cy=".62" r=".75"><stop offset="0" stop-color="#8a3a12"/><stop offset=".38" stop-color="#2b3040"/><stop offset="1" stop-color="#07101b"/></radialGradient>
<linearGradient id="coat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffbe5c"/><stop offset=".55" stop-color="#f77a26"/><stop offset="1" stop-color="#b8430f"/></linearGradient>
<linearGradient id="arm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9c3f"/><stop offset="1" stop-color="#b8430f"/></linearGradient>
<clipPath id="body"><path d="M176 176Q256 206 336 176L356 398Q256 422 156 398Z"/></clipPath>
<clipPath id="left"><path d="M178 174Q126 190 112 262L92 358Q116 384 150 376L178 276Z"/></clipPath>
<clipPath id="right"><path d="M334 174Q386 190 400 262L420 358Q396 384 362 376L334 276Z"/></clipPath>
</defs>
<rect width="512" height="512" fill="url(#sky)"/>
<g fill="#dff0ff">${[[74, 92, 9], [146, 56, 6], [238, 78, 5], [372, 62, 8], [446, 118, 6], [64, 208, 6], [452, 226, 9], [412, 170, 4], [108, 140, 4], [330, 104, 4], [48, 300, 5], [470, 316, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity="${0.45 + (r % 5) / 9}"/>`).join('')}</g>
<ellipse cx="256" cy="424" rx="176" ry="20" fill="#dff0ff" opacity=".9"/>
<g clip-path="url(#left)"><rect width="512" height="512" fill="url(#arm)"/><g stroke="#8d330b" stroke-width="7" fill="none">${[232, 282, 332].map((y) => `<path d="M80 ${y - 8}Q132 ${y + 16} 190 ${y + 4}"/>`).join('')}</g></g>
<g clip-path="url(#right)"><rect width="512" height="512" fill="url(#arm)"/><g stroke="#8d330b" stroke-width="7" fill="none">${[232, 282, 332].map((y) => `<path d="M432 ${y - 8}Q380 ${y + 16} 322 ${y + 4}"/>`).join('')}</g></g>
<g clip-path="url(#body)"><rect width="512" height="512" fill="url(#coat)"/>
<g stroke="#a23b0c" stroke-width="8" fill="none">${[232, 284, 336, 386].map((y) => `<path d="M150 ${y}Q256 ${y + 24} 362 ${y}"/>`).join('')}</g>
<g stroke="#ffe0a6" stroke-width="5" fill="none" opacity=".55">${[241, 293, 345].map((y) => `<path d="M172 ${y + 4}Q212 ${y + 14} 246 ${y + 14}"/>`).join('')}</g>
<path d="M256 170V420" stroke="#3b2413" stroke-width="13"/><path d="M256 170V420" stroke="#ffe08a" stroke-width="5" stroke-dasharray="7 7"/></g>
<path d="M178 182Q172 118 256 112Q340 118 334 182Q256 218 178 182Z" fill="#d9581a"/>
<path d="M200 176Q202 138 256 134Q310 138 312 176Q256 200 200 176Z" fill="#0b1826"/>
<path d="M256 142Q284 158 272 178Q256 190 240 178Q230 162 246 156Q254 152 256 142Z" fill="#ffbf58"/>
<rect x="246" y="196" width="20" height="30" rx="7" fill="#ffe08a"/>
</svg>`
const b = await chromium.launch({ executablePath: process.env.CHROMIUM })
for (const [name, size] of [['touch', 180], ['192', 192], ['512', 512]]) {
  const p = await b.newPage({ viewport: { width: size, height: size } })
  await p.setContent(`<body style="margin:0"><style>svg{display:block;width:${size}px;height:${size}px}</style>${svg}`)
  await p.screenshot({ path: `public/icons/${name}.png` })
}
await b.close()
