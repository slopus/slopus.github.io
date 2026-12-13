import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import { DownloadOptions } from './DownloadOptions'

const BREW = 'brew install --cask slopus/tap/happy'
const RELEASES = 'https://github.com/slopus/happy-desktop/releases/download/v0.0.90'
const PREVIEW = 'https://github.com/slopus/happy-desktop/releases/download/v0.0.103-preview.17'

function githubRelease(tag: string, publishedAt: string, names: string[], extra: object = {}) {
  return {
    tag_name: tag, draft: false, prerelease: tag.includes('-preview.'), published_at: publishedAt, ...extra,
    assets: names.map(name => ({ name, browser_download_url: `https://github.com/slopus/happy-desktop/releases/download/${tag}/${name}` })),
  }
}

const nightly = (version: string) => [`Happy-${version}-arm64.dmg`, `Happy-Nightly-${version}-arm64.dmg`, `Happy-Nightly-${version}-x64.dmg`]
// As GitHub lists them: by creation, so preview.9, published first, can follow preview.10.
const GITHUB_RELEASES = [
  githubRelease('v0.0.104-preview.1', '2026-11-03T00:00:00Z', nightly('0.0.104-preview.1'), { draft: true }),
  githubRelease('v0.0.103-preview.16', '2026-11-02T00:26:50Z', nightly('0.0.103-preview.16')),
  githubRelease('v0.0.103-preview.17', '2026-11-02T02:17:26Z', nightly('0.0.103-preview.17')),
  githubRelease('v0.0.102', '2026-10-25T04:26:59Z', nightly('0.0.102')),
]

beforeEach(() => {
  // Exercise the verified direct-download fallback without making live requests.
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
})

function device(userAgent: string, platform = '', maxTouchPoints = 0) {
  vi.stubGlobal('navigator', { userAgent, platform, maxTouchPoints })
}

afterEach(() => {
  cleanup()
  window.getSelection()?.removeAllRanges()
  Reflect.deleteProperty(document, 'execCommand')
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('desktop and mobile downloads', () => {
  it('never shows Homebrew on Windows', () => {
    device('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')
    const { container } = render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    expect(container.querySelector('[data-platform="windows"]')).toBeTruthy()
    expect(screen.queryByText(BREW)).toBeNull()
    expect(screen.queryByRole('button', { name: /Homebrew/ })).toBeNull()
  })

  it.each([
    ['iPhone', 'iPhone', '', 5],
    ['Android', 'Linux; Android 15', '', 5],
    ['iPad desktop mode', 'Macintosh; Intel Mac OS X 10_15_7', 'MacIntel', 5],
  ])('keeps Homebrew and every desktop platform under Other platforms on %s', (_name, ua, platform, touch) => {
    device(ua as string, platform as string, touch as number)
    const { container } = render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    expect(container.querySelector('[data-platform="desktop"]')).toBeTruthy()
    expect(screen.getByText(BREW)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Download Happy for macOS' })).toBeTruthy()
    const other = screen.getByRole('list', { name: 'Other platforms' })
    for (const os of ['macOS', 'Windows', 'Linux']) {
      const link = within(other).getByRole('link', { name: `${os}: all downloads on GitHub` })
      expect(link.getAttribute('href')).toBe('https://github.com/slopus/happy-desktop/releases/latest')
      expect(link.getAttribute('data-analytics-button')).toBe('other-platforms')
    }
  })

  it('keeps the small platform links where the page has no phone apps', () => {
    device('Macintosh')
    render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} mobile={false} />)
    expect(screen.queryByRole('list', { name: 'Other platforms' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Download Happy for Windows' }).getAttribute('data-analytics-button')).toBe('platform-link')
    expect(screen.getByRole('link', { name: 'Download Happy for macOS' }).getAttribute('data-analytics-button')).toBe('primary')
  })

  it.each([['Macintosh', 'macOS', 'Happy-0.0.90-arm64.dmg'], ['X11; Linux x86_64', 'Linux', 'Happy-0.0.90-x64.AppImage']])('uses the right desktop badge for %s', async (ua, label, asset) => {
    device(ua)
    render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    await waitFor(() => expect(screen.getByRole('link', { name: `Download Happy for ${label}` }).getAttribute('href')).toBe(`${RELEASES}/${asset}`))
    expect(Boolean(screen.queryByText(BREW))).toBe(label === 'macOS')
  })

  it('copies the exact cask command', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { userAgent: 'iPhone', platform: '', maxTouchPoints: 5, clipboard: { writeText } })
    render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy Homebrew command' }))
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Copied.'))
    expect(writeText).toHaveBeenCalledWith(BREW)
  })

  it('briefly swaps the copy icon for a checkmark, then resets without selecting text', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { userAgent: 'Macintosh', clipboard: { writeText } })
    render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Copy Homebrew command' })
    const copyPath = button.querySelector('svg[fill="currentColor"] path')?.getAttribute('d')
    expect(copyPath).toBeTruthy()
    await act(async () => { fireEvent.click(button) })
    expect(button.querySelector('path')?.getAttribute('d')).toBe('m5 12 4 4L19 6')
    expect(button.querySelector('svg[fill="currentColor"]')).toBeNull()
    expect(button.hasAttribute('title')).toBe(false)
    expect(window.getSelection()?.toString()).toBe('')
    act(() => { vi.advanceTimersByTime(1399) })
    expect(screen.getByRole('status').textContent).toBe('Copied.')
    act(() => { vi.advanceTimersByTime(1) })
    expect(button.getAttribute('aria-label')).toBe('Copy Homebrew command')
    expect(button.querySelector('svg[fill="currentColor"] path')?.getAttribute('d')).toBe(copyPath)
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it.each(['missing', 'denied'])('copies without visible selection when the clipboard API is %s', async mode => {
    vi.stubGlobal('navigator', {
      userAgent: 'iPhone',
      clipboard: mode === 'denied' ? { writeText: vi.fn().mockRejectedValue(new Error('Not allowed')) } : undefined,
    })
    const execCommand = vi.fn(() => {
      const input = document.activeElement as HTMLTextAreaElement
      expect(input.tagName).toBe('TEXTAREA')
      expect(input.value).toBe(BREW)
      expect(input.readOnly).toBe(true)
      expect(input.style.opacity).toBe('0')
      return true
    })
    Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommand })
    render(<><p>Existing selection</p><DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} /></>)
    const button = screen.getByRole('button', { name: 'Copy Homebrew command' })
    button.focus()
    const range = document.createRange()
    range.selectNodeContents(screen.getByText('Existing selection'))
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
    expect(window.getSelection()?.toString()).toBe('Existing selection')
    fireEvent.click(button)
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Copied.'))
    expect(execCommand).toHaveBeenCalledWith('copy')
    expect(document.activeElement).toBe(button)
    expect(window.getSelection()?.toString()).toBe('Existing selection')
    expect(document.querySelector('textarea')).toBeNull()
  })

  it.each(['false', 'throws', 'missing'])('reports a blocked clipboard honestly when native copy %s, without selecting the command', async mode => {
    device('iPhone')
    if (mode !== 'missing') {
      Object.defineProperty(document, 'execCommand', {
        configurable: true,
        value: vi.fn(() => {
          if (mode === 'throws') throw new Error('Not allowed')
          return false
        }),
      })
    }
    render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Copy Homebrew command' })
    button.focus()
    fireEvent.click(button)
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Clipboard unavailable. You can copy the command manually.'))
    expect(button.getAttribute('aria-label')).toBe('Copy Homebrew command')
    expect(document.activeElement).toBe(button)
    expect(button.querySelector('svg[fill="currentColor"] path')).toBeTruthy()
    expect(window.getSelection()?.toString()).toBe('')
    expect(document.querySelector('textarea')).toBeNull()
  })

  it('restarts the brief confirmation when copied again', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('navigator', { userAgent: 'Macintosh', clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })
    render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Copy Homebrew command' })
    await act(async () => { fireEvent.click(button) })
    act(() => { vi.advanceTimersByTime(1000) })
    await act(async () => { fireEvent.click(button) })
    act(() => { vi.advanceTimersByTime(400) })
    expect(screen.getByRole('status').textContent).toBe('Copied.')
    act(() => { vi.advanceTimersByTime(1000) })
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('uses the homepage rating treatment with verified US store snapshots', () => {
    const { container } = render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    expect(container.querySelectorAll('.one-store-download .store-rating')).toHaveLength(2)
    expect(container.querySelectorAll('.store-stars[aria-hidden="true"]')).toHaveLength(2)
    expect(screen.getByLabelText('4.9 stars from 1,056 App Store ratings in the US')).toBeTruthy()
    expect(screen.getByLabelText('5.0 stars from 3,291 Google Play reviews in the US')).toBeTruthy()
    expect(screen.getByText('1,000+ ratings')).toBeTruthy()
    expect(screen.getByText('3.2k+ reviews')).toBeTruthy()
  })

  it('ships the white Apple badge with no badge picker or toggle', () => {
    device('iPhone')
    const { container } = render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    expect(container.querySelector('.one-desktop-button img')?.getAttribute('src')).toBe('/img/happy-one/badges/macos.svg')
    expect(container.querySelector('[aria-expanded], .one-platform-popover')).toBeNull()
    expect(screen.getAllByRole('button')).toHaveLength(1)
    const group = screen.getByRole('group', { name: 'Desktop and mobile downloads' })
    expect(group.hasAttribute('tabindex')).toBe(false)
    fireEvent.click(group)
    fireEvent.keyDown(group, { key: 'ArrowRight' })
    expect(container.querySelector('.one-desktop-button img')?.getAttribute('src')).toBe('/img/happy-one/badges/macos.svg')
  })

  it.each([
    ['iPhone', 'iPhone', '', 5, 'appStore'],
    ['iPad desktop mode', 'Macintosh; Intel Mac OS X 10_15_7', 'MacIntel', 5, 'appStore'],
    ['Android', 'Linux; Android 15', '', 5, 'googlePlay'],
    ['a Mac', 'Macintosh', 'MacIntel', 0, null],
    ['Windows', 'Windows NT 10.0', 'Win32', 0, null],
  ])('names the store %s installs from, so the hero can lead with it', (_name, ua, platform, touch, store) => {
    device(ua as string, platform as string, touch as number)
    render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    expect(screen.getByRole('group', { name: 'Desktop and mobile downloads' }).getAttribute('data-mobile-store')).toBe(store)
  })

  it('prerenders without a store preference', () => {
    device('Linux; Android 15', '', 5)
    const html = renderToString(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    expect(html).not.toContain('data-mobile-store')
    expect(html.indexOf('data-store="appStore"')).toBeLessThan(html.indexOf('data-store="googlePlay"'))
  })

  it('links All Releases to the Stable and Preview releases page, not GitHub', () => {
    render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    const other = screen.getByRole('list', { name: 'Other platforms' })
    expect(within(other).getByRole('link', { name: 'All Releases' }).getAttribute('href')).toBe('/releases/')
  })

  it('offers Preview as the Nightly Mac disk images alone while the preview has no Windows installer, with no Homebrew or stores', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => GITHUB_RELEASES }))
    device('Windows NT 10.0')
    vi.resetModules()
    const { DownloadOptions: Fresh } = await import('./DownloadOptions')
    const { container } = render(<Fresh channel="preview" macArchitecture="x64" onMacArchitectureChange={vi.fn()} />)
    const link = screen.getByRole('link', { name: 'Download Happy Nightly for macOS' })
    await waitFor(() => expect(link.getAttribute('href')).toBe(`${PREVIEW}/Happy-Nightly-0.0.103-preview.17-x64.dmg`))
    expect(fetch).toHaveBeenCalledWith('https://api.github.com/repos/slopus/happy-desktop/releases?per_page=30', expect.anything())
    expect(screen.getByRole('combobox', { name: 'Preview Mac architecture' })).toBeTruthy()
    expect(screen.queryByText(BREW)).toBeNull()
    expect(screen.queryByRole('note')).toBeNull()
    expect(screen.queryByRole('link', { name: /Windows|Linux|All Releases/ })).toBeNull()
    expect(container.querySelector('.one-mobile-downloads')).toBeNull()
  })

  it('offers a preview\'s Nightly Windows installer first on Windows, and beside the Mac download elsewhere', async () => {
    // preview.18's assets as GitHub lists them, installers only.
    const windowsPreview = githubRelease('v0.0.103-preview.18', '2026-11-04T04:49:39Z', ['Happy', 'Happy-Nightly']
      .flatMap(app => ['arm64.dmg', 'x64.dmg', 'x64.exe'].map(suffix => `${app}-0.0.103-preview.18-${suffix}`)))
    const download = 'https://github.com/slopus/happy-desktop/releases/download/v0.0.103-preview.18'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => [windowsPreview, ...GITHUB_RELEASES] }))
    device('Windows NT 10.0')
    vi.resetModules()
    let { DownloadOptions: Fresh } = await import('./DownloadOptions')
    const { container } = render(<Fresh channel="preview" macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    await waitFor(() => expect(container.querySelector('.one-download-actions')?.getAttribute('data-primary-platform')).toBe('windows'))
    expect(screen.getByRole('link', { name: 'Download Happy Nightly for Windows' }).getAttribute('href')).toBe(`${download}/Happy-Nightly-0.0.103-preview.18-x64.exe`)
    expect(screen.queryByRole('note')).toBeNull()
    expect(screen.getByRole('link', { name: 'Download Happy Nightly for macOS' }).getAttribute('href')).toBe(`${download}/Happy-Nightly-0.0.103-preview.18-arm64.dmg`)
    // The preview's own build of Happy follows, on both desktops it ships on.
    expect(screen.getByText('Or Happy\'s own preview build, which replaces Happy:')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Download the Happy preview for Windows' }).getAttribute('href')).toBe(`${download}/Happy-0.0.103-preview.18-x64.exe`)
    expect(screen.getByRole('link', { name: 'Download the Happy preview for macOS' }).getAttribute('href')).toBe(`${download}/Happy-0.0.103-preview.18-arm64.dmg`)
    expect(screen.queryByRole('link', { name: /Linux|All Releases/ })).toBeNull()
    cleanup()

    device('Macintosh', 'MacIntel')
    vi.resetModules()
    ;({ DownloadOptions: Fresh } = await import('./DownloadOptions'))
    render(<Fresh channel="preview" macArchitecture="x64" onMacArchitectureChange={vi.fn()} />)
    await waitFor(() => expect(screen.getByRole('link', { name: 'Download Happy Nightly for Windows' }).getAttribute('href'))
      .toBe(`${download}/Happy-Nightly-0.0.103-preview.18-x64.exe`))
    expect(screen.getByRole('link', { name: 'Download Happy Nightly for macOS' }).getAttribute('href')).toBe(`${download}/Happy-Nightly-0.0.103-preview.18-x64.dmg`)
    expect(screen.getByRole('link', { name: 'Download the Happy preview for macOS' }).getAttribute('href')).toBe(`${download}/Happy-0.0.103-preview.18-x64.dmg`)
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('sends Preview to the GitHub release list when GitHub has no preview to offer', async () => {
    vi.resetModules()
    const { DownloadOptions: Fresh } = await import('./DownloadOptions')
    render(<Fresh channel="preview" macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    const link = screen.getByRole('link', { name: 'Download Happy Nightly for macOS' })
    expect(link.getAttribute('href')).toBe('https://github.com/slopus/happy-desktop/releases')
    const { previewDesktopDownloads } = await import('./desktopDownloads')
    expect(await act(() => previewDesktopDownloads())).toBeNull()
    expect(link.getAttribute('href')).toBe('https://github.com/slopus/happy-desktop/releases')
  })

  it('links every download to the latest release until the lookup resolves, and still fetches the file on click', async () => {
    const html = renderToString(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    const links = [...html.matchAll(/<a [^>]*data-download-platform[^>]*>/g)].map(([tag]) => tag)
    // The primary download, then macOS, Windows and Linux under Other platforms.
    expect(links).toHaveLength(4)
    for (const tag of links) expect(tag).toContain('href="https://github.com/slopus/happy-desktop/releases/latest"')

    vi.resetModules()
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    device('X11; Linux x86_64')
    const { DownloadOptions: Fresh } = await import('./DownloadOptions')
    render(<Fresh macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    const link = screen.getByRole('link', { name: 'Download Happy for Linux' })
    expect(link.getAttribute('href')).toBe('https://github.com/slopus/happy-desktop/releases/latest')
    expect(fireEvent.click(link)).toBe(false)
    expect(link.getAttribute('aria-busy')).toBe('true')
  })

  it('keeps the Windows mark and direct download', async () => {
    device('Windows NT 10.0')
    const { container } = render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    await waitFor(() => expect(screen.getByRole('link', { name: 'Download Happy for Windows' }).getAttribute('href')).toBe(`${RELEASES}/Happy-0.0.90-x64.exe`))
    expect(container.querySelector('.one-desktop-button img')?.getAttribute('src')).toBe('/img/happy-one/badges/windows.svg')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('offers Windows its installer with no SmartScreen note: the signed installer no longer trips it', () => {
    for (const ua of ['Windows NT 10.0', 'Macintosh', 'X11; Linux x86_64', 'iPhone']) {
      device(ua)
      const { unmount } = render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
      expect(screen.getByRole('link', { name: 'Windows: all downloads on GitHub' })).toBeTruthy()
      expect(screen.queryByRole('note')).toBeNull()
      expect(screen.queryByText(/SmartScreen/)).toBeNull()
      unmount()
    }
  })

  it('leaves the Homebrew command out where the block ends on the platforms row', () => {
    device('Macintosh')
    const { container, unmount } = render(<DownloadOptions macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    expect(container.querySelector('.one-brew-command')).toBeTruthy()
    unmount()
    const bare = render(<DownloadOptions homebrew={false} macArchitecture="arm64" onMacArchitectureChange={vi.fn()} />)
    expect(bare.container.querySelector('.one-brew-command')).toBeNull()
    expect(bare.container.querySelector('.one-desktop-extras')).toBeNull()
    expect(bare.container.querySelectorAll('.store-rating')).toHaveLength(2)
    expect(bare.container.querySelectorAll('a.store-button')).toHaveLength(3)
    expect(bare.container.querySelector('.one-other-platforms')).toBeTruthy()
  })

  it('uses the exact App Store Apple silhouette and Download lettering in the macOS badge', () => {
    const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8')
    const reference = read('src/StoreButtons.tsx').split('export function GooglePlayButton')[0]
    const paths = [...reference.matchAll(/d="([^"]+)"/g)].map(match => match[1]).filter(value => value.startsWith('M'))
    const foreground = paths[2]
    const apple = foreground.slice(0, foreground.indexOf('M84.135'))
    const download = foreground.slice(foreground.indexOf('M75.233'), foreground.indexOf('M157.581'))
    const svg = new DOMParser().parseFromString(read('public/img/happy-one/badges/macos.svg'), 'image/svg+xml')
    expect(svg.documentElement.getAttribute('viewBox')).toBe('-2 2 242 76')
    expect(svg.querySelector('[data-part="platform-icon"]')?.getAttribute('d')).toBe(apple)
    expect(svg.querySelector('[data-part="platform-icon"]')?.hasAttribute('transform')).toBe(false)
    expect(svg.querySelector('[data-part="download"]')?.getAttribute('d')).toBe(download)
  })
})