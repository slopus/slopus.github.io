import type { ReactNode } from 'react'
import { GithubMark } from './SiteChrome'

/**
 * Happy Cluster's plugins and secrets, drawn in Happy Desktop's dark surfaces for the homepage:
 * what the team's admins keep to themselves, and what its developers' agents may use. One plugin
 * can be split between the two: Vercel's deploys stay with the admins, its logs are open to every
 * developer. Happy Cluster names a team's plugins and secrets `server` and scopes them by team
 * (slopus/happy-cluster, docs/teams.md). Every row is one line, the same height in both columns;
 * hovering a split plugin lights both halves.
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
  { name: 'Grafana', icon: 'chart' },
]

// GitHub's mark (SiteChrome), Apple's (/img/happy-one/icons/, Simple Icons, CC0 1.0) and Vercel's
// triangle; the marks belong to their owners. The rest are line icons.
const line = (d: string) => <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d={d} /></svg>
const ICONS = {
  github: <GithubMark />,
  apple: <span className="cluster-apple" />,
  vercel: <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M12 3 22.5 21h-21z" /></svg>,
  key: line('M14.5 9.5a4 4 0 1 1-1.2-2.85A4 4 0 0 1 14.5 9.5zm-1.2 2.85 7.2 7.15m-3-3 2-2m-4.4-.4 2-2'),
  chart: line('M3.5 19.5h17M6 16l4-5 3.5 3 5-7'),
}

function Lock() {
  return (
    <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" d="M5 7V5a3 3 0 0 1 6 0v2" />
      <rect x="3" y="7" width="10" height="7.5" rx="1.8" fill="currentColor" />
    </svg>
  )
}

function Group({ label, role, items }: { label: ReactNode; role: 'admin' | 'developers'; items: readonly Item[] }) {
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

/** The card: the admins' column and the developers', side by side. */
export function ClusterCard() {
  return (
    <figure className="cluster-card" aria-label="Happy Cluster’s plugins and secrets. Admins only: Vercel deploys, App Store Connect and production secrets. Developers: Vercel logs, GitHub and Grafana.">
      <div className="cluster-head">
        <span className="cluster-title">Plugins &amp; secrets</span>
        <span className="cluster-server">Happy Cluster</span>
      </div>
      <div className="cluster-groups">
        <Group label={<><Lock />Admins only</>} role="admin" items={ADMINS} />
        <Group label="Developers" role="developers" items={DEVELOPERS} />
      </div>
    </figure>
  )
}
