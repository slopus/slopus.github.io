import type { ProductKey } from './products'

export interface PageMetadata {
  title: string
  description: string
  canonicalPath: string
  socialTitle?: string
  socialDescription?: string
  twitterDescription?: string
  robots?: string
  socialImage?: Readonly<{ path: string; width: number; height: number; alt: string }>
  /** An MP4 that iMessage, Discord and Telegram play in the link preview, over socialImage as its poster. */
  socialVideo?: Readonly<{ path: string; width: number; height: number }>
}

/**
 * The desktop app's social card, the screenshot described in docs/happy-one-demo.md.
 * Every page without its own card shares it, the original CLI docs included.
 */
export const defaultSocialImage = {
  path: '/og/happy-home-v32.png', width: 1200, height: 630,
  alt: 'Happy, All-in-one workspace for you, your agents, and your team, Free and open source, 24k GitHub stars, and macOS, Windows, Linux, iOS and Android, beside Happy Desktop’s window, its sidebar of bots and tasks and a task’s chat where the agent’s fix is verified, and the Happy phone app, where Steve has just tapped Fix the N+1 query under a chart of checkout latency by release, on the homepage’s lavender gradient.',
} as const

/**
 * The homepage's preview video, whose first frame is defaultSocialImage: the gradient drifts, the
 * agent works and the fix's subtask comes into the task list (notes/og/home-card.mjs). Only / and
 * the pages that redirect there carry it; the pages that share the card do not.
 */
export const homepageSocialVideo = { path: '/video/happy-home-og.mp4', width: 1200, height: 630 } as const

/**
 * X, Slack and iMessage cache a preview by its image URL. Bump this after redrawing the
 * cards, so links shared before show the new ones.
 */
export const SOCIAL_IMAGE_VERSION = 17

/** The absolute og:image and twitter:image URL of a card, with its cache-busting version. */
export function socialImageUrl(image: Readonly<{ path: string }>) {
  return `https://happy.engineering${image.path}?v=${SOCIAL_IMAGE_VERSION}`
}

/**
 * A desktop doc's own card: its title beside its figure, at /og/<path with dashes>.png.
 * notes/og/cards.py draws them; the build fails if one is missing. A post with a video
 * has a frame of the video there instead, 1200 wide at the video's aspect ratio.
 */
export function documentSocialImage(
  path: string,
  heading: string,
  video?: PageMetadata['socialVideo'],
): NonNullable<PageMetadata['socialImage']> {
  return {
    path: `/og/${path.replace(/\//g, '-')}.png`, width: 1200,
    height: video ? Math.round((1200 * video.height) / video.width) : 630,
    alt: `${heading} — Happy Engineering`,
  }
}

/** A video's absolute URL. Previews fetch it by its path, so a new cut gets a new file name. */
export function socialVideoUrl(video: Readonly<{ path: string }>) {
  return `https://happy.engineering${video.path}`
}

/**
 * The og:video tags, after og:image: iMessage downloads and loops the file, and Discord plays it
 * because og:type is video.other. Served as MP4 over HTTPS; see docs/og-video.md.
 */
export function socialVideoTags(video: NonNullable<PageMetadata['socialVideo']>): [string, string][] {
  const url = socialVideoUrl(video)
  return [
    ['og:video', url],
    ['og:video:secure_url', url],
    ['og:video:type', 'video/mp4'],
    ['og:video:width', String(video.width)],
    ['og:video:height', String(video.height)],
  ]
}

/**
 * The homepage is the Happy desktop app's page. Keep index.html, which crawlers
 * read for /, and scripts/generate-static-routes.mjs in sync.
 */
export const homepageMetadata: PageMetadata = {
  title: 'Happy — All-in-one workspace for you, your agents, and your team',
  description:
    'Run Claude, Codex, Grok, and Gemini on the plans you already pay for. Open source, runs on your machine, with iOS and Android apps and a shared server for your team.',
  canonicalPath: '/',
  socialVideo: homepageSocialVideo,
}

/** The original Happy CLI docs. Kept at their URLs, in maintenance mode. */
export const docsMetadata: PageMetadata = {
  title: 'Happy (formerly Happy Coder) CLI Docs: Now Happy Desktop',
  description:
    'Docs for the original Happy CLI, a phone remote for Claude Code and Codex. Happy (formerly Happy Coder) is now a desktop app for Claude, Codex, Grok and more.',
  canonicalPath: '/docs/',
}

export const desktopDocsMetadata: PageMetadata = {
  title: 'Happy Docs: Your Team and Its Claude, Codex, Grok, Gemini Agents',
  description:
    'Happy is the open-source app where a team and its agents work in one place: shared tasks, bots, a feed, and permissions, on Claude, Codex, Grok, and Gemini.',
  canonicalPath: '/welcome/',
}

/**
 * Keep the static Pages route in scripts/generate-static-routes.mjs in sync.
 * GitHub Pages redirects /model-benchmarks to /model-benchmarks/, so the
 * canonical is the URL that answers 200.
 */
export const modelBenchmarksMetadata: PageMetadata = {
  title: 'The Trust Me Bro Model Tier List — Happy',
  description: 'A curated AI model tier list, with exact-version evidence from X, strengths, caveats, and head-to-head comparisons. Subjective synthesis, not a lab benchmark.',
  canonicalPath: '/model-benchmarks/',
}

/** Keep the static Pages route in scripts/generate-static-routes.mjs in sync. */
export const releasesMetadata: PageMetadata = {
  title: 'Download Happy: Stable and Preview Releases',
  description: 'Download Happy for macOS, Windows, and Linux, or the Preview that installs as Happy Nightly. Every release is on GitHub.',
  canonicalPath: '/releases/',
}

/** /releases/ opened on Preview, the link to share with early testers. Keep the static Pages route in scripts/generate-static-routes.mjs in sync. */
export const releasesPreviewMetadata: PageMetadata = {
  title: 'Download the Happy Preview',
  description: 'Help us test Happy: the Preview for macOS, Windows, and Linux installs as Happy Nightly, beside Happy.',
  canonicalPath: '/releases/preview/',
}

/**
 * The Vision essay, a docs page that keeps its own title. Titled after
 * content/thesis.md's frontmatter and described by its bullets. Keep the
 * description in src/documents.ts and scripts/generate-static-routes.mjs in sync.
 */
export const thesisMetadata: PageMetadata = {
  title: 'Vision — Happy',
  description: 'What Happy is betting on: one primary agent, chat that left the chat, phone first, one harness, open source with no lock-in, and a company that runs on one app.',
  canonicalPath: '/vision/',
}

/**
 * The plugin pages are the public listing URLs in OpenAI's plugin directory, so
 * keep these paths stable. Keep scripts/generate-static-routes.mjs in sync.
 */
export const pluginsMetadata: PageMetadata = {
  title: 'Plugins — Happy',
  description: 'Plugins by Happy for ChatGPT and Codex.',
  canonicalPath: '/plugins/',
}

export const memesPluginMetadata: PageMetadata = {
  title: 'Happy Memes — Turn any moment into a meme',
  description: 'Make funny, postable image memes about news, launches, trends, and everyday moments. A skills-only plugin for ChatGPT and Codex.',
  canonicalPath: '/plugins/memes/',
}

export const pluginPrivacyMetadata: PageMetadata = {
  title: 'Plugin Privacy Policy — Happy',
  description: 'Privacy policy for Happy plugins for ChatGPT and Codex, including Happy Memes.',
  canonicalPath: '/plugins/privacy/',
}

export const pluginTermsMetadata: PageMetadata = {
  title: 'Plugin Terms of Use — Happy',
  description: 'Terms of use for Happy plugins for ChatGPT and Codex, including Happy Memes.',
  canonicalPath: '/plugins/terms/',
}

export function docsMetadataForProduct(product: ProductKey): PageMetadata {
  return product === 'desktop' ? desktopDocsMetadata : docsMetadata
}

function setMetaContent(selector: string, content: string) {
  document.querySelector<HTMLMetaElement>(selector)?.setAttribute('content', content)
}

export function applyPageMetadata(metadata: PageMetadata) {
  const canonicalUrl = new URL(metadata.canonicalPath, 'https://happy.engineering').toString()
  const socialTitle = metadata.socialTitle ?? metadata.title
  const socialDescription = metadata.socialDescription ?? metadata.description
  const socialImage = metadata.socialImage ?? defaultSocialImage
  const imageUrl = socialImageUrl(socialImage)

  document.title = metadata.title
  setMetaContent('meta[name="description"]', metadata.description)
  setMetaContent('meta[name="robots"]', metadata.robots ?? 'index, follow')
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.setAttribute('href', canonicalUrl)
  setMetaContent('meta[property="og:url"]', canonicalUrl)
  setMetaContent('meta[property="og:title"]', socialTitle)
  setMetaContent('meta[property="og:description"]', socialDescription)
  setMetaContent('meta[property="og:image"]', imageUrl)
  setMetaContent('meta[property="og:image:width"]', String(socialImage.width))
  setMetaContent('meta[property="og:image:height"]', String(socialImage.height))
  setMetaContent('meta[property="og:image:alt"]', socialImage.alt)
  setMetaContent('meta[name="twitter:image"]', imageUrl)
  setMetaContent('meta[name="twitter:image:alt"]', socialImage.alt)
  setMetaContent('meta[name="twitter:title"]', socialTitle)
  setMetaContent(
    'meta[name="twitter:description"]',
    metadata.twitterDescription ?? socialDescription,
  )
  // The served HTML has the video tags only on a page with a video; keep the head matching it.
  setMetaContent('meta[property="og:type"]', metadata.socialVideo ? 'video.other' : 'website')
  document.querySelectorAll('meta[property^="og:video"]').forEach((tag) => tag.remove())
  let previous = document.querySelector('meta[property="og:image:alt"]')
  for (const [property, content] of metadata.socialVideo ? socialVideoTags(metadata.socialVideo) : []) {
    const tag = document.createElement('meta')
    tag.setAttribute('property', property)
    tag.setAttribute('content', content)
    if (previous) previous.after(tag)
    else document.head.append(tag)
    previous = tag
  }
}
