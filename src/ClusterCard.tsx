import type { ReactNode } from 'react'
import { GithubMark } from './SiteChrome'

/**
 * Programmable permissions preview, drawn in Happy Desktop's dark surfaces for the homepage:
 * what admins keep to themselves, what developers' agents may use, and what marketing's agents
 * can reach. One plugin can be split across roles: Vercel's deploys stay with admins, its logs
 * are open to developers. Every row is non-clickable and hovers consistently.
 */
type Item = { name: string; part?: string; icon: keyof typeof ICONS }

const ADMINS: readonly Item[] = [
  { name: 'Vercel', part: 'deploys', icon: 'vercel' },
  { name: 'App Store Connect', icon: 'apple' },
  { name: 'Production secrets', icon: 'key' },
]
const DEVELOPERS: readonly Item[] = [
  { name: 'Vercel', part: 'logs', icon: 'vercel' },
  { name: 'GitHub', icon: 'github' },
  { name: 'Grafana', icon: 'grafana' },
]
const MARKETING: readonly Item[] = [
  { name: 'Analytics', icon: 'analytics' },
  { name: 'Search Console', icon: 'search' },
  { name: 'Typefully', icon: 'pen' },
]

// GitHub's mark (SiteChrome), Apple's (/img/happy-one/icons/, Simple Icons, CC0 1.0), Vercel's
// triangle, and Grafana's swirl mark (#F46800); the marks belong to their owners.
const line = (d: string) => <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d={d} /></svg>
const ICONS = {
  github: <GithubMark />,
  apple: <span className="cluster-apple" />,
  vercel: <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M12 3 22.5 21h-21z" /></svg>,
  key: line('M14.5 9.5a4 4 0 1 1-1.2-2.85A4 4 0 0 1 14.5 9.5zm-1.2 2.85 7.2 7.15m-3-3 2-2m-4.4-.4 2-2'),
  // Authentic Grafana swirl/flame mark in Grafana orange (#F46800).
  grafana: (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="#F46800"
        d="M21.9 10.74c-.16-.75-.46-1.45-.86-2.06.27-.8.21-1.69-.2-2.46-.39-.74-1.08-1.29-1.91-1.51-.27-.8-.84-1.48-1.6-1.88-.77-.41-1.67-.48-2.5-.2-.59-.56-1.32-.95-2.13-1.12-.83-.17-1.69-.07-2.46.28-.66-.32-1.42-.43-2.17-.3-.82.14-1.55.57-2.07 1.22-.82-.07-1.64.17-2.3.68-.67.52-1.12 1.27-1.26 2.11-.73.39-1.31 1.03-1.61 1.81-.3.79-.29 1.67.04 2.45-.49.68-.75 1.52-.71 2.38.04.86.38 1.67.95 2.31-.21.81-.1 1.68.32 2.41.42.74 1.12 1.27 1.94 1.48.27.8.83 1.47 1.59 1.88.76.4 1.65.48 2.47.22.58.55 1.31.93 2.11 1.1.82.17 1.67.08 2.44-.26.67.33 1.44.44 2.19.31.82-.14 1.56-.57 2.08-1.22.83.07 1.65-.17 2.31-.68.67-.52 1.12-1.27 1.26-2.12.73-.4 1.31-1.04 1.6-1.82.3-.79.29-1.67-.04-2.46.48-.68.74-1.52.7-2.38-.03-.5-.14-.99-.32-1.44zM12.3 18.6c-3.57 0-6.48-2.88-6.48-6.45 0-2.66 1.63-5.05 4.09-6.01.47-.19 1.01.04 1.2.52.19.47-.04 1.01-.52 1.2-1.76.69-2.92 2.39-2.92 4.29 0 2.55 2.08 4.61 4.63 4.61 2.54 0 4.61-2.06 4.61-4.61 0-1.65-.89-3.17-2.32-3.99-.44-.25-.6-.82-.34-1.26.25-.44.82-.6 1.26-.34 2.01 1.15 3.24 3.28 3.24 5.59 0 3.57-2.89 6.45-6.45 6.45zm-.02-3.32a3.13 3.13 0 1 1 0-6.26 3.13 3.13 0 0 1 0 6.26z"
      />
    </svg>
  ),
  analytics: line('M4 19h16M7 16v-4m5 4V8m5 8v-6'),
  search: line('M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm10 2-4.35-4.35'),
  pen: line('M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z'),
}

function Lock() {
  return (
    <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" d="M5 7V5a3 3 0 0 1 6 0v2" />
      <rect x="3" y="7" width="10" height="7.5" rx="1.8" fill="currentColor" />
    </svg>
  )
}

function Group({ label, role, items }: { label: ReactNode; role: 'admin' | 'developers' | 'marketing'; items: readonly Item[] }) {
  return (
    <div className="cluster-group" data-role={role}>
      <p className="cluster-group-label">{label}</p>
      <ul role="list">
        {items.map(item => (
          <li key={`${item.name}-${item.part ?? ''}`} data-service={item.part ? item.name.toLowerCase() : undefined}>
            <span className="cluster-icon">{ICONS[item.icon]}</span>
            <span className="cluster-name">{item.name}{item.part && <> <span className="cluster-part">{item.part}</span></>}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The card: Admin only, Developers, and Marketing role groups, plus any MCP/tool caption. */
export function ClusterCard() {
  return (
    <figure className="cluster-card" aria-label="Programmable permissions. Admin only: Vercel deploys, App Store Connect and production secrets. Developers: Vercel logs, GitHub and Grafana. Marketing: Analytics, Search Console and Typefully.">
      <div className="cluster-head">
        <span className="cluster-title">Permissions by role</span>
      </div>
      <div className="cluster-groups">
        <Group label={<><Lock />Admin only</>} role="admin" items={ADMINS} />
        <Group label="Developers" role="developers" items={DEVELOPERS} />
        <Group label="Marketing" role="marketing" items={MARKETING} />
      </div>
      <p className="cluster-foot">+ any MCP server, API key, or internal tool</p>
    </figure>
  )
}
