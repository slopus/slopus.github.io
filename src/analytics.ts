import type { PostHog } from 'posthog-js'

/**
 * Page analytics through PostHog: the project and host Happy Desktop sends to, with
 * `site` on every event to tell the two apart. The deploy workflow passes the key as
 * VITE_POSTHOG_KEY; without it, as in a local build, nothing loads and nothing is sent.
 * Browser only: src/main.tsx starts it, and nothing loads or is sent before that.
 */
const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY
const POSTHOG_HOST = 'https://us.i.posthog.com'

/** Where on the page: the nearest `data-analytics-location`, such as `hero` or `download-again`. */
type Placement = { location?: string }
type ClickEvent =
  | ['download_click', Placement & { platform: string; arch?: string; button?: string }]
  | ['store_click', Placement & { store: 'ios' | 'android' }]
  | ['github_click', Placement & { repository: string }]
  | ['releases_click', Placement]
  | ['talk_click', Placement & { channel: 'twitter' | 'discord'; handle?: string }]
/**
 * What is not a link: the Homebrew command copied, and on the homepage's close, the close seen
 * (with the meme the visit opened on), each meme seen (`order` 1 is that first one), a click for
 * the next meme, the demo calendar opened (with the meme showing, and whether it had been seen),
 * a demo booked, and the calendar failing to load.
 */
type PageEvent =
  | ['brew_copy', Placement]
  | ['closing_view', { meme: string }]
  | ['meme_view', { meme: string; order: number }]
  | ['meme_next', { from: string; to: string }]
  | ['demo_open', { meme: string; meme_seen: boolean }]
  | ['demo_booked', { meme: string }]
  | ['demo_failed', Record<string, never>]

let loading: Promise<PostHog | undefined> | undefined

function load(key: string) {
  loading ??= import('posthog-js').then(
    ({ default: posthog }) => {
      posthog.init(key, {
        api_host: POSTHOG_HOST,
        // No cookies and no localStorage: a visitor is new on every page load.
        persistence: 'memory',
        person_profiles: 'identified_only',
        capture_pageview: 'history_change',
        capture_pageleave: true,
        autocapture: true,
        disable_session_recording: true,
        disable_surveys: true,
      })
      // Which Grain Gradient the visit has: `shader`, or the still.
      posthog.register({ site: 'happy.engineering', grain: document.documentElement.dataset.grain ?? 'still' })
      return posthog
    },
    (error: unknown) => {
      console.error('Could not load analytics.', error)
      return undefined
    },
  )
  return loading
}

/**
 * The download, store, /releases/, GitHub, Twitter and Discord links, wherever they are on the
 * page. A download names its platform, its Mac chip, and which button it is (`primary`,
 * `platform-link`, `other-platforms`).
 */
export function clickEvent(link: HTMLAnchorElement): ClickEvent | null {
  const location = link.closest<HTMLElement>('[data-analytics-location]')?.dataset.analyticsLocation
  const placement: Placement = location ? { location } : {}
  const platform = link.dataset.downloadPlatform
  if (platform) {
    const { downloadArch: arch, analyticsButton: button } = link.dataset
    return ['download_click', { platform, ...(arch ? { arch } : {}), ...(button ? { button } : {}), ...placement }]
  }
  let url: URL
  try {
    url = new URL(link.href)
  } catch {
    return null
  }
  if (url.origin === window.location.origin && url.pathname === '/releases/') return ['releases_click', placement]
  if (url.hostname === 'apps.apple.com') return ['store_click', { store: 'ios', ...placement }]
  if (url.hostname === 'play.google.com') return ['store_click', { store: 'android', ...placement }]
  if (url.hostname === 'github.com') {
    if (url.pathname.startsWith('/slopus/happy-desktop/releases')) return ['download_click', { platform: 'all', ...placement }]
    const repository = url.pathname.split('/').slice(1, 3).join('/')
    if (repository) return ['github_click', { repository, ...placement }]
  }
  if (url.hostname === 'x.com') {
    const handle = url.pathname.split('/')[1]
    return ['talk_click', { channel: 'twitter', ...(handle ? { handle } : {}), ...placement }]
  }
  if (url.hostname === 'discord.gg') return ['talk_click', { channel: 'discord', ...placement }]
  return null
}

/** Sent at once by beacon: a download or a store page may take the tab next. */
function send(name: string, properties: object) {
  if (!POSTHOG_KEY) return
  void load(POSTHOG_KEY).then((posthog) => posthog?.capture(name, properties, { transport: 'sendBeacon' }))
}

/** An event of the page's own, for what no link click names. Nothing is sent without the key. */
export function track(...[name, properties]: PageEvent) {
  send(name, properties)
}

function onClick(event: MouseEvent) {
  if (event.button > 1 || !(event.target instanceof Element)) return
  const link = event.target.closest('a')
  const found = link && clickEvent(link)
  if (found) send(found[0], found[1])
}

/** Loads PostHog once the page has painted, so it never slows the first screen. */
export function startAnalytics() {
  const key = POSTHOG_KEY
  if (!key) return
  document.addEventListener('click', onClick, { capture: true })
  document.addEventListener('auxclick', onClick, { capture: true })
  const idle = () => ('requestIdleCallback' in window ? window.requestIdleCallback(() => load(key), { timeout: 3000 }) : setTimeout(() => load(key), 1000))
  if (document.readyState === 'complete') idle()
  else window.addEventListener('load', idle, { once: true })
}
