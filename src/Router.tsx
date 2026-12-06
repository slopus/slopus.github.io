import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import DesktopApp from './DesktopApp'
import { loadedSitePages, loadSitePages } from './sitePagesChunk'
import { documentHeading, getDocument, normalizeDocumentPath } from './documents'
import { documentHref, HAPPY, HAPPY_DESKTOP, type Product } from './products'
import { changelogEntryForPath, changelogEntryMetadata } from './changelog'
import { movedAnchor } from './movedAnchors'
import {
  applyPageMetadata,
  docsMetadataForProduct,
  documentSocialImage,
  homepageMetadata,
  memesPluginMetadata,
  modelBenchmarksMetadata,
  pluginPrivacyMetadata,
  pluginsMetadata,
  pluginTermsMetadata,
  releasesMetadata,
  releasesPreviewMetadata,
  thesisMetadata,
  type PageMetadata,
} from './siteMetadata'

/** Plugin directory listing URLs. They must keep resolving once submitted. */
const pluginPageMetadata: Record<string, PageMetadata> = {
  '/plugins': pluginsMetadata,
  '/plugins/memes': memesPluginMetadata,
  '/plugins/privacy': pluginPrivacyMetadata,
  '/plugins/terms': pluginTermsMetadata,
}

const pluginsBack = { href: '/plugins/', label: 'Back to plugins' }

/** Resolves once `pathname` can render: every page but the homepage needs src/sitePages.ts. */
export function preparePath(pathname: string) {
  return normalizedPathname(pathname) === '/' || loadedSitePages() ? Promise.resolve() : loadSitePages()
}

/** Pages that moved. Keep the old URLs working. */
const movedPaths: Record<string, string> = {
  '/recipes': '/recepies',
  '/docs/comparisons/happy-2-vs-buzz': '/comparisons/buzz',
  // The desktop docs lived under /desktop/docs/ (and /happy2/docs/) before they
  // became top-level pages; their index is /welcome/.
  '/desktop/docs': '/welcome',
  '/happy2/docs': '/welcome',
  // The desktop landing lived at /desktop/ (and /happy2/, and unlisted at
  // /tmp/happy-one/) before it became the homepage.
  '/desktop': '/',
  '/happy2': '/',
  '/tmp/happy-one': '/',
  // The Vision essay was published at /thesis/; the blog index lived at /blog/ briefly, with it as its only post.
  '/blog': '/vision',
  '/thesis': '/vision',
  // The WorkOS post was published at /team-sign-in-workos/ before the Blog moved to short URLs.
  '/team-sign-in-workos': '/workos',
  // The old Claude Code tools directory, still in search results.
  '/tools': '/',
  '/tools/agents': '/agents',
}

/** Sections that moved wholesale. The old prefix keeps resolving, path and all. */
const movedPrefixes: Array<[string, string]> = [
  ['/recipes', '/recepies'],
  ['/happy2/docs', ''],
  ['/desktop/docs', ''],
]

/** Google Translate marks <html> and wraps text in <font>; Edge's translator tags what it rewrites. */
function pageTranslated() {
  const html = document.documentElement
  return html.classList.contains('translated-ltr') || html.classList.contains('translated-rtl') || document.querySelector('font[style*="vertical-align"], [_msttexthash]') !== null
}

function normalizedPathname(pathname: string) {
  const trimmed = pathname.replace(/\/+$/, '') || '/'
  const moved = movedPaths[trimmed]

  if (moved) {
    return moved
  }

  for (const [from, to] of movedPrefixes) {
    if (trimmed.startsWith(`${from}/`)) {
      return `${to}${trimmed.slice(from.length)}`
    }
  }

  return trimmed
}

/**
 * The docs page a path names, if any. The original CLI docs keep their /docs
 * prefix; the desktop docs are top-level pages, matched by slug after every
 * fixed route so a docs slug can never shadow one.
 */
function documentForPath(normalizedPath: string): { product: Product; path: string } | undefined {
  const { docsBase } = HAPPY
  if (normalizedPath === docsBase || normalizedPath.startsWith(`${docsBase}/`)) {
    return { product: HAPPY, path: normalizedPath.slice(docsBase.length) }
  }

  const path = normalizeDocumentPath(normalizedPath)
  if (getDocument(HAPPY_DESKTOP.key, path)) {
    return { product: HAPPY_DESKTOP, path }
  }

  return undefined
}

/**
 * The head for a URL. scripts/generate-static-routes.mjs writes the docs pages'
 * served HTML from this too, so the served head and the client agree.
 */
/** A desktop doc's own link preview. The original CLI docs keep the default one. */
function desktopDocumentCard(path: string) {
  const document = getDocument(HAPPY_DESKTOP.key, path)
  return document && documentSocialImage(document.path, documentHeading(document), document.video)
}

export function metadataForPath(pathname: string): PageMetadata {
  const changelogEntry = changelogEntryForPath(pathname)
  if (changelogEntry) return changelogEntryMetadata(changelogEntry)
  const normalizedPath = normalizedPathname(pathname)

  if (normalizedPath === '/') {
    return homepageMetadata
  }

  if (normalizedPath === '/model-benchmarks') {
    return modelBenchmarksMetadata
  }

  if (normalizedPath === '/releases') {
    return releasesMetadata
  }

  if (normalizedPath === '/releases/preview') {
    return releasesPreviewMetadata
  }

  // The Vision essay is a docs page (src/documents.ts) that keeps its own title.
  if (normalizedPath === '/vision') {
    return { ...thesisMetadata, socialImage: desktopDocumentCard('vision') }
  }

  if (pluginPageMetadata[normalizedPath]) {
    return pluginPageMetadata[normalizedPath]
  }

  if (normalizedPath === '/privacy') {
    return {
      title: 'Privacy Policy — Happy',
      description: 'Privacy policy for Happy.',
      canonicalPath: '/privacy/',
    }
  }

  if (normalizedPath === '/terms' || normalizedPath === '/tos') {
    return {
      title: 'Terms of Use — Happy',
      description: 'Terms of use for Happy.',
      canonicalPath: '/terms/',
    }
  }

  const located = documentForPath(normalizedPath)
  const document = located && getDocument(located.product.key, located.path)

  if (located && document) {
    const canonicalPath = documentHref(located.product, document.path)
    const socialImage = located.product === HAPPY_DESKTOP ? desktopDocumentCard(document.path) : undefined
    if (canonicalPath === located.product.docsHome) {
      const metadata = docsMetadataForProduct(located.product.key)
      return socialImage ? { ...metadata, socialImage } : metadata
    }

    return {
      title: document.pageTitle ?? `${documentHeading(document)} — ${located.product.label} Docs`,
      description: document.description || docsMetadataForProduct(located.product.key).description,
      canonicalPath,
      // An unlisted page stays reachable, but out of search results.
      robots: document.hidden ? 'noindex, follow' : undefined,
      socialImage,
      socialVideo: located.product === HAPPY_DESKTOP ? document.video : undefined,
    }
  }

  return {
    title: 'Page not found — Happy',
    description: 'The requested Happy page could not be found.',
    canonicalPath: pathname,
    robots: 'noindex, follow',
  }
}

export function Router({ pathname }: { pathname?: string }) {
  const controlled = pathname !== undefined
  const [currentPathname, setCurrentPathname] = useState(pathname ?? window.location.pathname)
  const normalizedPath = normalizedPathname(pathname ?? currentPathname)

  useEffect(() => {
    if (controlled) {
      return
    }

    // The served HTML carries the route's metadata in production; the dev server
    // always serves the homepage document, so bring the head in line on mount.
    applyPageMetadata(metadataForPath(window.location.pathname))

    // A moved URL should not linger in the address bar once we know where it went.
    const landed = window.location.pathname
    const target = normalizedPathname(landed)

    if (target !== landed.replace(/\/+$/, '')) {
      const canonical = target === '/' ? '/' : `${target}/`
      window.history.replaceState({}, '', `${canonical}${window.location.search}${window.location.hash}`)
    }

    // The page renders after the browser looked for the #fragment, so find it now
    // (README "Download" buttons link to /#download). Web fonts can reflow the page
    // once they load; follow the target then, unless the visitor scrolled meanwhile.
    const fragmentTarget = window.location.hash
      ? document.getElementById(decodeURIComponent(window.location.hash.slice(1)))
      : null
    // Jump without the page's smooth scrolling, so scrollY is final when the fonts check reads it.
    if (fragmentTarget) {
      fragmentTarget.scrollIntoView({ behavior: 'instant' })
      const scrolledTo = window.scrollY
      void document.fonts?.ready.then(() => {
        if (window.scrollY === scrolledTo) fragmentTarget.scrollIntoView({ behavior: 'instant' })
      })
    } else {
      followMovedAnchor(new URL(window.location.href))
    }

    // A section that moved to another page: an old link to it goes on to where it is now.
    function followMovedAnchor(url: URL) {
      const moved = movedAnchor(metadataForPath(url.pathname).canonicalPath, url.hash)
      if (!moved) return false
      const next = new URL(moved, window.location.href)
      void preparePath(next.pathname).then(() => navigateTo(next, true))
      return true
    }

    // An id can start with a digit (#2-the-server), which a CSS selector cannot.
    function fragmentElement(hash: string) {
      return hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    }

    function navigateTo(url: URL, replace = false) {
      const nextPath = normalizedPathname(url.pathname)
      const currentPath = normalizedPathname(window.location.pathname)
      const nextLocation = `${url.pathname}${url.search}${url.hash}`

      if (nextPath === currentPath && url.search === window.location.search && !url.hash) {
        return
      }

      window.history[replace ? 'replaceState' : 'pushState']({}, '', nextLocation)

      if (nextPath !== currentPath) {
        applyPageMetadata(metadataForPath(url.pathname))
        flushSync(() => setCurrentPathname(url.pathname))
        const target = fragmentElement(url.hash)
        if (target) {
          target.scrollIntoView({ behavior: 'instant' })
        } else if (!followMovedAnchor(url)) {
          window.scrollTo({ top: 0 })
          document.querySelector('.document-article')?.scrollTo({ top: 0 })
        }
      } else if (url.hash) {
        const target = fragmentElement(url.hash)
        if (target) target.scrollIntoView()
        else followMovedAnchor(url)
      }
    }

    function internalLink(target: EventTarget | null) {
      const anchor = target instanceof Element ? target.closest<HTMLAnchorElement>('a[href]') : null
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return undefined
      const url = new URL(anchor.href, window.location.href)
      return url.origin === window.location.origin ? url : undefined
    }

    // Reaching for a link to another page starts loading what it needs, its first picture with it,
    // so the page doesn't open with a hole where the picture will be.
    function handleReach(event: Event) {
      const url = internalLink(event.target)
      if (url && normalizedPathname(url.pathname) !== normalizedPathname(window.location.pathname)) {
        void preparePath(url.pathname).then(() => loadedSitePages()?.prefetchFirstPicture(url.pathname))
      }
    }

    function handleClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return
      }

      const target = event.target
      if (!(target instanceof Element)) {
        return
      }

      const anchor = target.closest<HTMLAnchorElement>('a[href]')
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) {
        return
      }

      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) {
        return
      }

      // A translated page no longer matches what React rendered; a client-side render
      // would crash on it, so let the browser load the next page.
      if (pageTranslated() && normalizedPathname(url.pathname) !== normalizedPathname(window.location.pathname)) {
        return
      }

      event.preventDefault()
      void preparePath(url.pathname).then(() => navigateTo(url))
    }

    function handlePopState() {
      const pathname = window.location.pathname
      void preparePath(pathname).then(() => {
        if (window.location.pathname !== pathname) return
        applyPageMetadata(metadataForPath(pathname))
        setCurrentPathname(pathname)
      })
    }

    document.addEventListener('click', handleClick)
    document.addEventListener('pointerover', handleReach, { passive: true })
    document.addEventListener('touchstart', handleReach, { passive: true })
    document.addEventListener('focusin', handleReach)
    window.addEventListener('popstate', handlePopState)

    return () => {
      document.removeEventListener('click', handleClick)
      document.removeEventListener('pointerover', handleReach)
      document.removeEventListener('touchstart', handleReach)
      document.removeEventListener('focusin', handleReach)
      window.removeEventListener('popstate', handlePopState)
    }
  }, [controlled])

  if (normalizedPath === '/') {
    return <DesktopApp />
  }

  const sitePages = loadedSitePages()
  if (!sitePages) {
    throw new Error(`${normalizedPath} renders after preparePath().`)
  }
  const { DocsPage, LegalPage, MemesPluginPage, ModelBenchmarksPage, NotFoundPage, PluginsPage, ReleasesPage } = sitePages

  if (normalizedPath === '/model-benchmarks') {
    return <ModelBenchmarksPage />
  }

  // Each channel has its own URL, so a Preview link can be shared; the toggle swaps them in place.
  if (normalizedPath === '/releases' || normalizedPath === '/releases/preview') {
    const channel = normalizedPath === '/releases' ? 'stable' : 'preview'
    return <ReleasesPage key={channel} initialChannel={channel} />
  }

  if (normalizedPath === '/plugins') {
    return <PluginsPage />
  }

  if (normalizedPath === '/plugins/memes') {
    return <MemesPluginPage />
  }

  if (normalizedPath === '/plugins/privacy') {
    return <LegalPage name="plugins/privacy" back={pluginsBack} />
  }

  if (normalizedPath === '/plugins/terms') {
    return <LegalPage name="plugins/terms" back={pluginsBack} />
  }

  if (normalizedPath === '/privacy') {
    return <LegalPage name="privacy" />
  }

  if (normalizedPath === '/terms' || normalizedPath === '/tos') {
    return <LegalPage name="terms" />
  }

  const changelogEntry = changelogEntryForPath(normalizedPath)
  if (changelogEntry) {
    return <DocsPage product={HAPPY_DESKTOP} path="changelog" changelogPath={normalizedPath} />
  }

  const located = documentForPath(normalizedPath)
  if (located) {
    return <DocsPage product={located.product} path={located.path} />
  }

  return <NotFoundPage />
}
