import { Fragment, Suspense, lazy, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { GITHUB_HAPPY, GithubMark, SiteFooter, SiteHeader } from './SiteChrome'
import { HAPPY_DESKTOP } from './products'
import { ClosingCta } from './ClosingCta'
import { HappyOneDemo } from './HappyOneDemo'
import { CARD_SURFACE, GrainGradient, HOME_SURFACE } from './GrainGradient'
import { HOME_HEADLINE, PALETTE_DEFAULT, homePreview, homeVariantsSearch, homeVariantsSubscribe, plainLine } from './homeVariants'
import { homeVariantsDev } from './homeVariantsDev'
import { ClusterCard } from './ClusterCard'
import { AnswerCard, ModelPicker, TaskSidebar } from './HomeFeatureDemos'
import { DownloadOptions } from './DownloadOptions'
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
 * in its frame (notes/home-visuals/cut.py); its store badges are the hero's and the close's.
 * `team` marks where "Built for teams" opens the team's rows.
 */
type Demo = 'models' | 'answers' | 'sidebar' | 'cluster' | 'mobile'
const features: readonly { id: string; title: string; body: string; demo: Demo; team?: boolean }[] = [
  {
    id: 'subscriptions',
    title: 'Use the subscriptions you already pay for',
    body: 'Sign in with your Claude, Codex, and Gemini plans. Pick a model per task, or put several on one.',
    demo: 'models',
  },
  {
    id: 'answers',
    title: 'Answers you can tap',
    body: 'Reviewing walls of text is so 2025. Agents reply with native stats, charts, tables, and buttons right in the chat — pick the next step in one tap.',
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
    title: 'Programmable permissions',
    body: 'Connect GitHub, Vercel, Grafana, or any MCP server, API key, or internal tool your team runs. Decide which roles get admin access and which stay scoped.',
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
      </div>
      <div className="one-feature-visual">{DEMOS[demo]()}</div>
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
 * bottom: the headline and demo, the downloads, five value rows in a zig-zag, then "Get Happy":
 * the downloads again, the live demo, where else to find us, and a meme (ClosingCta).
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
  // The two download blocks, the hero's and the closing one, share one architecture choice.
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
              {!ogPreview && <p className="one-hero-subnote">Use the subscriptions you already have.</p>}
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
            {feature.team && <h2 className="one-team-intro">Built for collaboration</h2>}
            <Feature {...feature} index={index} />
          </Fragment>)}
        </div>
        <ClosingCta macArchitecture={macArchitecture} onMacArchitectureChange={setMacArchitecture} />
      </main>
      <SiteFooter product={HAPPY_DESKTOP} cliLink={false} people={false} mobileLabel="Claude Code mobile app" additionalLinks={
        <a href="/video/happy-one/device/CREDITS.txt" target="_blank" rel="noopener noreferrer">Credits</a>
      } />
      {HomeVariantSwitcher && variants && hydrated && !ogPreview
        && createPortal(<Suspense fallback={null}><HomeVariantSwitcher {...variants} /></Suspense>, document.body)}
    </div>
  )
}
