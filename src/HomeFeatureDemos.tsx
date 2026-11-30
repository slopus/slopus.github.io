import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/**
 * The homepage's feature rows, drawn as Happy Desktop draws them in its dark theme, to try: pick a
 * model, tap an answer, open a task. Each is the app's own view at the app's own measures
 * (happy-desktop-ui: composer-model-control.css, gen-ui.css and gen_ui's shared theme.json,
 * sidebar.css), with the hero's take (Gen UI take 3) in it, so every name, number and model is the
 * take's. Styles in home-feature-demos.css, under `.hd`.
 */

// Lucide icons (ISC), as gen_ui's shared icon set draws them: 24 px, stroke 2, round.
const icon = (paths: ReactNode, size = 16) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths}</svg>
)
const CHECK = (size = 16) => icon(<path d="M20 6 9 17l-5-5" />, size)
const CHEVRON = icon(<path d="m9 18 6-6-6-6" />, 14)
const CHART = icon(<><path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" /></>)
const ALERT = icon(<><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></>, 13)
const UP = icon(<><path d="m5 12 7-7 7 7" /><path d="M12 19V5" /></>, 14)
const DOWN = icon(<><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></>, 14)
const CODE = icon(<><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></>, 14)
const ARROW_DOWN = icon(<><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></>, 14)
const COMMIT = icon(<><circle cx="12" cy="12" r="3" /><line x1="3" x2="9" y1="12" y2="12" /><line x1="15" x2="21" y1="12" y2="12" /></>, 14)

const UI = '/img/home/ui'

/** The app's working mark: a braille cell whose dots dim one after another (spinner-braille.css). */
const SPINNER = <span className="hd-spinner" aria-hidden="true">{Array.from({ length: 8 }, (_, dot) => <span key={dot} />)}</span>


// ---- Use the subscriptions you already pay for -------------------------------------------------

type Account = { email: string; week: number; session: number; resets: string; session_resets: string }
type Service = { id: string; label: string; accounts: readonly Account[]; models: readonly { id: string; label: string }[] }

// The top of each service's line, from Happy's own catalog (happy-agent's providers; Antigravity's
// Gemini 4 from its Antigravity catalog). Each service signs in with your own accounts; the list's
// header names the one in use with what is left of its week, and opens the service's accounts.
// The emails and readings are examples.
const SERVICES: readonly Service[] = [
  { id: 'claude', label: 'Claude', models: [{ id: 'fable-5-2', label: 'Fable 5.2' }, { id: 'opus-5-5', label: 'Opus 5.5 1M' }], accounts: [
    { email: 'kirill@gmail.com', week: 63, session: 88, resets: 'Mon 9:00', session_resets: 'in 2h 14m' },
    { email: 'kirill@happy.engineering', week: 21, session: 47, resets: 'Thu 18:00', session_resets: 'in 41m' },
  ] },
  { id: 'codex', label: 'Codex', models: [{ id: 'gpt-6-2-sol', label: 'GPT-6.2 Sol' }, { id: 'gpt-6-2-astra', label: 'GPT-6.2 Astra' }], accounts: [
    { email: 'kirill@happy.engineering', week: 74, session: 92, resets: 'Wed 12:00', session_resets: 'in 3h 5m' },
    { email: 'kirill@gmail.com', week: 38, session: 100, resets: 'Sat 7:00', session_resets: 'in 5h' },
  ] },
  { id: 'grok', label: 'Grok', models: [{ id: 'grok-4-7', label: 'Grok 4.7' }], accounts: [
    { email: 'kirill@gmail.com', week: 90, session: 95, resets: 'Sun 10:00', session_resets: 'in 4h 30m' },
  ] },
  { id: 'antigravity', label: 'Antigravity', models: [{ id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen' }], accounts: [
    { email: 'kirill@gmail.com', week: 55, session: 80, resets: 'Tue 8:00', session_resets: 'in 1h 50m' },
  ] },
]

/** What is left of a window, as the native menu bar draws it: the number beside a small ring, with "left" (`word`) in the usage sheet. */
function Gauge({ left, word = false }: { left: number; word?: boolean }) {
  return (
    <span className="hd-gauge" data-low={left < 25 || undefined}>
      {left}%{word && ' left'}
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".28" strokeWidth="2" />
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={`${(left / 100) * 37.7} 37.7`} transform="rotate(-90 8 8)" />
      </svg>
    </span>
  )
}

/**
 * The composer's model list, open, with Claude's accounts open beside it: each account, what is left
 * of its week, and the week and session of the one in use. Pick a model, open another service's
 * accounts, or switch account.
 */
export function ModelPicker() {
  const [chosen, setChosen] = useState('opus-5-5')
  const [inUse, setInUse] = useState<Record<string, string>>({})
  const [open, setOpen] = useState<string | null>('claude')
  const service = SERVICES.find(item => item.id === open)
  const accountOf = (item: Service) => item.accounts.find(account => account.email === inUse[item.id]) ?? item.accounts[0]
  const current = service && accountOf(service)
  return (
    <div className="hd-picker" role="group" aria-label="Try Happy's model list">
      <div className="hd hd-models">
        {SERVICES.map((item, index) => (
          <div key={item.id} className="hd-models-service">
            {index > 0 && <hr />}
            <button type="button" className="hd-models-header" aria-expanded={open === item.id} aria-label={`${item.label} accounts, using ${accountOf(item).email}`}
              data-open={open === item.id || undefined} onClick={() => setOpen(open === item.id ? null : item.id)}>
              <span className="hd-models-service-name">{item.label}</span>
              <span className="hd-models-account">{accountOf(item).email}</span>
              <Gauge left={accountOf(item).week} />
              {CHEVRON}
            </button>
            {item.models.map(model => (
              <button key={model.id} type="button" className="hd-row" aria-pressed={chosen === model.id} data-selected={chosen === model.id || undefined}
                onClick={() => setChosen(model.id)}>
                <span>{model.label}</span>{chosen === model.id && CHECK()}
              </button>
            ))}
          </div>
        ))}
        <hr />
        <span className="hd-row hd-models-footer">Manage accounts</span>
      </div>
      {service && current && (
        <div className="hd hd-accounts" role="menu" aria-label={`${service.label} accounts`}>
          <p className="hd-accounts-title">{service.label} accounts</p>
          {service.accounts.map(account => (
            <button key={account.email} type="button" role="menuitemradio" aria-checked={account === current} className="hd-row hd-account"
              data-selected={account === current || undefined} onClick={() => setInUse({ ...inUse, [service.id]: account.email })}>
              <span className="hd-account-email">{account.email}</span>
              {account === current && CHECK(14)}
              <Gauge left={account.week} />
            </button>
          ))}
          <div className="hd-usage">
            <p data-primary=""><span className="hd-usage-label">Week</span><Gauge left={current.week} word /><span className="hd-usage-resets">Resets {current.resets}</span></p>
            <p><span className="hd-usage-label">Session</span><Gauge left={current.session} word /><span className="hd-usage-resets">Resets {current.session_resets}</span></p>
          </div>
          <span className="hd-row hd-models-footer">Add account</span>
        </div>
      )}
    </div>
  )
}

// ---- Answers you can tap -----------------------------------------------------------------------

// The agent's gen_ui cards from take 3 (happy-desktop's .context/takes/take3/proto/src/): checkout p95
// by release, in seconds, stacked by where the time goes, and the fix's card once it is verified.
const SERIES = [
  { name: 'App', tone: 'gray', values: [0.26, 0.29, 0.25, 0.28, 0.27] },
  { name: 'Payments', tone: 'indigo', values: [0.33, 0.37, 0.31, 0.35, 0.34] },
  { name: 'DB queries', tone: 'red', values: [0.22, 0.25, 0.21, 0.24, 0.82] },
] as const
const RELEASES = ['v2.10', 'v2.11', 'v2.12', 'v2.13', 'v2.14'] as const
const MAX = 1.5
const TICKS = [[1.5, '1.5s'], [1, '1s'], [0.5, '0.5s'], [0, '0s']] as const
const totals = RELEASES.map((_, index) => SERIES.reduce((sum, series) => sum + series.values[index], 0))
const CHOICES = [
  { label: 'Fix the N+1 query', icon: CODE },
  { label: 'Revert v2.14', icon: ARROW_DOWN },
  { label: 'Show the diff', icon: COMMIT },
] as const
const STEPS = [
  { title: 'Batch loadLineItems()', detail: 'One query for every order · +14 −20' },
  { title: 'Tests', detail: '42 of 42 passed', time: '4s' },
  { title: 'Benchmark', detail: 'p95 back to 830ms', time: '9s' },
] as const

function Stat({ label, value, delta, was, tone }: { label: string; value: string; delta: string; was?: string; tone: 'danger' | 'success' }) {
  return (
    <div className="hd-stat">
      <span className="hd-stat-label">{label}</span>
      <span className="hd-stat-line">
        <span className="hd-stat-value">{value}</span>
        <span className="hd-stat-delta" data-tone={tone}>{tone === 'danger' ? UP : DOWN}{delta}</span>
        {was && <span className="hd-stat-was">{was}</span>}
      </span>
    </div>
  )
}

function Chart() {
  return (
    <figure className="hd-plot" aria-label={`Checkout p95 by release, as app, payments and DB queries: ${RELEASES.map((release, index) => `${release} ${totals[index].toFixed(2)}s`).join(', ')}. v2.14's DB queries took 0.82s, against 0.21 to 0.25s before.`}>
      <div className="hd-plot-legend" aria-hidden="true">{SERIES.map(({ name, tone }) => <span key={name} data-tone={tone}>{name}</span>)}</div>
      <div className="hd-plot-frame" aria-hidden="true">
        {TICKS.map(([value, label]) => (
          <span key={label} className="hd-plot-rule" style={{ '--v': value / MAX } as CSSProperties}><span>{label}</span></span>
        ))}
        <div className="hd-plot-bands">
          {RELEASES.map((release, index) => (
            <div key={release} className="hd-plot-band">
              <span className="hd-plot-bar" style={{ '--v': totals[index] / MAX } as CSSProperties}>
                {SERIES.map(({ name, tone, values }) => <span key={name} data-tone={tone} style={{ flexGrow: values[index] }} />)}
              </span>
              <span className="hd-plot-label">{release}</span>
            </div>
          ))}
        </div>
      </div>
    </figure>
  )
}

function Diagnosis({ picked, onPick }: { picked: number; onPick: (choice: number) => void }) {
  return (
    <div className="hd-card">
      <div className="hd-card-head">
        <span className="hd-card-title">{CHART}Checkout p95 latency</span>
        <span className="hd-badge" data-tone="danger">{ALERT}Regression</span>
      </div>
      <div className="hd-stats">
        <Stat label="p95 latency" value="1.43s" delta="+1.7×" tone="danger" />
        <Stat label="DB queries per request" value="47" delta="+44" was="was 3" tone="danger" />
      </div>
      <Chart />
      <div className="hd-chips">
        {CHOICES.map(({ label, icon }, index) => (
          <button key={label} type="button" className="hd-chip" aria-pressed={picked === index} data-picked={picked === index || undefined}
            onClick={() => onPick(index)}>{icon}{label}</button>
        ))}
      </div>
    </div>
  )
}

function Verified() {
  return (
    <div className="hd-card">
      <div className="hd-card-head">
        <span className="hd-card-title">{CHECK()}<span>Checkout p95 — fixed<small>storefront · fix-checkout-n-plus-1</small></span></span>
        <span className="hd-badge" data-tone="success">{CHECK(12)}Verified</span>
      </div>
      <div className="hd-stats">
        <Stat label="p95 latency" value="830ms" delta="-42%" tone="success" />
        <Stat label="DB queries per request" value="3" delta="-44" was="was 47" tone="success" />
      </div>
      <ol className="hd-steps">
        {STEPS.map(step => (
          <li key={step.title}>
            <span className="hd-step-dot">{CHECK(13)}</span>
            <span className="hd-step-text"><strong>{step.title}</strong><span>{step.detail}</span></span>
            {'time' in step && <span className="hd-step-time">{step.time}</span>}
          </li>
        ))}
      </ol>
    </div>
  )
}

/** What the agent answers once it has worked on Steve's choice: the take's, for the fix. */
function Reply({ choice }: { choice: number }) {
  if (choice === 0) return <><Verified /><p className="hd-text">Patched and verified. Ready to open a PR.</p></>
  if (choice === 1) return <p className="hd-text">Reverted v2.14 in a worktree of storefront. Checkout is back on v2.13’s queries.</p>
  return (
    <pre className="hd-diff" aria-label="The diff">
      <span data-line="context">  for (const order of orders) {'{'}</span>
      <span data-line="removed">-   const items = await loadLineItems(order);</span>
      <span data-line="added">+   const items = byOrder.get(order.id) ?? [];</span>
      <span data-line="context">    summaries.push(summarize(order, items));</span>
    </pre>
  )
}

/**
 * The agent's card, as the take has it, and Steve's tap on it, sent as his message, with the agent at
 * work on it. Tapping a choice sends it again and the agent answers. It keeps the height it first
 * had, so the page never moves: new messages come in at its foot, as in a chat.
 */
export function AnswerCard() {
  const [choice, setChoice] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [height, setHeight] = useState<number>()
  const thread = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (height === undefined || answered) return
    const timer = setTimeout(() => setAnswered(true), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1300)
    return () => clearTimeout(timer)
  }, [choice, height, answered])
  useEffect(() => {
    const element = thread.current
    if (element && height !== undefined && element.scrollTo) element.scrollTo({ top: element.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [choice, answered, height])
  const pick = (index: number) => {
    setHeight(height ?? thread.current?.offsetHeight)
    setChoice(index)
    setAnswered(false)
  }
  return (
    <div className="hd hd-transcript" role="group" aria-label="Try an answer from a Happy agent">
      <div ref={thread} className="hd-thread" style={height === undefined ? undefined : { height }} data-held={height === undefined ? undefined : ''}>
        <Diagnosis picked={choice} onPick={pick} />
        <div className="hd-message">
          <p className="hd-author"><img src={`${UI}/steve.webp`} alt="" width="14" height="14" loading="lazy" decoding="async" />Steve</p>
          <p className="hd-bubble">{CHOICES[choice].label}</p>
        </div>
        <div className="hd-message" aria-live="polite">
          {answered ? <Reply choice={choice} /> : <p className="hd-working">{SPINNER}<span className="hd-shimmer">Working</span></p>}
        </div>
      </div>
    </div>
  )
}

// ---- Always know who's working on what ---------------------------------------------------------

type Task = { id: string; title: string; picture: string; owner: string; stats?: readonly [string, string]; working?: boolean; children?: readonly Task[] }
// The take's sidebar: Kirill's Checkout latency and the fix Steve's tap started, Steve's Team
// Servers with their three worktrees, and Kirill's and Steve's next tasks. A task working, or
// with a subtask working, shows the working mark at its end.
const TASKS: readonly Task[] = [
  { id: 'checkout', title: 'Checkout latency', picture: 'kirill', owner: 'Kirill', children: [
    { id: 'fix', title: 'Fix checkout N+1', picture: 'storefront', owner: 'Kirill', stats: ['+14', '-20'], working: true },
  ] },
  { id: 'servers', title: 'Team Servers', picture: 'steve', owner: 'Steve', children: [
    { id: 'ios-codes', title: 'iOS server codes', picture: 'happy', owner: 'Steve', stats: ['+141', '-8'], working: true },
    { id: 'desktop-sign-in', title: 'Desktop sign-in', picture: 'happy-desktop', owner: 'Steve', stats: ['+251', '-34'] },
    { id: 'agent-sign-in', title: 'Agent sign-in', picture: 'happy-desktop', owner: 'Steve', stats: ['+398', '-24'] },
  ] },
  { id: 'overlay', title: 'iOS Overlay Layout', picture: 'kirill', owner: 'Kirill', children: [
    { id: 'send-fixes', title: 'iOS Send Fixes', picture: 'happy', owner: 'Kirill', stats: ['+879', '-80'] },
  ] },
  { id: 'feed', title: 'Activity Feed Design', picture: 'steve', owner: 'Steve' },
  { id: 'mobile', title: '11labs Mobile', picture: 'kirill', owner: 'Kirill', children: [
    { id: 'voice', title: 'Mobile Voice', picture: 'happy', owner: 'Kirill', stats: ['+8k', '-8'] },
  ] },
]

function TaskRow({ task, child, active, onOpen }: { task: Task; child?: boolean; active: boolean; onOpen: () => void }) {
  const working = task.working || task.children?.some(subtask => subtask.working)
  return (
    <button type="button" className="hd-task" data-child={child || undefined} data-active={active || undefined} aria-current={active || undefined}
      aria-label={`${task.title}, ${task.owner}'s${working ? ', working' : ''}`} onClick={onOpen}>
      <img src={`${UI}/${task.picture}.webp`} alt="" width="20" height="20" loading="lazy" decoding="async" />
      <span className="hd-task-title">{task.title}</span>
      {task.stats && <span className="hd-task-stats"><span>{task.stats[0]}</span><span>{task.stats[1]}</span></span>}
      {working && SPINNER}
    </button>
  )
}

export function TaskSidebar() {
  const [active, setActive] = useState('checkout')
  return (
    <nav className="hd hd-sidebar" aria-label="Try Happy's task list: Kirill's and Steve's tasks">
      <p className="hd-sidebar-section">Tasks</p>
      <ul role="list">
        {TASKS.map(task => (
          <li key={task.id}>
            <TaskRow task={task} active={active === task.id} onOpen={() => setActive(task.id)} />
            {task.children && (
              <ul role="list" className="hd-subtasks">
                {task.children.map(child => <li key={child.id}><TaskRow task={child} child active={active === child.id} onOpen={() => setActive(child.id)} /></li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}
