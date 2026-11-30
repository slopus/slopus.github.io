import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { dataConnection, sparing } from './connection'
import { DEMO_TAKE, type DemoInterval, type DemoMovie } from './happyOneDemoMedia'
import { useRevealedControls } from './revealedControls'
import './happy-one-demo.css'


/** A take's focus intervals, written as one interval or a list of them. */
function intervals(focus: DemoInterval | readonly DemoInterval[] | undefined): readonly DemoInterval[] {
  if (focus === undefined) return []
  return typeof focus[0] === 'number' ? [focus as DemoInterval] : focus as readonly DemoInterval[]
}

/** Whether a movie has the data to show `time`. */
function loadedAt(video: HTMLVideoElement, time: number) {
  for (let index = 0; index < video.buffered.length; index++) {
    if (time >= video.buffered.start(index) && time <= video.buffered.end(index)) return true
  }
  return false
}

function Sources({ movie }: { movie: DemoMovie }) {
  return movie.sources.map(({ src, type, media }) => <source key={src} src={src} type={type} media={media} />)
}

/**
 * The movie's frame 0, under it: what the first screen shows until the movie has loaded and
 * plays over it on the same pixels. `sizes` is the widest the page draws it.
 */
function Still({ movie, sizes, priority = false }: { movie: DemoMovie, sizes: string, priority?: boolean }) {
  return (
    <picture className="one-demo-still">
      {movie.stills.map(({ media, widths }) => (
        <source key={widths[0].src} media={media} type="image/avif" srcSet={widths.map(({ src, width }) => `${src} ${width}w`).join(', ')} sizes={sizes} />
      ))}
      <img src={movie.poster} width={movie.width} height={movie.height} alt="" fetchPriority={priority ? 'high' : undefined} />
    </picture>
  )
}

/** The widest the page draws the window, the phone's screen, and its frame (happy-one-demo.css). */
const WINDOW_SIZES = '(max-width: 700px) calc(115vw - 10px), (max-width: 1206px) min(760px, 76vw - 24px), min(1100px, 65vw - 24px)'
const SCREEN_SIZES = '(max-width: 700px) 36vw, 260px'
const FRAME_SIZES = '(max-width: 700px) 42vw, 300px'
const FRAME = '/video/happy-one/device/iphone-16-pro-black'

/**
 * The recorded take (happyOneDemoMedia.ts) straight on the page: the Mac window on the page's
 * axis and the phone standing beside it, peeking in from the screen's edge where there is no
 * room. The window's movie is the clock. It loops muted while in view, without browser chrome
 * covering it; deliberate pointer/keyboard interaction reveals the ordinary native controls, and
 * reduced motion, save-data, a 2G connection, and blocked autoplay leave it paused on its still
 * with them. The first screen is the stills: the movies load only once the page has, while it
 * rests, and play over them from the same frame. A
 * phone movie on the same clock follows its play, pause, seek, and rate. The phone comes forward
 * for its part of the story, and drifts in as the page scrolls. `reach` is the line above the
 * demo the phone may grow up to when it comes forward on a phone. The link-preview card asks for
 * `picker`: the window's model list again, moved left over the empty chat (happy-one-preview.css).
 */
export function HappyOneDemo({ reach, picker = false }: { reach?: RefObject<HTMLElement | null>, picker?: boolean } = {}) {
  const take = DEMO_TAKE
  const figure = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const desktop = useRef<HTMLVideoElement>(null)
  const phone = useRef<HTMLVideoElement>(null)
  const device = useRef<HTMLDivElement>(null)
  const [error, setError] = useState(false)
  const [phoneFocused, setPhoneFocused] = useState(false)
  const { revealControls, videoProps } = useRevealedControls()

  useEffect(() => {
    const main = desktop.current!
    const companion = phone.current
    const follows = take.phone.kind === 'movie' && take.phone.follows
    // A failed load reports on the last <source> the browser tried, not on the video.
    const lastSource = main.querySelector<HTMLSourceElement>('source:last-of-type')!
    // Muted here, not as a prop: the prerendered markup cannot carry it, and hydration would
    // leave the movies unmuted, which blocks autoplay.
    main.muted = true
    if (companion) companion.muted = true
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
    const connection = dataConnection()
    let autoplay = !reducedMotion.matches && !sparing(connection)
    if (!autoplay) revealControls()
    let loaded = false
    let visible = false
    let disposed = false
    // Pausing for the viewport or a hidden tab resumes; a visitor's own pause stays paused.
    let holding = false
    let resume = false
    let focused = false

    const focus = () => {
      const now = intervals(take.phoneFocus).some(([from, to]) => main.currentTime >= from && main.currentTime < to)
      if (now !== focused) { focused = now; setPhoneFocused(now) }
    }
    // How long the phone's last seek took: a seek to catch up aims that far ahead of the window.
    let seekCost = 0
    let seekStarted = 0
    // The phone's rate over the window's: a little faster or slower steers out a small drift.
    let steer = 1
    const setRate = () => { if (companion && follows) companion.playbackRate = main.playbackRate * steer }
    const align = (force = false) => {
      if (!companion || !follows || companion.readyState < 1) return
      // A seek is left to finish: seeking again restarts it, and one slower than the time between
      // two timeupdates never finished, so the phone froze on its last frame (a 600ms stall did it
      // on a slow network, and software decoding a long GOP).
      if (companion.seeking && !force) return
      const behind = main.currentTime - companion.currentTime
      const target = Math.min(main.currentTime + (force || main.paused ? 0 : Math.min(seekCost, 1.5) * main.playbackRate), companion.duration || Infinity)
      // A catch-up seek goes only where the phone has loaded: on a slow network a seek past that
      // waited seconds for the data, restarted the download, and left the phone further behind.
      if (force || (Math.abs(behind) > 0.75 && loadedAt(companion, target))) {
        steer = 1
        setRate()
        seekStarted = performance.now()
        companion.currentTime = target
        return
      }
      const next = Math.abs(behind) < 0.03 ? 1 : 1 + Math.max(-0.2, Math.min(0.2, behind * 2))
      // Also when something else set the phone's rate, so the steer is never only on paper.
      const off = Math.abs(companion.playbackRate - main.playbackRate * steer) > 0.001
      if (Math.abs(next - steer) >= 0.02 || (next === 1 && steer !== 1) || off) { steer = next; setRate() }
    }
    const onCompanionSeeked = () => {
      if (seekStarted) seekCost = (performance.now() - seekStarted) / 1000
      seekStarted = 0
      follow()
    }
    const follow = () => {
      if (!companion) return
      if (main.paused || main.seeking || main.ended || main.readyState < 3) companion.pause()
      else if (companion.paused && companion.readyState >= 2) void companion.play().catch(() => undefined)
    }
    const play = () => {
      if (!loaded || !(autoplay || resume) || !visible || document.hidden) return
      resume = false
      void main.play().catch(() => {
        if (disposed) return
        autoplay = false
        revealControls()
      })
    }
    const hold = () => {
      if (main.paused) return
      holding = true
      main.pause()
    }
    // Once, while the page rests with the window playing: the header's frost swept down the
    // demo, invisibly (.one-demo-warm), so a cold browser builds its pipelines now.
    let warmed = false
    let warming: HTMLSpanElement | undefined
    const warm = () => {
      if (warmed || disposed) return
      warmed = true
      if (scrollY > 0 || typeof requestIdleCallback === 'undefined') return
      requestIdleCallback(() => {
        if (disposed || scrollY > 0) return
        warming = document.createElement('span')
        warming.className = 'one-demo-warm'
        warming.setAttribute('aria-hidden', 'true')
        warming.addEventListener('animationend', () => warming?.remove(), { once: true })
        stage.current!.append(warming)
        setTimeout(() => warming?.remove(), 1000)
      }, { timeout: 2000 })
    }
    const onPlaying = () => { follow(); warm() }
    // The phone's movie loads with the window's, once that plays.
    const loadCompanion = () => {
      if (!companion || companion.preload !== 'none') return
      companion.preload = 'auto'
      companion.load()
    }
    const onPlay = () => {
      loadCompanion()
      align(true)
      follow()
    }
    const onPause = () => {
      companion?.pause()
      if (holding) resume = true
      else autoplay = resume = false
      holding = false
    }
    // Looping seeks the window back to the start, which brings the phone along.
    const onSeeking = () => { companion?.pause(); align(true); focus() }
    const onRate = setRate
    // Also picks the phone back up if it stalled behind the window.
    const onTime = () => { focus(); align(); follow() }
    const onError = () => setError(true)
    const onVisibility = () => { if (document.hidden) hold(); else play() }
    const onMotion = () => {
      if (reducedMotion.matches || sparing(connection)) { autoplay = false; main.pause(); revealControls() }
    }
    // Both movies are preload="none" until the page has loaded and is idle, and then only if
    // they will play: play() loads the window's, and its play event the phone's. Paused on the
    // stills (reduced motion, Save-Data), nothing loads until the visitor presses play.
    let idle = 0
    const load = () => {
      if (disposed) return
      loaded = true
      play()
    }
    const rest = () => {
      idle = typeof requestIdleCallback === 'function' ? requestIdleCallback(load, { timeout: 2000 }) : window.setTimeout(load, 300)
    }
    if (document.readyState === 'complete') rest()
    else addEventListener('load', rest, { once: true })
    main.addEventListener('play', onPlay)
    main.addEventListener('playing', onPlaying)
    main.addEventListener('pause', onPause)
    main.addEventListener('waiting', follow)
    main.addEventListener('seeking', onSeeking)
    main.addEventListener('seeked', follow)
    main.addEventListener('ratechange', onRate)
    main.addEventListener('timeupdate', onTime)
    companion?.addEventListener('canplay', follow)
    companion?.addEventListener('seeked', onCompanionSeeked)
    lastSource.addEventListener('error', onError)
    document.addEventListener('visibilitychange', onVisibility)
    reducedMotion.addEventListener('change', onMotion)
    connection?.addEventListener('change', onMotion)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.25
      if (visible) play()
      else hold()
    }, { threshold: [0, 0.25] })
    observer.observe(figure.current!)
    return () => {
      disposed = true
      removeEventListener('load', rest)
      if (typeof cancelIdleCallback === 'function') cancelIdleCallback(idle)
      clearTimeout(idle)
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      reducedMotion.removeEventListener('change', onMotion)
      connection?.removeEventListener('change', onMotion)
      main.removeEventListener('play', onPlay)
      main.removeEventListener('playing', onPlaying)
      warming?.remove()
      main.removeEventListener('pause', onPause)
      main.removeEventListener('waiting', follow)
      main.removeEventListener('seeking', onSeeking)
      main.removeEventListener('seeked', follow)
      main.removeEventListener('ratechange', onRate)
      main.removeEventListener('timeupdate', onTime)
      companion?.removeEventListener('canplay', follow)
      companion?.removeEventListener('seeked', onCompanionSeeked)
      lastSource.removeEventListener('error', onError)
      main.pause()
      companion?.pause()
    }
  }, [])

  // Until it has a frame, a movie with controls showing draws a dark box: once they show, its
  // poster is the still the page already drew. Not before: a poster set at the start was the
  // hero still fetched a second time, on the first screen's network.
  const controls = videoProps.controls
  useEffect(() => {
    if (!controls) return
    const stops = [desktop.current, phone.current].map(video => {
      const still = video?.parentElement?.querySelector<HTMLImageElement>('.one-demo-still img')
      if (!video || !still) return () => {}
      const adopt = () => { if (still.currentSrc) video.poster = still.currentSrc }
      if (still.complete) adopt()
      else still.addEventListener('load', adopt, { once: true })
      return () => still.removeEventListener('load', adopt)
    })
    return () => stops.forEach(stop => stop())
  }, [controls])

  // How far the page has carried the stage from where it rests toward the top: 0 to 1.
  useEffect(() => {
    const node = stage.current!
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = ''
    const update = () => {
      frame = 0
      const rest = node.getBoundingClientRect().top + scrollY
      const progress = reducedMotion.matches ? 0 : Math.min(1, Math.max(0, scrollY / Math.max(rest, 1)))
      const value = progress.toFixed(3)
      if (value !== last) node.style.setProperty('--demo-scroll', last = value)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    reducedMotion.addEventListener('change', schedule)
    update()
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', schedule)
      removeEventListener('resize', schedule)
      reducedMotion.removeEventListener('change', schedule)
    }
  }, [])

  // How far the phone may grow from its bottom edge, forward, for its top to stay 8px under
  // `reach`: taller than the window. Phones use it (happy-one-demo.css); wider screens keep
  // 1.18×. Measured when the layout changes, never while scrolling.
  useEffect(() => {
    const line = reach?.current
    if (!line) return
    const node = stage.current!
    const parked = device.current!
    const update = () => {
      const top = line.getBoundingClientRect().bottom - node.getBoundingClientRect().top + 8
      const scale = (parked.offsetTop + parked.offsetHeight - top) / parked.offsetHeight
      node.style.setProperty('--phone-reach', Math.min(1.6, Math.max(1, scale)).toFixed(3))
    }
    update()
    const resize = new ResizeObserver(update)
    resize.observe(node)
    resize.observe(line)
    return () => {
      resize.disconnect()
      node.style.removeProperty('--phone-reach')
    }
  }, [reach])

  const { desktop: mac, phone: screen } = take
  const size = { '--desktop-w': mac.width, '--desktop-h': mac.height } as CSSProperties
  return (
    <figure ref={figure} className="one-demo">
      <div ref={stage} className="one-demo-stage" style={size} data-phone-focus={phoneFocused ? '' : undefined}>
        <div className="one-demo-window">
          <Still movie={mac} sizes={WINDOW_SIZES} priority />
          <video ref={desktop} width={mac.width} height={mac.height}
            {...videoProps} loop playsInline preload="none" aria-label={take.label}>
            <Sources movie={mac} />
          </video>
          {picker && <span className="one-social-picker" aria-hidden="true">
            <video width={mac.width} height={mac.height} muted playsInline preload="auto" tabIndex={-1}><Sources movie={mac} /></video>
          </span>}
        </div>
        {/* The take's label describes both screens. */}
        <div ref={device} className="one-demo-phone" aria-hidden="true">
          <span className="one-phone-screen">
            {screen.kind === 'movie'
              ? <>
                  <Still movie={screen} sizes={SCREEN_SIZES} />
                  <video ref={phone} width={screen.width} height={screen.height}
                    loop={!screen.follows} playsInline preload="none" tabIndex={-1}>
                    <Sources movie={screen} />
                  </video>
                </>
              : <img src={screen.src} width={screen.width} height={screen.height} alt="" />}
          </span>
          <img className="one-phone-frame" src={`${FRAME}-1406.webp`} srcSet={[480, 720, 1406].map(width => `${FRAME}-${width}.webp ${width}w`).join(', ')}
            sizes={FRAME_SIZES} width="1406" height="2822" alt="" />
        </div>
      </div>
      {error && <p className="one-demo-error" role="status">The demo couldn’t load. <a href={mac.sources.at(-1)!.src} target="_blank" rel="noopener">Open the video</a>.</p>}
    </figure>
  )
}
