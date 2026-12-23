// Build the preview from actual frames, with no paint-overs or replacement skies.
// `node scripts/fleet/streets.mjs --film` writes the shot index and source frames.
import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { logo } from '../../src/icons.ts'

const folder = process.env.OUT || '.cache/road/take'
const { errors, stats } = JSON.parse(readFileSync(folder + '/report.json', 'utf8'))
assert.deepEqual(errors, [])
function frame(shot, offset) {
  const entry = stats.find(r => r.shot === shot)
  assert.ok(entry && offset >= 0 && offset < entry.frames, 'No frame for ' + shot)
  return folder + '/f' + String(entry.frame + offset).padStart(5, '0') + '.jpg'
}

const groups = [
  [
    ['glovo', 8, 'Glovo', 'Bicycle'],
    ['g63', 13, 'Mercedes-AMG', 'G 63'],
    ['wolt', 30, 'Wolt', 'Scooter'],
  ],
  [
    ['niva', 7, 'Lada', 'Niva 1600'],
    ['bug', 44, 'Volkswagen', 'Beetle 1200'],
    ['stojadin', 6, 'Zastava', '101'],
  ],
  [
    ['q3', 43, 'Audi', 'Q3'],
    ['golf', 34, 'Volkswagen', 'Golf II GTI'],
    ['yaris', 26, 'Toyota', 'Yaris'],
  ],
].flat()
mkdirSync('artifacts', { recursive: true })
const stills = [frame('glovo', 8), frame('wolt', 32)].map((input, i) => ({ input, left: 0, top: i * 1087 }))
await sharp({ create: { width: 1920, height: 2167, channels: 3, background: '#141618' } })
  .composite(stills)
  .jpeg({ quality: 96, chromaSubsampling: '4:4:4' })
  .toFile('artifacts/Zuta-Smena-Deliveries.jpg')
const data = (file, mime = 'font/woff2') => 'data:' + mime + ';base64,' + readFileSync(file).toString('base64')
const fonts = ['latin', 'latin-ext']
  .map(part => {
    const resource = name => data(fileURLToPath(new URL('../../node_modules/' + name, import.meta.url)))
    const range = part === 'latin-ext' ? 'U+0100-024F' : 'U+0000-00FF'
    return `
 @font-face {font-family:Barlow;font-weight:800;font-style:italic;src:url(${resource('@fontsource/barlow-condensed/files/barlow-condensed-' + part + '-800-italic.woff2')});unicode-range:${range}}
 @font-face {font-family:Manrope;font-weight:200 800;src:url(${resource('@fontsource-variable/manrope/files/manrope-' + part + '-wght-normal.woff2')});unicode-range:${range}}`
  })
  .join('\n')
const items = groups
  .map(
    ([shot, offset, make, model], i) => `
<figure>
<img src="${data(frame(shot, offset), 'image/jpeg')}">
<figcaption><b>0${i + 1}</b><strong>${make} <em>${model}</em></strong></figcaption>
</figure>`
  )
  .join('\n')
const html = `<!DOCTYPE html><meta charset="utf-8"><style>
${fonts}
*{box-sizing:border-box;margin:0}
body{font:700 22px/1 Manrope;color:#fcf8ee;background:#101417;width:2400px;padding:0 44px}
header,footer,figcaption,.wordmark{display:flex;align-items:center}
header,footer{justify-content:space-between}
header{height:143px}
.wordmark{font:italic 800 83px/1 Barlow;letter-spacing:-.02em}
.wordmark svg{width:95px;margin-right:20px}
i,svg,b{color:#ffc529}
header div{font:800 27px Manrope;letter-spacing:.24em}
main{display:grid;grid-template-columns:repeat(3,760px);gap:16px}
figure{background:#1d2327}
img{display:block;width:760px;height:428px;object-fit:cover}
figcaption{height:78px;padding:0 27px;gap:21px}
b{font-variant-numeric:tabular-nums;font-weight:800;letter-spacing:.07em;font-size:21px;line-height:30px;border-right:2px solid #575b5e;padding-right:21px}
strong{font-size:30px;font-weight:800;letter-spacing:-.012em}
em{font-style:normal;color:#c1c7cd;font-weight:600}
footer{height:88px;color:#adb3b6;font-size:20px;font-weight:650}
section{display:flex;align-items:center;gap:24px}
section::before{content:"";height:16px;width:96px;background:repeating-conic-gradient(#ffc529 0% 25%,transparent 25% 50%) 50% /16px 16px;transform:skew(-14deg)}
</style><header>${logo}<div>BELGRADE &nbsp;/&nbsp; STREET TRAFFIC</div></header>
<main>${items}</main>
<footer><section>Bulevar kralja Aleksandra &nbsp;·&nbsp; Bulevar Nikole Tesle</section><span>In-game captures &nbsp;&nbsp; / &nbsp;&nbsp; Map © OpenStreetMap contributors</span></footer>`
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 2400, height: 1750 }, deviceScaleFactor: 1 })
  await page.setContent(html)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(i => i.decode()))
  })
  const png = await page.screenshot({ fullPage: true })
  await sharp(png).jpeg({ quality: 96, chromaSubsampling: '4:4:4' }).toFile('artifacts/Zuta-Smena-Fleet.jpg')
} finally {
  await browser.close()
}
