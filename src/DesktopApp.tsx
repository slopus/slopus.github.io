import { Fragment, Suspense, lazy, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { GITHUB_HAPPY, GithubMark, SiteFooter, SiteHeader } from './SiteChrome'
import { HAPPY_DESKTOP, HAPPY_DISCORD } from './products'
import { HappyOneDemo } from './HappyOneDemo'
import { CARD_SURFACE, GrainGradient, HOME_SURFACE } from './GrainGradient'
import { HOME_HEADLINE, PALETTE_DEFAULT, homePreview, homeVariantsSearch, homeVariantsSubscribe, plainLine } from './homeVariants'
import { homeVariantsDev } from './homeVariantsDev'
import { ClusterCard } from './ClusterCard'
import { AnswerCard, ModelPicker, TaskSidebar } from './HomeFeatureDemos'
import { DownloadOptions, MobileDownloads, type DownloadOptionsProps } from './DownloadOptions'
import { KIRILL, STEVE } from './Team'
import type { MacArchitecture } from './desktopDownloads'
import { HAPPY_ONE_GITHUB_STARS } from './happyOneGithubStars'
import './happy-one.css'
import './happy-one-preview.css'
import './happy-home.css'
import './home-feature-demos.css'

/**
 * What you get, a title and a sentence or two each, beside what it looks like: from your models to
 * your team, the team's own server, and the phone. The first four are Happy Desktop's own
 * views, drawn in HTML to try (HomeFeatureDemos, ClusterCard); the phone is the hero's take, a still
 * in its frame (notes/home-visuals/cut.py), with the store badges and ratings under its words.
 * `team` marks where "Built for teams" opens the team's rows.
 */
type Demo = 'models' | 'answers' | 'sidebar' | 'cluster' | 'mobile'
const features: readonly { id: string; title: string; body: string; demo: Demo; team?: boolean }[] = [
  {
    id: 'subscriptions',
    title: 'Use the subscriptions you already pay for',
    body: 'Sign in with your Claude, Codex, and Grok plans. Gemini works through Antigravity. Pick a model per task, or put several on one.',
    demo: 'models',
  },
  {
    id: 'answers',
    title: 'Answers you can tap',
    body: 'Agents reply with native stats, charts, tables, and buttons, right in the chat. Read the numbers, pick the next step.',
    demo: 'answers',
  },
  {
    id: 'team',
    team: true,
    title: "Always know who's working on what",
    body: "Every teammate's task appears in your sidebar the moment it starts, with their face on it. Open it to follow along, or step in from your desk or your phone.",
    demo: 'sidebar',
  },
  {
    id: 'cluster',
    title: 'Plugins and secrets, scoped by role',
    body: 'Connect GitHub, Vercel, Grafana, App Store Connect, and team secrets once on Happy Cluster. Decide which keys and plugins are admin-only and which are open to developers.',
    demo: 'cluster',
  },
  {
    id: 'mobile',
    title: 'Beautiful mobile experience',
    body: 'Native on iOS and Android. Review generated UI, tap the next step, and watch your agents work from anywhere.',
    demo: 'mobile',
  },
]

/** An optional aside, set like a CLI's optional syntax: the brackets in mono, muted and unread. */
function Optional({ text }: { text: string }) {
  return (
    <span className="one-optional">
      <span className="one-bracket" aria-hidden="true">[</span>
      <span className="one-optional-text">{text}</span>
      <span className="one-bracket" aria-hidden="true">]</span>
    </span>
  )
}

/** Steve's phone from the take, once the fix he tapped is verified, at 2x and 3x. */
function MobilePicture() {
  const src = '/img/happy-one/mobile-post-fix'
  const set = (type: string) => `${src}-560.${type} 560w, ${src}-840.${type} 840w`
  return (
    <picture className="one-feature-picture">
      <source type="image/avif" srcSet={set('avif')} sizes="280px" />
      <img src={`${src}-560.webp`} srcSet={set('webp')} sizes="280px" width="840" height="1686" loading="lazy" decoding="async"
        alt="Happy on an iPhone: the Checkout latency task, with the agent’s Verified card, Checkout p95 fixed: 830ms, down 42%, and 3 DB queries per request, was 47." />
    </picture>
  )
}

const DEMOS: Record<Demo, () => ReactNode> = {
  models: () => <ModelPicker />,
  answers: () => <AnswerCard />,
  sidebar: () => <TaskSidebar />,
  cluster: () => <ClusterCard />,
  mobile: () => <MobilePicture />,
}

/** A row of its own: the words and the view, trading sides down the page; stacked on a phone. */
function Feature({ id, title, body, demo, index }: (typeof features)[number] & { index: number }) {
  const heading = `value-${id}`
  return (
    <section className="one-feature" data-side={index % 2 ? 'end' : 'start'} data-picture={demo} aria-labelledby={heading}>
      <div className="one-feature-copy">
        <h2 id={heading}>{title}</h2>
        <p>{body}</p>
        {demo === 'mobile' && <div className="one-feature-stores"><MobileDownloads /></div>}
      </div>
      <div className="one-feature-visual">{DEMOS[demo]()}</div>
    </section>
  )
}

/** The downloads again, just the buttons. */
function Downloads(props: DownloadOptionsProps) {
  return (
    <section className="one-download page-width" id="download-again" aria-label="Download Happy">
      <DownloadOptions {...props} analyticsLocation="download-again" />
    </section>
  )
}

// Simple Icons (CC0 1.0); the marks belong to their owners. See /img/happy-one/icons/CREDITS.txt.
const X_MARK = 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z'
const DISCORD_MARK = 'M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z'

function Mark({ path }: { path: string }) {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d={path} /></svg>
}

/** The last word before the footer: where to find us. */
function TalkToUs() {
  return (
    <section className="one-talk page-width" aria-labelledby="talk-heading">
      <h2 id="talk-heading">Talk to us on Twitter or Discord.</h2>
      <ul className="one-talk-links" role="list">
        {[STEVE, KIRILL].map(person => (
          <li key={person.href}>
            <a href={person.href} target="_blank" rel="noopener noreferrer" aria-label={`${person.name}, ${person.label} on Twitter`}>
              <img src={person.avatar} alt="" width="28" height="28" loading="lazy" />
              <span>{person.label}</span>
              <Mark path={X_MARK} />
            </a>
          </li>
        ))}
        <li>
          <a href={HAPPY_DISCORD} target="_blank" rel="noopener noreferrer">
            <Mark path={DISCORD_MARK} />
            <span>Join our Discord</span>
          </a>
        </li>
      </ul>
    </section>
  )
}

/**
 * Text with its *starred* runs in the accent colour, its `\n` as line breaks, and a `[bracketed]`
 * run as an optional aside. The aside never breaks, and keeps the word before it and the
 * punctuation after it on its line, so no line starts with a bracket.
 */
function Accented({ text }: { text: string }): ReactNode {
  const aside = /(\S*)\[([^\]]+)\](\S*)/u.exec(text)
  if (aside) {
    const [whole, before, inside, after] = aside
    return <>
      <Accented text={text.slice(0, aside.index)} />
      <span className="one-aside-run">{before}<Optional text={inside} />{after}</span>
      <Accented text={text.slice(aside.index + whole.length)} />
    </>
  }
  return text.split(/\*([^*]+)\*/u).map((run, index) => index % 2
    ? <em key={index}>{run}</em>
    : run.split('\n').flatMap((part, line) => line ? [<br key={`${index}-${line}`} />, part] : [part]))
}

/** A headline line; a whole starred line is the accent block. */
function HeadlineLine({ line }: { line: string }) {
  const whole = /^\*([^*]+)\*$/u.exec(line)
  if (whole) return <em>{whole[1]}</em>
  return <span><Accented text={line} /></span>
}


/**
 * Whether the hero's name has scrolled up past the header: until then the homepage keeps its
 * header out of sight. Observed rather than read on every scroll, so scrolling stays on the
 * compositor; the observer is remade when the header's height changes (60px, 52px on phones).
 */
function usePastHeading() {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const heading = document.getElementById('one-heading')
    const header = document.querySelector<HTMLElement>('.site-header-wrap')
    if (!heading || !header || typeof IntersectionObserver === 'undefined') return setPast(true)
    let observer: IntersectionObserver | undefined
    const observe = () => {
      observer?.disconnect()
      observer = new IntersectionObserver(([entry]) => {
        setPast(!entry.isIntersecting && entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0))
      }, { rootMargin: `-${header.offsetHeight}px 0px 0px 0px` })
      observer.observe(heading)
    }
    observe()
    const resize = new ResizeObserver(observe)
    resize.observe(header)
    return () => {
      resize.disconnect()
      observer?.disconnect()
    }
  }, [])
  return past
}

/**
 * The hero's downloads on the first screen. The badges (wider than a phone the desktop download and
 * both stores in one row, on a phone the two stores one above the other) and the platforms row
 * after them are one stack, a gap apart (--one-stack-gap). If the bottom of the screen would cut
 * one, or come closer to one than the gap allows, the stack moves so the bottom of the screen
 * crosses the gap after the last row that fits, 80% of the gap above it and 20% below; up by a gap
 * at most, down as far as it takes. Self-contained: the prerendered page runs it from an inline
 * script as soon as the block is parsed, before its first paint (FirstScreenDownloads), and the app
 * again after layout and font changes.
 */
function placeFirstScreenDownloads(block: HTMLElement) {
  const stack = block.querySelector<HTMLElement>('.one-download-row')
  if (!stack) return
  stack.style.marginTop = ''
  const gap = parseFloat(getComputedStyle(block).rowGap) || 0
  const fold = document.documentElement.clientHeight
  // In reading order, side-by-side badges as one row; phones hide the desktop download.
  const rows: { top: number; bottom: number }[] = []
  for (const item of block.querySelectorAll<HTMLElement>('.one-primary-download, .one-store-download, .one-other-platforms')) {
    if (!item.offsetParent) continue
    const rect = item.getBoundingClientRect()
    const [top, bottom] = [rect.top + window.scrollY, rect.bottom + window.scrollY]
    const row = rows.find(row => Math.abs(row.top - top) < 2)
    if (row) row.bottom = Math.max(row.bottom, bottom)
    else rows.push({ top, bottom })
  }
  rows.sort((a, b) => a.top - b.top)
  if (rows.length < 2 || rows[rows.length - 1].bottom <= fold) return
  // None fits: the first starts 20% of a gap below the bottom of the screen.
  let shift = fold + .2 * gap - rows[0].top
  for (const row of rows.slice(0, -1)) if (fold - .8 * gap - row.bottom >= -gap) shift = fold - .8 * gap - row.bottom
  stack.style.marginTop = `${Math.max(-gap, shift)}px`
}

/** The placement, as soon as the browser has parsed the block; again once the fonts are in. */
function FirstScreenDownloads({ id }: { id: string }) {
  const run = `(()=>{const place=${placeFirstScreenDownloads.toString()};const block=document.getElementById(${JSON.stringify(id)});if(block){place(block);document.fonts&&document.fonts.ready.then(()=>place(block))}})()`
  return <script dangerouslySetInnerHTML={{ __html: run }} suppressHydrationWarning />
}

/** The app keeps the placement up: after layout and font changes, and when the width changes, never while scrolling (a phone's toolbars change only the height). */
function useFirstScreenDownloads(id: string) {
  useEffect(() => {
    const block = document.getElementById(id)
    if (!block || typeof ResizeObserver === 'undefined') return
    const coarse = matchMedia('(pointer: coarse)').matches
    let width = window.innerWidth
    const place = () => placeFirstScreenDownloads(block)
    place()
    void document.fonts?.ready.then(place)
    const observer = new ResizeObserver(() => requestAnimationFrame(place))
    observer.observe(block)
    const resize = () => {
      if (coarse && window.innerWidth === width) return
      width = window.innerWidth
      place()
    }
    window.addEventListener('resize', resize)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [id])
}

/** The dev server's switcher for the variants under review; the build leaves it out. */
const HomeVariantSwitcher = import.meta.env.DEV ? lazy(() => import('./HomeVariantSwitcher')) : undefined
// After hydration, and outside the page: the prerendered page has no switcher to match.
const noSubscription = () => () => {}

/**
 * The homepage, in the phone apps' first-screen look, on one Grain Gradient surface from top to
 * bottom: the headline and demo, the downloads, five value rows in a zig-zag, the downloads
 * again, and where to talk to us.
 */
export default function DesktopApp() {
  // Read after hydration: the prerendered homepage is the ordinary page.
  const search = useSyncExternalStore(homeVariantsSubscribe, homeVariantsSearch, () => '')
  const ogPreview = homePreview(search)
  const variants = import.meta.env.DEV ? homeVariantsDev(search) : undefined
  const palette = variants?.palette ?? PALETTE_DEFAULT
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false)
  // The link-preview card has the hero's own headline and line.
  const headline = ogPreview ? HOME_HEADLINE : variants?.headline ?? HOME_HEADLINE
  // The two download blocks share one architecture choice.
  const [macArchitecture, setMacArchitecture] = useState<MacArchitecture>('arm64')
  const headerShown = usePastHeading()
  useFirstScreenDownloads('download')
  const note = useRef<HTMLParagraphElement>(null)
  return (
    <div className="site-shell happy-one happy-home" data-palette={palette} data-social-preview={ogPreview ? '' : undefined}
      data-header-shown={headerShown ? '' : undefined}>
      <GrainGradient palette={palette} surface={ogPreview ? CARD_SURFACE : HOME_SURFACE} />
      <SiteHeader product={HAPPY_DESKTOP} />
      <main>
        <section className="one-hero page-width" aria-labelledby="one-heading" data-name={headline.name ? '' : undefined}
          data-kicker={headline.kicker ? '' : undefined} style={{
            '--hero-lines': headline.lines.length, '--hero-sub-lines': headline.sub ? headline.sub.split('\n').length : 0,
          } as CSSProperties}>
          {/* On a phone this fills the first screen above the store badges. */}
          <div className="one-hero-fold">
            <div className="one-hero-copy">
              {headline.kicker && <p className="one-hero-kicker">{headline.kicker}</p>}
              <h1 id="one-heading">
                {headline.lines.flatMap((line, index) => [index ? ' ' : '', <HeadlineLine key={line} line={line} />])}
              </h1>
              {/* The card's narrow column takes the line plain: its bracketed run would not fit on one line. */}
              {headline.sub && <p className="one-hero-tagline"><Accented text={ogPreview ? plainLine(headline.sub) : headline.sub} /></p>}
              {/* The note carries the GitHub stars; the link-preview card has a line of its own for them. */}
              <p ref={note} className="one-hero-note">
                Free and open source
                {!ogPreview && <a className="one-hero-stars" href={GITHUB_HAPPY} target="_blank" rel="noopener noreferrer"
                  aria-label={`Happy on GitHub, ${HAPPY_ONE_GITHUB_STARS.count.toLocaleString('en-US')} stars`}>
                  <GithubMark /><span>{HAPPY_ONE_GITHUB_STARS.compact}</span>
                </a>}
              </p>
              {ogPreview && <a className="one-social-stars" href={GITHUB_HAPPY}>
                <GithubMark /><span>GitHub · {HAPPY_ONE_GITHUB_STARS.compact} stars</span>
              </a>}
            </div>
            <HappyOneDemo reach={note} picker={ogPreview} />
          </div>
          <DownloadOptions id="download" macArchitecture={macArchitecture} onMacArchitectureChange={setMacArchitecture} analyticsLocation="hero" />
          <FirstScreenDownloads id="download" />
        </section>
        <div className="one-features" id="product">
          {features.map((feature, index) => <Fragment key={feature.id}>
            {feature.team && <h2 className="one-team-intro">Built for teams</h2>}
            <Feature {...feature} index={index} />
          </Fragment>)}
        </div>
        <Downloads macArchitecture={macArchitecture} onMacArchitectureChange={setMacArchitecture} />
        <TalkToUs />
      </main>
      <SiteFooter product={HAPPY_DESKTOP} cliLink={false} people={false} mobileLabel="Claude Code mobile app" additionalLinks={
        <a href="/video/happy-one/device/CREDITS.txt" target="_blank" rel="noopener noreferrer">Credits</a>
      } />
      {HomeVariantSwitcher && variants && hydrated && !ogPreview
        && createPortal(<Suspense fallback={null}><HomeVariantSwitcher {...variants} /></Suspense>, document.body)}
    </div>
  )
}
