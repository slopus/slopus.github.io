// Renders the recorded corners of the Grain Gradient (GrainCorner in src/GrainGradient.tsx) with
// the page's own shader to public/video/grain/. For phones, frame by frame, in two sizes (2x and
// 3x): a looping H.264 movie per corner, colour scheme and size, and its frame 0 as a 4:4:4 AVIF.
// Wider than a phone, the still that stands wherever the shader is not drawn
// (src/grain-gradient.css): frame 0 alone, as AVIF for 1x and 2x screens.
// Needs ffmpeg with libx264 and libaom, and Playwright:
//   PLAYWRIGHT=/path/to/playwright/index.mjs node notes/grain/render-corners.mjs [top-right-light-3x top-right-wide-light ...]
// With no names it renders all sixteen files' sources. It draws on the Mac's GPU (Metal); SWIFTSHADER=1 draws in
// software instead, at seconds a frame.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const playwright = await import(process.env.PLAYWRIGHT ?? 'playwright')
const { chromium } = playwright.default ?? playwright
const root = path.resolve(import.meta.dirname, '../..')
const out = process.env.OUT ?? path.join(root, 'public/video/grain')
const source = fs.readFileSync(path.join(root, 'src/grainGradientShader.ts'), 'utf8')
const shader = source.slice(source.indexOf('`', source.indexOf('grainGradientFragmentShader =')) + 1, source.lastIndexOf('`'))

// Each phone corner is a square of SIZE CSS px (HOME_SURFACE.phone), recorded at 2 and 3 device px
// each: 1024 and 1536 px, one recorded pixel to a screen pixel on 2x and 3x phones. The blobs'
// radii are the ones the phone surface had, and the page is wide and tall enough that each corner
// is alone in its half.
const SIZE = 512, RATIOS = [2, 3], PAGE = { width: 1400, height: 2048 }
const CORNERS = { 'top-right': [0, 270, 0, 0], 'bottom-left': [0, 0, 300, 0] }
// Wider than a phone: the homepage's own corners (HOME_SURFACE.wide.corners and .tall), each alone
// on the page of a 1512×859 window, in a box 1.8 radii across (WIDE_SQUARE) and its blob's `tall`
// times as high, which holds all its grain.
const ROUND = [1, 1, 1, 1]
const WIDE = { page: { width: 1502, height: 3498 }, corners: { 'top-right': [0, 580, 0, 0], 'bottom-left': [0, 0, 500, 0] }, tall: { 'top-right': ROUND, 'bottom-left': [1, 1, 2.2, 1] }, square: 1.8 }
const PALETTES = {
  light: ['#f4f2ff', '#818cf8', '#c4b5fd', '#93c5fd', '#a78bfa'],
  dark: ['#06050f', '#4338ca', '#7c3aed', '#1d4ed8', '#2a00ff'],
}
// 15s at 24 fps. The field moves on from the page's still, frame 0, and back, easing at both ends,
// up to REACH shader seconds: at most REACH × π / 15 ≈ 0.199 shader seconds a second, the live
// shader's GRAIN_SPEED (0.2), and a loop with no seam. The grain itself never moves.
const FPS = 24
const FRAMES = 15 * FPS
const REACH = .95
const only = process.argv.slice(2)
const elapsed = frame => REACH * (1 - Math.cos(2 * Math.PI * frame / FRAMES)) / 2
const TAGS = ['-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1']
// The grain is per pixel and stands still while the colour moves under it: -tune grain keeps it
// from turning into blocks, and a keyframe every 4s lets a phone that drops frames find its place.
// HEVC (libx265, CRF 22-26) scored the same against the render for more bytes: what is lost is the
// grain's colour, in 4:2:0, which every codec a phone decodes shares. CRF 30 keeps SSIM 0.986 of the
// 3x render at a third of CRF 20's bytes (0.997). A small movie of the colour alone under a still
// grain layer was half the bytes again at the same SSIM, but a page can lay grain over a movie only
// with mix-blend-mode, a blended layer every frame, and the grain cuts the bands' moving edges,
// which a still layer cannot follow (5% of pixels off by more than 8 at the loop's far end).
const H264 = ['-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'grain', '-crf', '30', '-pix_fmt', 'yuv420p', '-g', `${4 * FPS}`, '-movflags', '+faststart']

// CHROMIUM names another browser binary, such as Playwright's headless shell on a Linux without a display.
const browser = await chromium.launch(process.env.SWIFTSHADER
  ? { executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
  : { channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
await page.evaluate(shader => {
  const canvas = document.createElement('canvas')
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
  // One pass (u_pass 0): grain and colour together, as the page draws a frame it draws once.
  window.draw = (width, height, uniforms) => {
    Object.assign(canvas, { width, height })
    gl.viewport(0, 0, width, height)
    const pixels = new Uint8Array(width * height * 4)
    for (const [name, value] of Object.entries({ u_pass: [0], ...uniforms })) gl[`uniform${value.length}fv`](gl.getUniformLocation(program, name), value)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    let text = ''
    for (let i = 0; i < pixels.length; i += 0x8000) text += String.fromCharCode(...pixels.subarray(i, i + 0x8000))
    return btoa(text)
  }
}, shader)

const rgb = hex => [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
const run = (args, input) => new Promise((resolve, reject) => {
  const child = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: [input ? 'pipe' : 'ignore', 'inherit', 'inherit'] })
  child.on('exit', code => code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}`)))
  if (input) input(child.stdin)
})
// One frame of a corner alone on a page, in a `box` of CSS px at `ratio` device px each.
const draw = async (corner, corners, tall, sheet, box, ratio, palette, time) => Buffer.from(await page.evaluate(([width, height, uniforms]) => window.draw(width, height, uniforms), [box.width * ratio, box.height * ratio, {
  u_resolution: [box.width * ratio, box.height * ratio], u_origin: corner === 'top-right' ? [(sheet.width - box.width) * ratio, 0] : [0, (sheet.height - box.height) * ratio],
  u_ratio: [ratio], u_time: [time], u_zone: [1e6, 1, 1e6, 1], u_width: [sheet.width], u_height: [sheet.height], u_sides: [0, 0, 0, 0], u_ends: [0, 0, 0, 0],
  u_corners: corners, u_tall: tall, u_shape: [175, 700], u_colorBack: rgb(palette[0]), u_color0: rgb(palette[1]), u_color1: rgb(palette[2]),
  u_color2: rgb(palette[3]), u_color3: rgb(palette[4]),
}]), 'base64')
// WebGL reads its pixels bottom row first.
const raw = (width, height = width) => ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', `${FPS}`, '-i', '-']
const FLIP = ['-vf', 'vflip']
const size = file => fs.statSync(path.join(out, file)).size
fs.mkdirSync(out, { recursive: true })
for (const [corner, corners] of Object.entries(CORNERS)) {
  for (const [scheme, palette] of Object.entries(PALETTES)) {
    const wide = `${corner}-wide-${scheme}`
    // At 2x a pixel is half the size, and takes a coarser quantizer: twice the bytes, not four times.
    if (!only.length || only.includes(wide)) for (const [ratio, suffix, crf] of [[1, '', 34], [2, '-2x', 42]]) {
      const across = WIDE.square * Math.max(...WIDE.corners[corner])
      const box = { width: across, height: Math.round(across * Math.max(...WIDE.tall[corner])) }
      const pixels = await draw(corner, WIDE.corners[corner], WIDE.tall[corner], WIDE.page, box, ratio, palette, 0)
      await run([...raw(box.width * ratio, box.height * ratio), ...FLIP, '-frames:v', '1', '-c:v', 'libaom-av1', '-still-picture', '1', '-crf', `${crf}`, '-cpu-used', '2', '-pix_fmt', 'yuv420p', ...TAGS,
        path.join(out, `${wide}${suffix}.avif`)], stdin => stdin.end(pixels))
      console.log(`${wide}${suffix}`, size(`${wide}${suffix}.avif`))
    }
    for (const ratio of RATIOS) {
      const name = `${corner}-${scheme}-${ratio}x`
      if (only.length && !only.includes(name)) continue
      await run([...raw(SIZE * ratio), ...FLIP, ...TAGS, ...H264, '-an', path.join(out, `${name}.mp4`)], async stdin => {
        // LIMIT stops early, to try settings on a few seconds.
        for (let frame = 0; frame < Math.min(FRAMES, Number(process.env.LIMIT ?? FRAMES)); frame++) {
          if (!stdin.write(await draw(corner, corners, ROUND, PAGE, { width: SIZE, height: SIZE }, ratio, palette, elapsed(frame)))) await new Promise(resolve => stdin.once('drain', resolve))
        }
        stdin.end()
      })
      // Frame 0 from the movie's own YUV, with its tags, so the browser converts the still and the
      // movie the same way and the movie starts on its pixels. 4:2:0 like the movie: 4:4:4 had no
      // colour to keep that the movie's frame had not already lost, and was three times the bytes
      // of the phone's largest paint. CRF 42 keeps the 3x near 25 KB (SSIM 0.93-0.95 of the movie's
      // frame, the finest grain smoothed), and the phone's LCP at its first paint under Lighthouse's
      // throttling: CRF 38's 36 KB painted it 0.2s later, CRF 40's 0.05s later.
      await run(['-i', path.join(out, `${name}.mp4`), '-frames:v', '1', '-c:v', 'libaom-av1', '-still-picture', '1', '-crf', '42', '-cpu-used', '2', '-pix_fmt', 'yuv420p',
        ...TAGS, path.join(out, `${name}.avif`)])
      console.log(name, size(`${name}.mp4`), size(`${name}.avif`))
    }
  }
}
await browser.close()
