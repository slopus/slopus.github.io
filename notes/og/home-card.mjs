// The homepage's link preview: its card, public/og/happy-home-v31.png, and the video that plays
// in its place where a preview can (docs/og-video.md), public/video/happy-home-og.mp4. Both are
// one composition, 1200×630, drawn at 2x and scaled down once: the name, the hero's line, Free and
// open source and the platforms on the left, on the card's Grain Gradient (CARD_SURFACE in
// src/GrainGradient.tsx); on the right the hero's take, close up, each screen at its own moment so
// the two never show the same thing: Kirill's window once the fix is verified, the sidebar and the
// task's chat in text, the subtask's report and the Verified card, running off the card's top,
// right and bottom edges; and Steve's phone to the side just after he tapped Fix the N+1 query
// under the agent's chart. The card is the video's first frame. In the video the gradient drifts
// and comes back, and both screens play on for 3.8s: the agent says it is ready to open a PR on
// the window, the fix's subtask starts on the phone; the last half second dissolves into the
// first frame, so the loop has no seam.
//
//   PLAYWRIGHT=/path/to/playwright/index.mjs node notes/og/home-card.mjs /path/to/split
//
// `split` is the take's split exports, desktop.mp4 at twice the app's CSS px (2912×1800) and
// phone.mp4 at 1206×2622 (happy-desktop's .context/takes/<take>/composed/split/). Draws on the Mac's GPU
// (Metal). Needs ffmpeg with libx264.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const playwright = await import(process.env.PLAYWRIGHT ?? 'playwright')
const { chromium } = playwright.default ?? playwright
const root = path.resolve(import.meta.dirname, '../..')
const split = path.resolve(process.argv[2] ?? '')
const CARD = path.join(root, 'public/og/happy-home-v32.png')
const VIDEO = path.join(root, 'public/video/happy-home-og.mp4')

// Gen UI take 4. The window from 25.3s, just after verified (25.13s), to 29.1s, well before the
// take's own loop dissolve (32.82s); the phone from 16.9s, Steve's message in under the chart.
const DESKTOP_START = 25.3, PHONE_START = 16.9, SECONDS = 3.8, FPS = 30, DISSOLVE = .5
const FRAMES = Math.round(SECONDS * FPS)
// The window's left edge, from under Steve's message to its foot, in the app's CSS px, drawn at
// ZOOM: it runs off the card's top, right and bottom edges.
const DESKTOP = { x: 0, y: 155, width: 1060, height: 745 }
const ZOOM = .85
// The gradient drifts out and back over the loop, at most about the phone apps' own speed: a
// preview has seconds to show it moves.
const REACH = 1.5
const elapsed = frame => REACH * (1 - Math.cos(2 * Math.PI * frame / FRAMES)) / 2
const LIGHT = ['#f4f2ff', '#818cf8', '#c4b5fd', '#93c5fd', '#a78bfa']
const STARS = /compact: '([^']+)'/.exec(fs.readFileSync(path.join(root, 'src/happyOneGithubStars.ts'), 'utf8'))[1]
// The hero's line on three lines: All-in-one workspace / for you, your agents, / and your team.
const LINE = /HAPPY_TAGLINE = '([^']+)'/.exec(fs.readFileSync(path.join(root, 'src/products.ts'), 'utf8'))[1]
  .replace(' for ', '<br>for ').replace(', and ', ',<br>and ')

const source = fs.readFileSync(path.join(root, 'src/grainGradientShader.ts'), 'utf8')
const shader = source.slice(source.indexOf('`', source.indexOf('grainGradientFragmentShader =')) + 1, source.lastIndexOf('`'))
const fonts = fs.readFileSync(path.join(root, 'src/fonts.css'), 'utf8')
const github = /<path d="([^"]+)"/.exec(fs.readFileSync(path.join(root, 'src/SiteChrome.tsx'), 'utf8'))[1]

const work = fs.mkdtempSync(path.join(process.env.TMPDIR ?? os.tmpdir(), 'home-card-'))
const ffmpeg = args => {
  const done = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })
  if (done.status !== 0) throw new Error(`ffmpeg ${args.join(' ')}`)
}
// The take's frames for the loop, the desktop cut to DESKTOP at 2x, the phone at half its size.
ffmpeg(['-ss', `${DESKTOP_START}`, '-t', `${SECONDS}`, '-i', path.join(split, 'desktop.mp4'),
  '-vf', `fps=${FPS},crop=${DESKTOP.width * 2}:${DESKTOP.height * 2}:${DESKTOP.x * 2}:${DESKTOP.y * 2}`, '-frames:v', `${FRAMES}`, path.join(work, 'd-%04d.png')])
ffmpeg(['-ss', `${PHONE_START}`, '-t', `${SECONDS}`, '-i', path.join(split, 'phone.mp4'),
  '-vf', `fps=${FPS},scale=804:1748:flags=lanczos`, '-frames:v', `${FRAMES}`, path.join(work, 'p-%04d.png')])

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${fonts}
* { box-sizing: border-box; }
html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: ${LIGHT[0]}; }
body { position: relative; color: #14112e; font-family: 'IBM Plex Sans', sans-serif; -webkit-font-smoothing: antialiased; }
canvas { position: absolute; inset: 0; width: 1200px; height: 630px; }
.copy { position: absolute; left: 52px; top: 50%; translate: 0 -50%; width: 320px; display: flex; flex-direction: column; gap: 16px; }
h1 { margin: 0 0 2px; font-size: 84px; font-weight: 700; line-height: 1; letter-spacing: -.035em; }
.line { margin: 0; font-size: 26px; font-weight: 600; line-height: 33px; letter-spacing: -.01em; }
.note { margin: 6px 0 0; display: flex; align-items: center; gap: 10px; font-size: 19px; line-height: 25px; color: #14112ede; }
.note svg { width: 19px; height: 19px; }
.platforms { margin: 0; white-space: nowrap; font-size: 14px; line-height: 22px; color: #14112ebf; letter-spacing: .01em; }
.panel, .phone { position: absolute; }
.panel { left: 384px; top: -22px; width: ${DESKTOP.width * ZOOM}px; height: ${DESKTOP.height * ZOOM}px; overflow: hidden; border-radius: 12px; background: #212121;
  box-shadow: 0 0 0 1px #00000033, 0 40px 80px -30px #14112e80, 0 14px 32px -16px #14112e59; }
.panel img { position: absolute; inset: 0; width: 100%; height: 100%; }
.phone { left: 968px; top: 52px; width: 252px; aspect-ratio: 1406 / 2822; filter: drop-shadow(0 24px 36px #14112e66) drop-shadow(0 6px 10px #14112e33); }
.screen { position: absolute; left: 7.254623%; top: 3.543586%; width: 85.775249%; height: 92.912828%; overflow: hidden; background: #000;
  mask: url('/video/happy-one/device/phone-mask-603.webp') center / 100% 100% no-repeat; }
.screen img { position: absolute; inset: 0; width: 100%; height: 100%; }
.frame { position: absolute; inset: 0; width: 100%; }
.first { opacity: 0; }
</style></head><body>
<canvas width="2400" height="1260"></canvas>
<div class="copy">
  <h1>Happy</h1>
  <p class="line">${LINE}</p>
  <p class="note">Free and open source <svg viewBox="0 0 16 16" fill="currentColor"><path d="${github}"/></svg>${STARS}</p>
  <p class="platforms">macOS · Windows · Linux · iOS · Android</p>
</div>
<div class="panel"><img class="now"><img class="first"></div>
<div class="phone"><span class="screen"><img class="now"><img class="first"></span><img class="frame" src="/video/happy-one/device/iphone-16-pro-black-1406.webp"></div>
</body></html>`

const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })
await page.route('http://card.local/**', async route => {
  const url = new URL(route.request().url())
  if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: html })
  const file = url.pathname.startsWith('/take/') ? path.join(work, path.basename(url.pathname)) : path.join(root, 'public', url.pathname)
  return route.fulfill({ path: file })
})
await page.goto('http://card.local/')
await page.evaluate(() => document.fonts.ready)
await page.evaluate(([shader, palette]) => {
  const canvas = document.querySelector('canvas')
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true })
  const compile = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s }
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 a_position; void main() { gl_Position = vec4(a_position, 0., 1.); }'))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, shader))
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'a_position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  const rgb = hex => [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
  // CARD_SURFACE, the whole card one piece at 2x, every row at the same time.
  const uniforms = {
    u_resolution: [2400, 1260], u_origin: [0, 0], u_ratio: [2], u_zone: [1e6, 1, 1e6, 1], u_width: [1200], u_height: [630], u_pass: [0],
    u_sides: [1, .2, 1, .2], u_ends: [160, 80, 180, 80], u_corners: [300, 460, 460, 360], u_shape: [0, 700],
    u_colorBack: rgb(palette[0]), u_color0: rgb(palette[1]), u_color1: rgb(palette[2]), u_color2: rgb(palette[3]), u_color3: rgb(palette[4]),
  }
  for (const [name, value] of Object.entries(uniforms)) gl[`uniform${value.length}fv`](gl.getUniformLocation(program, name), value)
  const time = gl.getUniformLocation(program, 'u_time')
  window.paint = seconds => { gl.viewport(0, 0, 2400, 1260); gl.uniform1f(time, seconds); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish() }
}, [shader, LIGHT])

const name = (kind, frame) => `/take/${kind}-${String(frame + 1).padStart(4, '0')}.png`
const show = (frame, fade) => page.evaluate(async ([desktop, phone, desktop0, phone0, fade, seconds]) => {
  window.paint(seconds)
  const set = async (image, src) => { if (image.getAttribute('src') !== src) { image.src = src; await image.decode() } }
  await Promise.all([set(document.querySelector('.panel .now'), desktop), set(document.querySelector('.screen .now'), phone),
    set(document.querySelector('.panel .first'), desktop0), set(document.querySelector('.screen .first'), phone0)])
  for (const image of document.querySelectorAll('.first')) image.style.opacity = fade
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
}, [name('d', frame), name('p', frame), name('d', 0), name('p', 0), fade, elapsed(frame)])

// The card: frame 0, at 2x, scaled down once.
await show(0, 0)
const still = path.join(work, 'card-2x.png')
await page.screenshot({ path: still })
ffmpeg(['-i', still, '-vf', 'scale=1200:630:flags=lanczos', CARD])

// The video: every frame at 2x, scaled down once, the last half second dissolving into frame 0.
const encoder = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', `${FPS}`, '-c:v', 'png', '-i', '-',
  '-vf', 'scale=1200:630:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'grain', '-crf', process.env.CRF ?? '20',
  '-profile:v', 'high', '-movflags', '+faststart', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1',
  '-an', VIDEO], { stdio: ['pipe', 'inherit', 'inherit'] })
const finished = new Promise((resolve, reject) => encoder.on('exit', code => code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}`))))
const fadeFrames = Math.round(DISSOLVE * FPS)
for (let frame = 0; frame < FRAMES; frame++) {
  const into = frame - (FRAMES - fadeFrames)
  await show(frame, into < 0 ? 0 : (into + 1) / (fadeFrames + 1))
  if (!encoder.stdin.write(await page.screenshot())) await new Promise(resolve => encoder.stdin.once('drain', resolve))
}
encoder.stdin.end()
await finished
await browser.close()
fs.rmSync(work, { recursive: true, force: true })
console.log(path.relative(root, CARD), fs.statSync(CARD).size, path.relative(root, VIDEO), fs.statSync(VIDEO).size)
