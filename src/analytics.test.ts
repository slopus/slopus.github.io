import { describe, expect, it } from 'vitest'
import { clickEvent } from './analytics'
import { APP_STORE_LINK, GOOGLE_PLAY_LINK } from './StoreButtons'

function link(href: string | null, data: Record<string, string> = {}) {
  const element = document.createElement('a')
  if (href) element.href = href
  Object.assign(element.dataset, data)
  return element
}

describe('analytics click events', () => {
  it('names downloads by platform and Mac chip, before and after the release lookup', () => {
    expect(clickEvent(link(null, { downloadPlatform: 'macos', downloadArch: 'arm64' })))
      .toEqual(['download_click', { platform: 'macos', arch: 'arm64' }])
    expect(clickEvent(link('https://github.com/slopus/happy-desktop/releases/download/v0.0.90/Happy-0.0.90-x64.exe', { downloadPlatform: 'windows', downloadArch: 'x64' })))
      .toEqual(['download_click', { platform: 'windows', arch: 'x64' }])
    expect(clickEvent(link('https://github.com/slopus/happy-desktop/releases/latest')))
      .toEqual(['download_click', { platform: 'all' }])
  })

  it('names which download button was clicked, and where it sits on the page', () => {
    const section = document.createElement('div')
    section.dataset.analyticsLocation = 'hero'
    const primary = link('https://github.com/slopus/happy-desktop/releases/latest', { downloadPlatform: 'macos', downloadArch: 'x64', analyticsButton: 'primary' })
    const other = link('https://github.com/slopus/happy-desktop/releases/latest', { downloadPlatform: 'linux', analyticsButton: 'other-platforms' })
    const store = link(APP_STORE_LINK)
    section.append(primary, other, store)
    expect(clickEvent(primary)).toEqual(['download_click', { platform: 'macos', arch: 'x64', button: 'primary', location: 'hero' }])
    expect(clickEvent(other)).toEqual(['download_click', { platform: 'linux', button: 'other-platforms', location: 'hero' }])
    expect(clickEvent(store)).toEqual(['store_click', { store: 'ios', location: 'hero' }])
  })

  it('names the releases page, with where its link sits', () => {
    const section = document.createElement('div')
    section.dataset.analyticsLocation = 'hero'
    const releases = link('/releases/')
    section.append(releases)
    expect(clickEvent(releases)).toEqual(['releases_click', { location: 'hero' }])
    expect(clickEvent(link('/releases/'))).toEqual(['releases_click', {}])
  })

  it('names the store and GitHub links', () => {
    expect(clickEvent(link(APP_STORE_LINK))).toEqual(['store_click', { store: 'ios' }])
    expect(clickEvent(link(GOOGLE_PLAY_LINK))).toEqual(['store_click', { store: 'android' }])
    expect(clickEvent(link('https://github.com/slopus/happy'))).toEqual(['github_click', { repository: 'slopus/happy' }])
    expect(clickEvent(link('/welcome/'))).toBeNull()
  })

  it('names the links to us: whose Twitter, or the Discord', () => {
    expect(clickEvent(link('https://x.com/Ex3NDR'))).toEqual(['talk_click', { channel: 'twitter', handle: 'Ex3NDR' }])
    expect(clickEvent(link('https://discord.gg/fX9WBAhyfD'))).toEqual(['talk_click', { channel: 'discord' }])
  })
})
