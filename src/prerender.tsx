import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { documents } from './documents'
import { documentHref, HAPPY, HAPPY_DESKTOP } from './products'
import { Router } from './Router'
import { registerSitePages } from './sitePagesChunk'
import * as sitePages from './sitePages'
import { productionChangelogEntries, changelogSharePath } from './changelog'

registerSitePages(sitePages)

// scripts/generate-static-routes.mjs reads the docs registry and the page metadata
// from this bundle instead of keeping its own copies.
export { documentHeading, documents } from './documents'
export { documentHref, HAPPY, HAPPY_DESKTOP } from './products'
export { metadataForPath } from './Router'
export { defaultSocialImage, socialImageUrl, socialVideoTags } from './siteMetadata'
export { productionChangelogEntries, changelogSharePath, changelogEntryMetadata } from './changelog'

/**
 * Pages whose full text must be in the served HTML, not only after the app
 * loads. The homepage ships its hero, features, and downloads; the device's own
 * download platform and the demo videos take over once it hydrates. /releases/ ships
 * the Stable downloads and /releases/preview/ the Preview's; Preview and the release versions load from GitHub. The plugin directory reads the plugin's website, terms, and privacy
 * URLs without running JavaScript. Every docs page, Vision included, ships its
 * text so shared links and crawlers that do not run JavaScript see it. The
 * client hydrates this markup in place.
 */
export const prerenderedPaths = [
  '/', '/releases/', '/releases/preview/', '/plugins/', '/plugins/memes/', '/plugins/privacy/', '/plugins/terms/',
  ...documents.map((document) => documentHref(document.product === 'desktop' ? HAPPY_DESKTOP : HAPPY, document.path)),
  ...productionChangelogEntries.map(changelogSharePath),
]

export function renderPath(pathname: string) {
  return renderToString(
    <StrictMode>
      <Router pathname={pathname} />
    </StrictMode>,
  )
}
