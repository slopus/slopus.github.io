/**
 * The take the homepage hero plays: the recorded Mac window, and the phone beside it. To swap in
 * a new recording, change this file only. The window is the movie's own frame (bake the traffic
 * lights in), drawn at its aspect ratio. The phone screen fills the iPhone frame's 1206×2622
 * aperture and is cropped to it, so any iPhone screen recording fits.
 */

/** One encoding; the browser plays the first it can whose `media` matches the viewport. */
export type DemoSource = { src: string, type: string, media?: string }
/**
 * A movie, and its frame 0 as a still drawn under it until it plays: `poster` (WebP) for any
 * browser, and `stills`, AVIF encoded from each cut's own frame 0, natively and at half size,
 * under the same `media` as that cut. The browser takes the smallest sharp enough, and the movie
 * starts on the same pixels: each cut has its own aspect ratio to the pixel, so a still from
 * another cut would sit up to a device pixel off.
 */
export type DemoMovie = { kind: 'movie', width: number, height: number, poster: string, stills: readonly DemoStills[], sources: readonly DemoSource[] }
export type DemoStills = { media?: string, widths: readonly { src: string, width: number }[] }
export type DemoStill = { kind: 'still', width: number, height: number, src: string }

/** Seconds on the desktop's clock, from and to. */
export type DemoInterval = readonly [number, number]

export type DemoTake = {
  desktop: DemoMovie
  /**
   * The phone's screen: a still, or a movie. A movie on the desktop's clock (`follows: true`,
   * the two recorded together) plays, pauses, seeks, and loops with the window; otherwise it
   * loops on its own.
   */
  phone: (DemoMovie & { follows: boolean }) | DemoStill
  /** Seconds on the desktop's clock while the phone comes forward: one interval, or several. */
  phoneFocus?: DemoInterval | readonly DemoInterval[]
  /** What the take shows, for screen readers. */
  label: string
}

const TAKE = '/video/happy-one/genui-take3'
// Wider screens get 60fps: AV1, or H.264 for browsers without it (Macs before M3). The H.264 is
// level 5.1 with 5 reference frames, which hardware decoders take at 60fps. Phones get the 30fps
// cut, already sharper than their window.
const WIDE = '(min-width: 701px)'
const H264 = 'video/mp4; codecs="avc1.640033, mp4a.40.2"'
/** A cut's stills, natively and at half size: the 60fps cut's on wider screens, the 30fps cut's elsewhere. */
const stills = (name: string, wide: number, narrow: number): DemoStills[] => [
  { media: WIDE, widths: [wide / 2, wide].map(width => ({ src: `${TAKE}/poster/${name}-${width}.avif`, width })) },
  { widths: [narrow / 2, narrow].map(width => ({ src: `${TAKE}/poster/${name}-30-${width}.avif`, width })) },
]

/**
 * Gen UI take 3, "Checkout got slow": Kirill's desktop and Steve's phone, frame for frame on one
 * 60fps clock. Its last 0.6s dissolves into frame 0, so the loop has no seam.
 */
export const DEMO_TAKE: DemoTake = {
  desktop: {
    kind: 'movie', width: 2266, height: 1400, poster: `${TAKE}/desktop-poster.webp`,
    stills: stills('desktop', 2266, 1456),
    sources: [
      { src: `${TAKE}/desktop.webm`, type: 'video/webm; codecs="av01.0.12M.08, opus"', media: WIDE },
      { src: `${TAKE}/desktop.mp4`, type: H264, media: WIDE },
      { src: `${TAKE}/desktop-30.webm`, type: 'video/webm; codecs="av01.0.08M.08, opus"' },
      { src: `${TAKE}/desktop-30.mp4`, type: H264 },
    ],
  },
  phone: {
    kind: 'movie', follows: true, width: 804, height: 1748, poster: `${TAKE}/phone-poster.webp`,
    stills: stills('phone', 804, 604),
    sources: [
      { src: `${TAKE}/phone.webm`, type: 'video/webm; codecs="av01.0.09M.08"', media: WIDE },
      { src: `${TAKE}/phone.mp4`, type: 'video/mp4; codecs="avc1.640033"', media: WIDE },
      { src: `${TAKE}/phone-30.webm`, type: 'video/webm; codecs="av01.0.05M.08"' },
      { src: `${TAKE}/phone-30.mp4`, type: 'video/mp4; codecs="avc1.640033"' },
    ],
  },
  phoneFocus: [
    // Steve's part, phone-forward to the second phone-tuck: he opens the task, reads the card,
    // taps Fix the N+1 query, and is back on his sidebar.
    [1412 / 60, 1832 / 60],
    // The fixed card on both screens, from verified. The phone's 850ms tuck ends at 42.02s, in
    // the loop's dissolve, so the movie wraps to frame 0 with the phone beside the window.
    [2249 / 60, 2470 / 60],
  ],
  // The composed movie also brings the phone forward as the task arrives (9.37–12.58s); here it
  // stays beside the window then.
  label: 'Kirill picks Opus 5.5 from the open model menu and asks why checkout got slow after Friday’s release. The task appears in Steve’s sidebar on his phone. Opus answers with a native card: checkout p95 latency at 1.43 seconds, 1.7 times what it was, and 47 database queries per request where there were 3, from an N+1 query in loadLineItems(), with a chart of each release’s latency and buttons to fix it, revert the release, or show the diff. Steve opens the task on his phone and taps Fix the N+1 query. Opus hands the fix to a subtask, and a card on both screens shows checkout p95 fixed, back to 830ms and 3 queries a request, with the tests and the benchmark passing.',
}
