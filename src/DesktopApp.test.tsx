import { existsSync, readFileSync } from 'node:fs'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import DesktopApp from './DesktopApp'
import { HOME_HEADLINE, plainLine } from './homeVariants'
import { HERO_DEFAULT } from './homeVariantsDev'
import { renderPath } from './prerender'
import { Router } from './Router'

/** The headline as it reads: its lines joined, without the accent marks. */
const DEFAULT_HEADLINE = HOME_HEADLINE.lines.join(' ').replaceAll('*', '')

// The recorded demo needs real media APIs; the page around it is what these tests cover.
vi.mock('./HappyOneDemo', () => ({ HappyOneDemo: () => <figure data-testid="demo" /> }))

beforeAll(() => {
  // The download lookup falls back to verified installers without a live request.
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
  // jsdom has neither; the scroll reveals and the painted scrollbar only observe them.
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
    matches: false, addEventListener() {}, removeEventListener() {},
  }))
})

afterAll(() => {
  vi.unstubAllGlobals()
})

describe('Happy Desktop landing page', () => {
  afterEach(() => {
    cleanup()
  })

  it('leads with the default headline, at most one short line, and Free and open source', () => {
    const { container } = render(<DesktopApp />)

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Happy')
    // Kirill's 3-line hero: full-color square brackets, subscriptions line, and Free and open source.
    const tagline = container.querySelector('.one-hero-tagline')!
    expect(tagline.textContent).toBe('All-in-one workspace for you, your agents[, and your team].')
    expect(tagline.querySelector('em')).toBeNull()
    expect([...tagline.querySelectorAll('.one-bracket')].map((bracket) => [bracket.textContent, bracket.getAttribute('aria-hidden')])).toEqual([['[', 'true'], [']', 'true']])
    expect(tagline.querySelector('.one-aside-run')?.textContent).toBe('agents[, and your team].')
    expect(plainLine(HOME_HEADLINE.sub!)).toBe('All-in-one workspace for you, your agents, and your team.')
    const subnote = container.querySelector('.one-hero-subnote')!
    expect(subnote.textContent).toBe('Use the subscriptions you already have.')
    const note = container.querySelector('.one-hero-note')!
    const stars = note.querySelector('a')!
    expect(note.firstChild!.textContent!.trim()).toBe('Free and open source')
    // Then the GitHub mark and the star count, as in the header.
    expect(stars.getAttribute('href')).toBe('https://github.com/slopus/happy')
    expect(stars.querySelector('svg')).toBeTruthy()
    expect(stars.textContent).toBe('24k')
    expect(stars.getAttribute('aria-label')).toBe('Happy on GitHub, 24,895 stars')
    const lines = [...container.querySelectorAll('.one-hero-copy p')].map((line) => line.textContent!)
    expect(lines.at(-1)).toBe('Free and open source24k')
    expect(lines).toHaveLength(3)
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(60)
    // No competitors on the homepage.
    expect(container.querySelector('main')?.textContent).not.toMatch(/Cursor|Capy|Claude Team/)
    expect(container.textContent).not.toMatch(/remote server/i)
  })

  it('keeps the copy short: five feature rows and the hero in under 240 words', () => {
    const { container } = render(<DesktopApp />)
    const words = [...container.querySelectorAll('main :is(h1, h2, p)')]
      // The app's own views are pictures of the app, not the page's copy.
      .filter((element) => !element.closest('.one-download-actions, .one-feature-visual, .one-mobile-downloads'))
      .flatMap((element) => element.textContent!.split(/\s+/).filter(Boolean))

    expect(words.length).toBeLessThanOrEqual(240)
  })

  it('offers every desktop platform and both app stores', () => {
    render(<DesktopApp />)

    // The primary download follows the host jsdom reports: Linux or macOS.
    expect(screen.getAllByRole('link', { name: /^Download Happy for (macOS|Windows|Linux)$/ }).length).toBeGreaterThan(0)
    for (const os of ['macOS', 'Windows', 'Linux']) {
      for (const link of screen.getAllByRole('link', { name: `${os}: all downloads on GitHub` })) {
        expect(link.getAttribute('href')).toBe('https://github.com/slopus/happy-desktop/releases/latest')
      }
    }
    expect(screen.getAllByRole('link', { name: /app store/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /google play/i }).length).toBeGreaterThan(0)
  })

  it('names where each download block sits, for the click events', () => {
    const { container } = render(<DesktopApp />)

    expect(container.querySelector('#download')?.getAttribute('data-analytics-location')).toBe('hero')
    expect(container.querySelector('#download-again')?.getAttribute('data-analytics-location')).toBe('download-again')
  })

  it('links the App Store listing by its current slug', () => {
    render(<DesktopApp />)

    for (const link of screen.getAllByRole('link', { name: /app store/i })) {
      expect(link.getAttribute('href')).toBe('https://apps.apple.com/us/app/happy-codex-claude-code-app/id6748571505')
    }
  })

  it('keeps the full download options in the hero, after the copy and recording it fits around on phones', () => {
    const { container } = render(<DesktopApp />)
    const fold = container.querySelector('.one-hero > .one-hero-fold')
    const downloads = container.querySelector('#download')

    expect(fold?.querySelector('h1')).toBeTruthy()
    expect(fold?.querySelector('[data-testid="demo"]')).toBeTruthy()
    expect(fold?.nextElementSibling).toBe(downloads)
    expect(downloads?.querySelector('.one-desktop-downloads')).toBeTruthy()
    expect(downloads?.querySelector('.one-mobile-downloads')).toBeTruthy()
    // The stores share the desktop download's row, and every platform comes right after it.
    const row = downloads?.querySelector('.one-download-row')
    expect([...row!.children].map(child => child.className)).toEqual(['one-desktop-downloads', 'one-mobile-downloads'])
    expect(row?.nextElementSibling?.className).toBe('one-other-platforms')
  })

  it('never mentions the CLI', () => {
    const { container } = render(<DesktopApp />)

    expect(container.textContent).not.toMatch(/npm install -g happy|happy claude|happy codex|\bCLI\b|terminal/i)
  })

  it('uses the shared header with docs and the repository', () => {
    render(<DesktopApp />)

    const navigation = screen.getByRole('navigation', { name: 'Primary navigation' })

    expect(within(navigation).getByRole('link', { name: 'Docs' }).getAttribute('href')).toBe('/welcome/')
    expect(within(navigation).getByRole('link', { name: /on github/i })).toBeTruthy()
    expect(within(navigation).queryByRole('link', { name: /ios app/i })).toBeNull()
    expect(within(navigation).queryByRole('link', { name: /android app/i })).toBeNull()
  })

  it('no longer has an Already using Happy section, and points #download at the downloads under the demo', () => {
    const { container } = render(<DesktopApp />)

    expect(screen.queryByText(/already using happy/i)).toBeNull()
    const target = container.querySelector('#download')
    expect(target?.closest('.one-hero')).toBeTruthy()
    expect(target?.getAttribute('aria-label')).toBe('Desktop and mobile downloads')
    expect(container.querySelectorAll('#download')).toHaveLength(1)
  })

  it('offers desktop and mobile downloads in the hero, and again under Get Happy at the end', () => {
    const { container } = render(<DesktopApp />)

    expect(container.querySelectorAll('.one-download-actions')).toHaveLength(2)
    const again = container.querySelector('.one-cta #download-again')!
    expect(again.getAttribute('data-analytics-location')).toBe('download-again')
    expect(container.querySelector('.one-cta h2')?.textContent).toBe('Get Happy')
    // The same badges, ratings and platforms row as the hero's, with no Homebrew command under them; no SmartScreen note anywhere.
    const ratings = (block: Element) => [...block.querySelectorAll('.store-rating')].map((rating) => rating.textContent)
    expect(ratings(again)).toEqual(ratings(container.querySelector('#download')!))
    expect(ratings(again)).toHaveLength(2)
    expect(again.querySelectorAll('a.store-button')).toHaveLength(3)
    expect(again.querySelector('.one-other-platforms')).toBeTruthy()
    expect(again.querySelector('.one-brew-command, .one-desktop-extras')).toBeNull()
    expect(container.querySelector('.one-smartscreen')).toBeNull()
  })

  it('runs demo, downloads, the five features from your models to the team and the phone, then Get Happy', () => {
    const { container } = render(<DesktopApp />)
    const main = container.querySelector('main')!

    expect([...main.children].map((child) => child.className.split(' ')[0])).toEqual([
      'one-hero', 'one-features', 'one-cta',
    ])
    const sections = [...main.querySelectorAll('.one-feature')]
    expect(sections.map((section) => section.querySelector('h2')?.textContent)).toEqual([
      'Use the subscriptions you already pay for',
      'Answers you can tap',
      "Always know who's working on what",
      'Programmable permissions',
      'Beautiful mobile experience',
    ])
    // A zig-zag: the words start on the left, then trade sides with the picture.
    expect(sections.map((section) => section.getAttribute('data-side'))).toEqual(['start', 'end', 'start', 'end', 'start'])
    // "Built for collaboration" opens the team's rows.
    const intro = main.querySelector('.one-team-intro')!
    expect([intro.tagName, intro.textContent, intro.nextElementSibling?.querySelector('h2')?.textContent])
      .toEqual(['H2', 'Built for collaboration', "Always know who's working on what"])
  })

  it('draws the app’s own views to try, and the phone as a still in its frame', async () => {
    vi.useFakeTimers()
    const { container } = render(<DesktopApp />)
    const visual = (id: string) => container.querySelector(`.one-feature[data-picture='${id}'] .one-feature-visual`)!

    // The model list, with each service's account and what is left of its week; Claude's accounts
    // are open beside it, with the week and session of the one in use. No effort, no Grok, no footers.
    const models = visual('models')
    expect([...models.querySelectorAll('.hd-models-service-name')].map((name) => name.textContent)).toEqual(['Claude', 'Codex', 'Antigravity'])
    expect([...models.querySelectorAll('.hd-models-service > .hd-row')].map((row) => row.textContent)).toEqual(['Fable 5.2', 'Opus 5.5 1M', 'GPT-6.2 Sol', 'GPT-6.2 Astra', 'Gemini 4 Neon'])
    expect(models.textContent).not.toMatch(/Effort|Medium|Current CLI|Grok|Manage accounts|Add account|kirill@gmail\.com/i)
    expect([...models.querySelectorAll('.hd-account-email')].map((email) => email.textContent)).toEqual(['steve@korshakov.com', 'kirill@happy.engineering'])
    expect(models.querySelector('.hd-usage')!.textContent).toBe('Week63% leftResets Mon 9:00Session88% leftResets in 2h 14m')
    fireEvent.click(within(models as HTMLElement).getByRole('menuitemradio', { name: /kirill@happy.engineering/ }))
    expect(models.querySelector('.hd-usage')!.textContent).toBe('Week21% leftResets Thu 18:00Session47% leftResets in 41m')
    // Another service's accounts, and a model under it.
    fireEvent.click(within(models as HTMLElement).getByRole('button', { name: /^Codex accounts/ }))
    expect(models.querySelector('.hd-accounts-title')!.textContent).toBe('Codex accounts')
    fireEvent.click(within(models as HTMLElement).getByRole('button', { name: 'Gemini 4 Neon' }))
    expect(models.querySelector('.hd-row[data-selected]:not(.hd-account)')!.textContent).toBe('Gemini 4 Neon')

    // The answer, in its chat: the take's card with Fix the N+1 query picked, Steve's message
    // and the agent at work; a tap sends it again, and the agent answers with the verified fix.
    const answers = visual('answers')
    expect([...answers.querySelectorAll('.hd-stat-value')].map((value) => value.textContent)).toEqual(['1.43s', '47'])
    expect([...answers.querySelectorAll('.hd-chip')].map((chip) => chip.textContent)).toEqual(['Fix the N+1 query', 'Revert v2.14', 'Show the diff'])
    expect(answers.querySelector('.hd-chip[data-picked]')!.textContent).toBe('Fix the N+1 query')
    expect([...answers.querySelectorAll('.hd-bubble')].map((bubble) => bubble.textContent)).toEqual(['Fix the N+1 query'])
    expect(answers.querySelector('.hd-working')!.textContent).toBe('Working')
    expect(answers.querySelector('.hd-plot')!.getAttribute('aria-label')).toContain('v2.10 0.81s, v2.11 0.91s, v2.12 0.77s, v2.13 0.87s, v2.14 1.43s')
    fireEvent.click(within(answers as HTMLElement).getByRole('button', { name: 'Fix the N+1 query' }))
    await act(async () => { vi.advanceTimersByTime(1400) })
    expect(answers.querySelector('.hd-working')).toBeNull()
    expect([...answers.querySelectorAll('.hd-stat-value')].map((value) => value.textContent)).toEqual(['1.43s', '47', '830ms', '3'])
    expect(answers.textContent).toContain('Patched and verified')
    vi.useRealTimers()

    // The sidebar: Kirill's and Steve's tasks, each with its owner's face; a tap opens one.
    const sidebar = visual('sidebar')
    expect([...sidebar.querySelectorAll('.hd-task-title')].map((title) => title.textContent)).toEqual([
      'Checkout latency', 'Fix checkout N+1', 'Team Servers', 'iOS server codes', 'Desktop sign-in', 'Agent sign-in', 'iOS Overlay Layout', 'iOS Send Fixes', 'Activity Feed Design', '11labs Mobile', 'Mobile Voice',
    ])
    // The working mark on each task at work, and on the task its working subtask is under.
    expect([...sidebar.querySelectorAll('.hd-task')].filter((task) => task.querySelector('.hd-spinner')).map((task) => task.querySelector('.hd-task-title')!.textContent))
      .toEqual(['Checkout latency', 'Fix checkout N+1', 'Team Servers', 'iOS server codes'])
    expect(sidebar.querySelector('.hd-task[data-active]')!.textContent).toContain('Checkout latency')
    fireEvent.click(within(sidebar as HTMLElement).getByRole('button', { name: /iOS server codes/ }))
    expect(sidebar.querySelector('.hd-task[data-active]')!.textContent).toContain('iOS server codes')
    for (const image of sidebar.querySelectorAll('img')) expect(existsSync(`public${image.getAttribute('src')}`), image.getAttribute('src')!).toBe(true)

    // The permissions card: Admin only, Developers, and Marketing; Vercel is split; non-clickable.
    const cluster = container.querySelector('.cluster-card')!
    expect([...cluster.querySelectorAll('.cluster-group-label')].map((label) => label.textContent)).toEqual(['Admin only', 'Developers', 'Marketing'])
    expect([...cluster.querySelectorAll('[data-service="vercel"]')].map((item) => item.textContent)).toEqual(['Vercel deploys', 'Vercel logs'])
    expect(cluster.querySelectorAll('button')).toHaveLength(0)
    expect(cluster.textContent).not.toMatch(/Coming soon|Happy Cluster/)


    // The phone: a still at 2x and 3x, below the first screen, sized and described.
    const phone = visual('mobile').querySelector('img')!
    expect(phone.getAttribute('loading')).toBe('lazy')
    expect(phone.alt.length).toBeGreaterThan(40)
    for (const file of phone.getAttribute('srcset')!.split(', ').map((entry) => entry.split(' ')[0])) {
      for (const type of ['webp', 'avif']) expect(existsSync(`public${file.replace('.webp', `.${type}`)}`), file).toBe(true)
    }
    // No store badges under the phone's words: they are in the hero and under Get Happy.
    expect(container.querySelector('.one-feature .store-button')).toBeNull()
  })

  it('stands on one gradient surface, with no panels', () => {
    const { container } = render(<DesktopApp />)
    const shell = container.querySelector('.happy-home')!

    expect(shell.firstElementChild?.className).toBe('home-grain')
    expect(container.querySelector('.one-grain, .one-value-panel, .one-stage-grain')).toBeNull()
  })

  it('explains each feature in a sentence or two of about the same length', () => {
    const { container } = render(<DesktopApp />)
    const bodies = [...container.querySelectorAll('.one-feature-copy > p')].map((body) => body.textContent!)
    // The rows link nowhere but the phone's store badges; the phone app's page keeps its footer link,
    // under the name people search for.
    expect([...container.querySelectorAll('.one-feature a')].every((link) => link.matches('.store-button'))).toBe(true)
    expect(container.textContent).not.toMatch(/Pair your phone/)
    expect([...container.querySelectorAll('a[href="/mobile-app/"]')].map((link) => link.textContent)).toContain('Claude Code mobile app')
    const lengths = bodies.map((body) => body.length)

    expect(bodies).toHaveLength(5)
    expect(Math.min(...lengths)).toBeGreaterThanOrEqual(90)
    expect(Math.max(...lengths)).toBeLessThanOrEqual(170)
  })

  it('does not claim a relay that only sees ciphertext or sessions already on the phone', () => {
    const { container } = render(<DesktopApp />)

    expect(container.textContent).not.toMatch(/ciphertext|already on your phone/i)
  })

  it('switches headline and palette from the URL, falling back to the first of each', () => {
    try {
      window.history.replaceState(null, '', '/?hero=4&palette=ocean')
      const { container, unmount } = render(<DesktopApp />)
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('AI work, out of private chats.')
      expect(container.querySelector('.happy-home')?.getAttribute('data-palette')).toBe('ocean')
      unmount()

      window.history.replaceState(null, '', '/?hero=9&palette=neon')
      const second = render(<DesktopApp />)
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(DEFAULT_HEADLINE)
      expect(second.container.querySelector('.happy-home')?.getAttribute('data-palette')).toBe('lavender')
    } finally {
      window.history.replaceState(null, '', '/')
    }
  })

  it('puts the colour in big swells at the sides, the top right, and the bottom left', async () => {
    const { HOME_SURFACE } = await import('./GrainGradient')
    const { wide, phone } = HOME_SURFACE

    // No band along the top, and none along the bottom: the bottom left corner instead.
    expect(wide.ends).toEqual([0, 0, 0, 0])
    expect(wide.corners).toEqual([0, expect.any(Number), expect.any(Number), 0])
    expect(Math.min(wide.corners[1], wide.corners[2])).toBeGreaterThanOrEqual(400)
    expect(wide.tall).toEqual([1, 1, expect.any(Number), 1])
    expect(wide.tall![2]).toBeGreaterThan(1.5)
    expect(wide.sides[1]).toBeGreaterThan(0)
    // Phones: the two recorded corners, out of the content.
    expect(phone).toEqual({ topRight: expect.any(Number), bottomLeft: expect.any(Number) })
  })

  it('chooses the shader or the still before the first paint, and never shows both', async () => {
    const { container } = render(<DesktopApp />)
    const corners = [...container.querySelectorAll<HTMLElement>('.home-grain > .grain-corner')]
    const css = readFileSync('src/grain-gradient.css', 'utf8')
    const head = readFileSync('index.html', 'utf8')

    // The head decides, before the stylesheet: wider than a phone, only on a GPU, and never with
    // reduced motion. Phones never start WebGL: it crashed some of them.
    expect(head).toMatch(/const wide = !matchMedia\('\(max-width: 699\.98px\)'\)\.matches/)
    expect(head).toMatch(/const likely = wide && /)
    expect(head).toMatch(/failIfMajorPerformanceCaveat: true[\s\S]*dataset\.grain = 'shader'[\s\S]*<\/head>/)
    expect(head).toMatch(/\(prefers-reduced-motion: reduce\)/)
    // Otherwise it preloads the still's top right corner, never the bottom left.
    expect(head).toMatch(/else if \(wide\) \{[\s\S]*rel: 'preload', as: 'image', href: `\/video\/grain\/\$\{still\}\.avif`/)
    expect(head).not.toMatch(/bottom-left/)
    // The still: each corner a square of 1.8 of the shader's own radii, its recording a
    // background the shader's pages never fetch.
    expect(corners.map((corner) => [corner.dataset.corner, corner.style.getPropertyValue('--wide')])).toEqual([['top-right', '1044px'], ['bottom-left', '900px']])
    // The bottom left is taller than it is wide, up the left edge beside the close; its still is as tall.
    expect(corners.map((corner) => corner.style.getPropertyValue('--wide-height'))).toEqual(['1044px', '1980px'])
    const stills = [...css.matchAll(/html:not\(\[data-grain\]\) [^{]+\{ background-image: image-set\(url\((\S+)\) 1x, url\((\S+)\) 2x\); \}/g)]
    expect(stills).toHaveLength(4)
    for (const [, one, two] of stills) for (const file of [one, two]) expect(existsSync(`public${file}`), file).toBe(true)
    expect(css.match(/url\(/g)).toHaveLength(8)
    // No stand-in drawn in CSS: the still is the shader's own frame, with or without scripts.
    expect(readFileSync('src/happy-home.css', 'utf8') + readFileSync('src/site-theme.css', 'utf8')).not.toMatch(/scripting: none|stand-in/)
    // The worker starts only where the head chose the shader, and nothing starts another.
    const renderer = readFileSync('src/grainGradientRenderer.ts', 'utf8')
    expect(renderer).toMatch(/dataset\.grain === 'shader'\s+\? new Worker\(/)
    expect(renderer.match(/new Worker\(/g)).toHaveLength(1)
    expect(renderer).toMatch(/delete document\.documentElement\.dataset\.grain/)
  })

  it('plays the phone corners recorded, at 2x or 3x as the screen draws them, on a still of their first frame', () => {
    const container = document.createElement('div')
    container.innerHTML = renderPath('/')
    const sources = [...container.querySelectorAll('.home-grain .grain-corner source')]
    // A still of each corner's frame 0, light and dark, at both sizes.
    expect(sources).toHaveLength(4)
    for (const source of sources) {
      const files = source.getAttribute('srcset')!.split(', ').map((entry) => entry.split(' ')[0])
      expect(files.map((file) => file.replace(/.*-(\dx)\.avif$/, '$1'))).toEqual(['2x', '3x'])
      for (const file of files) expect(existsSync(`public${file}`), file).toBe(true)
    }
    // Each still's movie, at the same sizes.
    for (const corner of ['top-right', 'bottom-left']) for (const scheme of ['light', 'dark']) for (const size of ['2x', '3x']) {
      expect(existsSync(`public/video/grain/${corner}-${scheme}-${size}.mp4`), `${corner}-${scheme}-${size}`).toBe(true)
    }
    expect(readFileSync('src/GrainGradient.tsx', 'utf8')).toMatch(/-\$\{tier\(size\)\.name\}\.mp4/)
  })

  it('draws the shader near the page\'s ends, in one context off the main thread, its two halves blended across the middle', async () => {
    const { grainGradientFragmentShader } = await import('./grainGradientShader')
    const renderer = readFileSync('src/grainGradientRenderer.ts', 'utf8')
    const worker = readFileSync('src/grainGradientWorker.ts', 'utf8')
    // The main thread shows the worker's frames: it has no clock and no WebGL of its own.
    expect(renderer).not.toMatch(/requestAnimationFrame|setInterval|'webgl'|transferControlToOffscreen/)
    // Only on a GPU: software WebGL would spend seconds of CPU on it. And one context for the
    // visit: Chromium loses a worker's oldest once it has more than four.
    expect(worker).toMatch(/failIfMajorPerformanceCaveat: true/)
    expect(worker.match(/getContext\(/g)).toHaveLength(1)
    // The time is the same on every row, so no swell tears; the colour fades out instead.
    expect(grainGradientFragmentShader).toMatch(/float t = \.1 \* \(u_time \+ 7\.\);/)
    expect(grainGradientFragmentShader).toMatch(/colour \*= fade;/)
    // Drawn into canvases that scroll with the page: nothing listens to the scroll.
    expect(renderer).not.toMatch(/'scroll'/)
    // A hard switch between the halves' noise drew a vertical line wherever colour crossed the middle.
    expect(grainGradientFragmentShader).toMatch(/float right = smoothstep\(/)
    expect(grainGradientFragmentShader).not.toMatch(/step\(\.5 \* width, css\.x\)/)
    // The grain never moves: a piece that does bakes it once, and each frame works out only the
    // colour's shape. A frame drawn once is drawn in one pass.
    expect(grainGradientFragmentShader).toMatch(/if \(u_pass == 1\.\) \{/)
    expect(grainGradientFragmentShader).toMatch(/if \(u_pass == 2\.\) \{\s+vec4 baked = texture2D\(u_grain/)
    expect(worker).toMatch(/animate \? bakedFor\(rect, near\) : undefined/)
  })

  it('ignores the variants in the URL outside the dev server, and never loads the switcher', () => {
    vi.stubEnv('DEV', false)
    try {
      window.history.replaceState(null, '', '/?hero=4&palette=ocean')
      const { container } = render(<DesktopApp />)
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(DEFAULT_HEADLINE)
      expect(container.querySelector('.happy-home')?.getAttribute('data-palette')).toBe('lavender')
      expect(screen.queryByRole('form', { name: 'Homepage variants' })).toBeNull()
    } finally {
      vi.unstubAllEnvs()
      window.history.replaceState(null, '', '/')
    }
  })

  it('flips the variants live from the dev switcher', async () => {
    render(<DesktopApp />)
    const switcher = await screen.findByRole('form', { name: 'Homepage variants' })

    expect(within(switcher).queryByRole('combobox', { name: 'Surface' })).toBeNull()
    fireEvent.change(within(switcher).getByRole('combobox', { name: 'Hero' }), { target: { value: '5' } })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Happy')
    expect(screen.getByText('One place for your team and its agents.')).toBeTruthy()
    expect(window.location.search).toBe('?hero=5')
    fireEvent.change(within(switcher).getByRole('combobox', { name: 'Hero' }), { target: { value: HERO_DEFAULT } })
    expect(window.location.search).toBe('')
  })

  it('ends on Get Happy and its downloads, then a live walkthrough: the meme, Cal.com\'s modal, and where else to find us', () => {
    vi.useFakeTimers()
    const { container } = render(<DesktopApp />)
    const closing = container.querySelector('.one-cta')!

    expect([...closing.children].map((child) => child.className || child.tagName)).toEqual([
      'H2', 'one-download-actions', 'one-cta-or', 'one-cta-second', 'one-cta-meme', 'one-cta-demo', 'one-cta-talk',
    ])
    expect([...closing.querySelectorAll('h2')].map((heading) => heading.textContent)).toEqual(['Get Happy', 'Book a live walkthrough with us'])
    expect(closing.querySelector('.one-cta-or')?.textContent).toBe('or')
    expect(closing.querySelector('.one-download-actions')?.textContent).not.toMatch(/brew/i)
    const demo = closing.querySelector<HTMLElement>('.one-cta-demo a')!
    expect(demo.getAttribute('role')).toBe('button')
    expect(demo.getAttribute('href')).toBe('https://cal.com/bra1ndump/30min')
    // Cal.com's booking page loads once the page is idle (other renders here have started it already), or when a visitor reaches for the button.
    act(() => { vi.advanceTimersByTime(1000) })
    fireEvent.pointerEnter(demo)
    expect(document.querySelectorAll('script[src="https://app.cal.com/embed/embed.js"]')).toHaveLength(1)
    type Queued = [string, { action?: string; callback?: () => void; calLink?: string; type?: string; options?: object; config?: object }]
    const queued = () => window.Cal!.ns!.demo.q as Queued[]
    expect(queued().map(([name]) => name)).toEqual(['init', 'ui', 'on', 'on', 'on', 'preload'])
    expect(queued().find(([name]) => name === 'preload')).toEqual(['preload', { calLink: 'bra1ndump/30min', type: 'modal', options: { prerenderIframe: true } }])
    const modals = () => queued().filter(([name]) => name === 'modal')
    // Clicked before the booking page has loaded: the button spins, and the modal opens once it has; the page goes nowhere.
    expect(fireEvent.click(demo)).toBe(false)
    expect(demo.getAttribute('aria-busy')).toBe('true')
    expect(modals()).toEqual([])
    act(() => { queued().find(([name, options]) => name === 'on' && options.action === 'linkReady')![1].callback!() })
    expect(demo.hasAttribute('aria-busy')).toBe(false)
    expect(modals()).toEqual([['modal', { calLink: 'bra1ndump/30min', config: { layout: 'month_view', 'ui.color-scheme': 'light' } }]])
    expect(queued().filter(([name]) => name === 'on').map(([, options]) => options.action)).toEqual(['linkReady', 'bookingSuccessfulV2', 'linkFailed'])
    // Loaded, a click opens it at once. Set up once, however often it is opened; a new tab gets Cal.com's own page.
    fireEvent.click(demo)
    expect(demo.hasAttribute('aria-busy')).toBe(false)
    expect(modals()).toHaveLength(2)
    expect(queued().filter(([name]) => name === 'init')).toHaveLength(1)
    expect(document.querySelectorAll('script[src="https://app.cal.com/embed/embed.js"]')).toHaveLength(1)
    expect(fireEvent.click(demo, { metaKey: true })).toBe(true)
    expect(modals()).toHaveLength(2)
    vi.useRealTimers()

    // Kirill, Steve and the Discord, right under the button.
    const talk = closing.querySelector('.one-cta-talk')!
    expect(talk.getAttribute('data-analytics-location')).toBe('closing')
    expect([...talk.querySelectorAll('a')].map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['@bra1n_dump', 'https://x.com/bra1n_dump'], ['@Ex3NDR', 'https://x.com/Ex3NDR'], ['Discord', 'https://discord.gg/fX9WBAhyfD'],
    ])
    expect(closing.textContent).not.toMatch(/founder|Happy Cloud|MORE MEMES/i)
  })

  it('opens on one of the three memes, lazily, its labels as text, and a click shows the next', () => {
    const labels = {
      boyfriend: ['just asking your Happy agent to set itself up', 'you', 'us, trying to give you a live demo'],
      cat: ['YOU SAID SETUP WAS EASY', 'I said easyish'],
      buttons: ['Get Happy', 'Book a live walkthrough', 'you, right now'],
    }
    // The button's words go with the meme showing, and always say what it books.
    const buttons = { boyfriend: 'Fine, show me the walkthrough', cat: 'Get the easy version: a walkthrough', buttons: 'You know what I want you to press' }
    const order = Object.keys(labels) as (keyof typeof labels)[]
    const { container } = render(<DesktopApp />)
    const meme = container.querySelector<HTMLElement>('.one-cta-meme')!
    const name = meme.dataset.meme as keyof typeof labels
    expect(order).toContain(name)
    const shows = (which: keyof typeof labels) => {
      const picture = meme.querySelector('img')!
      expect(meme.dataset.meme).toBe(which)
      const demo = container.querySelector('.one-cta-demo a')!
      expect(demo.textContent).toBe(buttons[which])
      expect(demo.getAttribute('aria-label')).toBe(which === 'buttons' ? 'You know what I want you to press: book a live walkthrough' : null)
      expect(picture.getAttribute('loading')).toBe('lazy')
      expect(picture.getAttribute('src')).toBe(`/img/happy-one/cta/${which}.webp`)
      expect(Number(picture.getAttribute('width'))).toBeGreaterThan(0)
      expect(picture.alt.length).toBeGreaterThan(40)
      expect([...meme.querySelectorAll('.one-cta-meme-frame > span')].map((label) => label.textContent)).toEqual(labels[which])
    }
    shows(name)
    for (const file of order) expect(existsSync(`public/img/happy-one/cta/${file}.webp`), file).toBe(true)
    // The meme is a button, with no hint beside it.
    const frame = within(meme).getByRole('button')
    expect(frame.getAttribute('aria-label')).toMatch(/Show another meme\.$/)
    expect(meme.querySelector('figcaption')).toBeNull()
    // Each click shows the next, around and back to the first.
    for (let step = 1; step <= order.length; step++) {
      fireEvent.click(frame)
      shows(order[(order.indexOf(name) + step) % order.length])
    }
    // A page mounted again in the same visit opens on the same one, and the served page on the first.
    cleanup()
    expect(render(<DesktopApp />).container.querySelector<HTMLElement>('.one-cta-meme')?.dataset.meme).toBe(name)
    expect(renderPath('/')).toContain('data-meme="boyfriend"')
  })

  it('does not mount the social-preview stars line by default', () => {
    const { container } = render(<DesktopApp />)

    expect(container.querySelector('.one-social-stars')).toBeNull()
    expect(container.querySelector('[data-social-preview]')).toBeNull()
  })

  it('is the homepage, and the old /desktop URL still lands on it', () => {
    const { unmount } = render(<Router pathname="/" />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(DEFAULT_HEADLINE)
    unmount()

    render(<Router pathname="/desktop/" />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(DEFAULT_HEADLINE)
  })

  it('still answers on the old /happy2 and /tmp/happy-one URLs', () => {
    const { unmount } = render(<Router pathname="/happy2/" />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(DEFAULT_HEADLINE)
    unmount()

    const second = render(<Router pathname="/tmp/happy-one/" />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(DEFAULT_HEADLINE)
    second.unmount()

    render(<Router pathname="/happy2/docs/quick-start/" />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/quick start/i)
  })

  it('still serves the desktop docs at their old /desktop/docs URLs', () => {
    const { unmount } = render(<Router pathname="/desktop/docs/" />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/welcome/i)
    unmount()

    render(<Router pathname="/desktop/docs/guides/terminal/" />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/original happy cli/i)
  })
})

describe('site footer', () => {
  afterEach(() => {
    cleanup()
  })

  it('says what we build on every page, and names us on all but the homepage, whose close does', () => {
    for (const pathname of ['/', '/docs/', '/welcome/', '/privacy/']) {
      const { unmount } = render(<Router pathname={pathname} />)
      const footer = screen.getByRole('contentinfo')

      expect(footer.textContent).toMatch(/we build interfaces around agents/i)
      if (pathname === '/') {
        expect(within(footer).queryByRole('link', { name: '@Ex3NDR' })).toBeNull()
        expect(within(footer).queryByRole('link', { name: '@bra1n_dump' })).toBeNull()
        expect(screen.getAllByRole('link', { name: /@Ex3NDR on Twitter/ })).toHaveLength(1)
      } else {
        expect(within(footer).getByRole('link', { name: '@Ex3NDR' })).toBeTruthy()
        expect(within(footer).getByRole('link', { name: '@bra1n_dump' })).toBeTruthy()
      }
      unmount()
    }
  })

  it('keeps a quiet link to the original Happy CLI docs on every page but the homepage', () => {
    for (const pathname of ['/docs/', '/welcome/', '/privacy/']) {
      const { unmount } = render(<Router pathname={pathname} />)
      expect(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Original Happy CLI' }).getAttribute('href')).toBe('/docs/')
      unmount()
    }

    render(<Router pathname="/" />)
    expect(within(screen.getByRole('contentinfo')).queryByRole('link', { name: 'Original Happy CLI' })).toBeNull()
  })

  it('credits the device artwork only where it appears', () => {
    const { unmount } = render(<Router pathname="/" />)
    expect(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Credits' })).toBeTruthy()
    unmount()

    render(<Router pathname="/docs/" />)
    expect(within(screen.getByRole('contentinfo')).queryByRole('link', { name: 'Credits' })).toBeNull()
  })
})

describe('site header', () => {
  afterEach(() => {
    cleanup()
    window.scrollY = 0
  })

  it('draws its hairline only once the page has scrolled', () => {
    window.scrollY = 0
    const { container } = render(<Router pathname="/" />)
    const header = container.querySelector('.site-header-wrap')!

    expect(header.hasAttribute('data-scrolled')).toBe(false)
    act(() => {
      window.scrollY = 240
      document.dispatchEvent(new Event('scroll'))
    })
    expect(header.hasAttribute('data-scrolled')).toBe(true)
    act(() => {
      window.scrollY = 0
      document.dispatchEvent(new Event('scroll'))
    })
    expect(header.hasAttribute('data-scrolled')).toBe(false)
  })

  it('keeps its header out of sight until the name has scrolled up past it', () => {
    const watching = new Map<Element, IntersectionObserverCallback>()
    vi.stubGlobal('IntersectionObserver', class {
      constructor(private callback: IntersectionObserverCallback) {}
      observe(target: Element) { watching.set(target, this.callback) }
      disconnect() {}
    })
    const { container } = render(<DesktopApp />)
    const shell = container.querySelector('.happy-home')!
    const heading = watching.get(container.querySelector('#one-heading')!)!
    const report = (isIntersecting: boolean, bottom: number) => act(() => heading(
      [{ isIntersecting, boundingClientRect: { bottom }, rootBounds: { top: 60 } } as unknown as IntersectionObserverEntry], {} as IntersectionObserver))

    expect(shell.hasAttribute('data-header-shown')).toBe(false)
    report(true, 164)
    expect(shell.hasAttribute('data-header-shown')).toBe(false)
    report(false, 40)
    expect(shell.hasAttribute('data-header-shown')).toBe(true)
    report(true, 90)
    expect(shell.hasAttribute('data-header-shown')).toBe(false)
    // As jsdom has it, for the tests after this one.
    vi.stubGlobal('IntersectionObserver', undefined)
  })

  it('is the same plain header on every page, without a product switch', () => {
    for (const pathname of ['/', '/docs/', '/quick-start/']) {
      const { unmount } = render(<Router pathname={pathname} />)
      const navigation = screen.getByRole('navigation', { name: 'Primary navigation' })

      expect(screen.queryByRole('group', { name: 'Choose a product' })).toBeNull()
      expect(within(navigation).getAllByRole('link').map((link) => link.textContent)).toEqual(['Docs', '24k'])
      expect(within(navigation).getByRole('link', { name: 'Happy on GitHub, 24,895 stars' })).toBeTruthy()
      expect(within(navigation).getByRole('link', { name: 'Docs' }).getAttribute('href')).toBe('/welcome/')
      unmount()
    }
  })
})
