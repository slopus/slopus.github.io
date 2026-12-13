import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from 'react'
import { track } from './analytics'
import { DownloadOptions, type DownloadOptionsProps } from './DownloadOptions'
import { HAPPY_DISCORD } from './products'
import { KIRILL, STEVE } from './Team'

/** The live demo's Cal.com event: 30 minutes with one of us, asking for a phone number. */
export const DEMO_CAL_LINK = 'bra1ndump/30min'
const CAL_ORIGIN = 'https://app.cal.com'
const CAL_PAGE = `https://cal.com/${DEMO_CAL_LINK}`
const CAL_NAMESPACE = 'demo'

type CalApi = ((...args: unknown[]) => void) & { q?: unknown[]; ns?: Record<string, CalApi>; loaded?: boolean }
declare global {
  interface Window { Cal?: CalApi }
}

/**
 * Cal.com's embed loader, as their snippet has it: a queue embed.js drains once it is in. Their
 * snippet runs with the page; here the script is asked for on the first call, so nothing of
 * Cal.com's loads until a visitor reaches for the demo button.
 */
function cal(): CalApi {
  if (!window.Cal) {
    const loader: CalApi = function (...args: unknown[]) {
      if (!loader.loaded) {
        loader.ns = {}
        loader.q = loader.q ?? []
        document.head.appendChild(document.createElement('script')).src = `${CAL_ORIGIN}/embed/embed.js`
        loader.loaded = true
      }
      const [action, namespace] = args
      if (action === 'init' && typeof namespace === 'string') {
        const api: CalApi = (...queued: unknown[]) => { api.q!.push(queued) }
        api.q = []
        loader.ns![namespace] ??= api
        loader.ns![namespace].q!.push(args)
        loader.q!.push(['initNamespace', namespace])
        return
      }
      loader.q!.push(args)
    }
    window.Cal = loader
  }
  return window.Cal
}

/** The meme on the page when the calendar was last opened: a booking is counted under it. */
let demoMeme = ''

/** Cal.com's booking page has loaded (prerendered, hidden): opening the modal now shows it at once. */
let demoReady = false
/** Clicks waiting for the booking page to load, each opening the modal when it has. */
const demoWaiting = new Set<() => void>()

/**
 * The demo's own Cal.com embed, set up once: their pop-up, the booking page in Cal.com's modal over
 * ours ("Pop up via element click" in their embed instructions), prerendered hidden so a click shows
 * it at once. Asking for it starts loading embed.js and the booking page; a booking made in the
 * modal is counted, and so is a link Cal.com cannot load.
 */
function demoEmbed(): CalApi {
  const api = cal()
  if (!api.ns?.[CAL_NAMESPACE]) {
    api('init', CAL_NAMESPACE, { origin: CAL_ORIGIN })
    const embed = api.ns![CAL_NAMESPACE]
    embed('ui', { hideEventTypeDetails: false, layout: 'month_view' })
    embed('on', { action: 'linkReady', callback: () => {
      demoReady = true
      for (const open of demoWaiting) open()
      demoWaiting.clear()
    } })
    embed('on', { action: 'bookingSuccessfulV2', callback: () => track('demo_booked', { meme: demoMeme }) })
    embed('on', { action: 'linkFailed', callback: () => track('demo_failed', {}) })
    embed('preload', { calLink: DEMO_CAL_LINK, type: 'modal', options: { prerenderIframe: true } })
  }
  return api.ns![CAL_NAMESPACE]
}

/** Opens Cal.com's modal: the prerendered booking page when it has loaded, otherwise with their loader. */
function demoOpen() {
  // Cal.com follows a page's color-scheme only when it is light or dark alone, and ours is both. Told
  // the scheme showing, the booking page matches it, and the browser draws no opaque canvas behind
  // it: in dark mode a white strip showed under the calendar.
  const scheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  demoEmbed()('modal', { calLink: DEMO_CAL_LINK, config: { layout: 'month_view', 'ui.color-scheme': scheme } })
}

/** How long a click waits for the booking page before opening the modal with Cal.com's loader. */
const DEMO_WAIT_MS = 6000

type Caption = {
  text: string
  /** Its box on the picture, in percent of it; the text is centred in it. */
  left: number; top: number; width: number
  /** Its size, in percent of the picture's width. */
  size: number
  /** Black on the picture's own white; otherwise white with a dark edge. */
  ink?: 'black'
  /** Degrees, for a label on the tilted paper. */
  turn?: number
}
type Meme = {
  name: string; file: string; width: number; height: number; alt: string; captions: readonly Caption[]
  /** What the demo button says while this meme shows: the meme's own punchline, Kirill's wording. */
  button: string
}

/**
 * The memes the page ends on: well-known formats (never generated pictures), with our labels as text
 * over them. A visit opens on one at random and a click shows the next. The first is what the
 * served page has; `show` is its width on the page.
 */
const MEMES: readonly (Meme & { show: string })[] = [
  {
    name: 'boyfriend', file: '/img/happy-one/cta/boyfriend.webp', width: 1120, height: 747, show: '35rem',
    button: 'Fine, show me the walkthrough',
    alt: 'The distracted boyfriend meme. You turn to look at “just asking your Happy agent to set itself up”, while we are left behind, trying to give you a live demo.',
    captions: [
      { text: 'just asking your Happy agent to set itself up', left: 9, top: 63, width: 38, size: 3.5 },
      { text: 'you', left: 50, top: 50, width: 22, size: 4.4 },
      { text: 'us, trying to give you a live demo', left: 72.5, top: 53, width: 22, size: 3.1 },
    ],
  },
  {
    name: 'cat', file: '/img/happy-one/cta/cat.webp', width: 680, height: 438, show: '35rem',
    button: 'Get the easy version: a walkthrough',
    alt: 'The woman yelling at a cat meme. She shouts “You said setup was easy”; the cat at the dinner table answers “I said easyish”.',
    captions: [
      { text: 'YOU SAID SETUP WAS EASY', left: 3, top: 3, width: 44, size: 5.2, ink: 'black' },
      { text: 'I said easyish', left: 53, top: 6.5, width: 44, size: 5.2, ink: 'black' },
    ],
  },
  {
    name: 'buttons', file: '/img/happy-one/cta/buttons.webp', width: 600, height: 908, show: '21rem',
    button: 'You know what I want you to press',
    alt: 'The two buttons meme. One button says “Get Happy”, the other “Book a live walkthrough”; you, right now, sweat over which to press.',
    captions: [
      { text: 'Get Happy', left: 11.5, top: 11.8, width: 26, size: 4.2, ink: 'black', turn: -10 },
      { text: 'Book a live walkthrough', left: 45, top: 7.9, width: 25, size: 3.5, ink: 'black', turn: -9 },
      { text: 'you, right now', left: 10, top: 87, width: 80, size: 7 },
    ],
  },
]

/** This visit's first meme: any of them, the same one until the page is loaded again. */
let chosen: number | undefined
const pickMeme = () => chosen ??= Math.floor(Math.random() * MEMES.length)
const noSubscription = () => () => {}

// Simple Icons (CC0 1.0); the marks belong to their owners. See /img/happy-one/icons/CREDITS.txt.
const X_MARK = 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z'
const DISCORD_MARK = 'M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z'

function Mark({ path }: { path: string }) {
  return <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d={path} /></svg>
}

/**
 * The homepage's close, in one fixed layout: "Get Happy" over the downloads as the hero has them,
 * less Homebrew; then "or" between two hairlines, "Book a live walkthrough with us", a meme (a click swaps it for the next),
 * the button whose words go with the meme, which opens Cal.com's booking modal over the page
 * (without scripts, and in a new tab, a plain link to Cal.com), and where else to find us.
 */
export function ClosingCta({ macArchitecture, onMacArchitectureChange }: Pick<DownloadOptionsProps, 'macArchitecture' | 'onMacArchitectureChange'>) {
  const section = useRef<HTMLElement>(null)
  const frame = useRef<HTMLButtonElement>(null)
  /** The memes that have been on screen this visit. */
  const seen = useRef(new Set<string>())
  // Picked after hydration: the picture is lazy and far below the first screen, so the served one is not fetched first.
  const first = useSyncExternalStore(noSubscription, pickMeme, () => 0)
  const [steps, setSteps] = useState(0)
  /** Clicked before the booking page had loaded: the button spins until it has. */
  const [booking, setBooking] = useState(false)
  const meme = MEMES[(first + steps) % MEMES.length]
  const next = MEMES[(first + steps + 1) % MEMES.length]

  // How many visits get this far, and which meme they open on: once, when a third of the section is on screen.
  useEffect(() => {
    const element = section.current
    if (!element || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      track('closing_view', { meme: MEMES[pickMeme()].name })
    }, { threshold: .33 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Each meme a visit actually sees, once, when half of it is on screen: `order` 1 is the one the visit opened on.
  useEffect(() => {
    const element = frame.current
    if (!element || typeof IntersectionObserver === 'undefined' || seen.current.has(meme.name)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      seen.current.add(meme.name)
      track('meme_view', { meme: meme.name, order: steps + 1 })
    }, { threshold: .5 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [meme.name, steps])

  // Kirill wants the booking page ready before anyone clicks: it loads once the page has, while
  // the browser is idle, and not on Save-Data or 2G, where it waits for a visitor to reach for the button.
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    if (connection?.saveData || /2g/.test(connection?.effectiveType ?? '')) return
    let idle: number | undefined
    const start = () => { idle = (window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 1000)))(() => { demoEmbed() }) }
    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })
    return () => {
      window.removeEventListener('load', start)
      if (idle !== undefined) (window.cancelIdleCallback ?? window.clearTimeout)(idle)
    }
  }, [])

  /** A visitor reaching for the button: Cal.com's booking page starts loading, if it has not yet. */
  const reach = () => { demoEmbed() }
  const book = (event: MouseEvent<HTMLAnchorElement>) => {
    // A new tab or window gets Cal.com's own page.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    demoMeme = meme.name
    track('demo_open', { meme: meme.name, meme_seen: seen.current.has(meme.name) })
    demoEmbed()
    if (demoReady) return demoOpen()
    if (booking) return
    // Not loaded yet: the button spins, and the modal opens with the booking page in it.
    setBooking(true)
    const open = () => {
      window.clearTimeout(timeout)
      demoWaiting.delete(open)
      setBooking(false)
      demoOpen()
    }
    const timeout = window.setTimeout(open, DEMO_WAIT_MS)
    demoWaiting.add(open)
  }

  /** The next meme's picture, fetched as the pointer arrives, so the click swaps it at once. */
  const warm = () => { new Image().src = next.file }
  const more = () => {
    track('meme_next', { from: meme.name, to: next.name })
    // Shown once its picture is decoded: the labels never sit on the picture before.
    const picture = new Image()
    picture.src = next.file
    const show = () => setSteps(steps + 1)
    if (typeof picture.decode === 'function') void picture.decode().then(show, show)
    else show()
  }

  return (
    <section ref={section} className="one-cta" aria-labelledby="talk-heading">
      {/* The id of "Talk to us", which closed the page before: a link to it still lands on the close. */}
      <h2 id="talk-heading">Get Happy</h2>
      <DownloadOptions id="download-again" analyticsLocation="download-again" homebrew={false}
        macArchitecture={macArchitecture} onMacArchitectureChange={onMacArchitectureChange} />
      <p className="one-cta-or"><span>or</span></p>
      <h2 id="cta-walkthrough" className="one-cta-second">Book a live walkthrough with us</h2>
      <figure className="one-cta-meme" data-meme={meme.name} style={{ '--meme-width': meme.show } as CSSProperties}>
        <button ref={frame} type="button" className="one-cta-meme-frame" aria-label={`${meme.alt} Show another meme.`}
          onPointerEnter={warm} onFocus={warm} onTouchStart={warm} onClick={more}>
          <img key={meme.name} src={meme.file} width={meme.width} height={meme.height} loading="lazy" decoding="async" alt={meme.alt} />
          {meme.captions.map(({ text, left, top, width, size, ink, turn }) => (
            <span key={text} aria-hidden="true" data-ink={ink} style={{
              left: `${left}%`, top: `${top}%`, width: `${width}%`, fontSize: `${size}cqw`, rotate: turn ? `${turn}deg` : undefined,
            }}>{text}</span>
          ))}
        </button>
      </figure>
      <p className="one-cta-demo">
        {/* The words go with the meme showing; a line that does not say "walkthrough" has it added for whoever cannot see the meme. */}
        <a href={CAL_PAGE} target="_blank" rel="noopener noreferrer" role="button" aria-haspopup="dialog"
          aria-label={/walkthrough/i.test(meme.button) ? undefined : `${meme.button}: book a live walkthrough`}
          aria-busy={booking || undefined} onPointerEnter={reach} onFocus={reach} onTouchStart={reach} onClick={book}>
          {meme.button}
        </a>
      </p>
      <ul className="one-cta-talk" role="list" data-analytics-location="closing">
        {[KIRILL, STEVE].map(person => (
          <li key={person.href}>
            <a href={person.href} target="_blank" rel="noopener noreferrer" aria-label={`${person.name}, ${person.label} on Twitter`}>
              <Mark path={X_MARK} />{person.label}
            </a>
          </li>
        ))}
        <li><a href={HAPPY_DISCORD} target="_blank" rel="noopener noreferrer"><Mark path={DISCORD_MARK} />Discord</a></li>
      </ul>
    </section>
  )
}
