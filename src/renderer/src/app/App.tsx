import { useEffect, useState } from 'react'
import {
  CalendarDays,
  Columns3,
  Inbox as InboxIcon,
  Lightbulb,
  Settings as SettingsIcon,
  Plug,
  SlidersHorizontal,
  Plus,
  Undo2,
  CircleHelp,
  ArrowRight,
  WifiOff,
} from 'lucide-react'
import type { Column } from '../../../shared/items'
import { useDemo } from '../demo/store'
import { Board } from '../features/board/Board'
import { Today } from '../features/board/Today'
import { ItemEditor } from '../features/items/ItemEditor'
import { ItemDetail } from '../features/items/ItemDetail'
import { MoveDialog } from '../features/items/MoveDialog'
import { Composer } from '../features/composer/Composer'
import { Suggestions } from '../features/suggestions/Suggestions'
import { Inbox } from '../features/inbox/Inbox'
import { Settings } from '../features/settings/Settings'

const navigation = [
  {
    name: 'Today',
    icon: CalendarDays,
    subtitle: 'A little focus for the day ahead.',
  },
  {
    name: 'Inbox',
    icon: InboxIcon,
    subtitle: 'Choose the conversations you want to follow.',
  },
  { name: 'Board', icon: Columns3, subtitle: 'Every open loop, in one place.' },
  {
    name: 'Suggestions',
    icon: Lightbulb,
    subtitle: 'You decide what becomes an action.',
  },
  {
    name: 'Automations',
    icon: SlidersHorizontal,
    subtitle: 'Simple rules, with you in control.',
  },
  {
    name: 'Connections',
    icon: Plug,
    subtitle: 'Accounts and granted capabilities.',
  },
  {
    name: 'Settings',
    icon: SettingsIcon,
    subtitle: 'Your connections and workspace.',
  },
] as const
type Screen = (typeof navigation)[number]['name']
type Dialog =
  | { kind: 'new' }
  | { kind: 'detail' | 'edit' | 'compose'; id: string }
  | { kind: 'move'; id: string; column: Column }

export function App() {
  const ready = useDemo((state) => state.ready)
  const error = useDemo((state) => state.error)
  const load = useDemo((state) => state.load)
  useEffect(() => {
    void load()
  }, [load])
  const started = useDemo((state) => state.started)
  const start = useDemo((state) => state.start)
  const items = useDemo((state) => state.items)
  const suggestions = useDemo((state) => state.suggestions)
  const canUndo = useDemo((state) => state.canUndo)
  const undo = useDemo((state) => state.undo)
  const scenario = useDemo((state) => state.scenario)
  const setScenario = useDemo((state) => state.setScenario)
  const [screen, setScreen] = useState<Screen>('Today')
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(timer)
  }, [])
  const selected =
    dialog && 'id' in dialog
      ? items.find((item) => item.id === dialog.id)
      : undefined
  const current = navigation.find((entry) => entry.name === screen)
  const open = (id: string) => setDialog({ kind: 'detail', id })
  const move = (id: string, column: Column) =>
    setDialog({ kind: 'move', id, column })
  const pending = suggestions.filter(
    (suggestion) => suggestion.status === 'pending',
  ).length

  if (!ready)
    return (
      <main className="state-panel" role="status">
        Opening local workspace…
      </main>
    )
  if (!started)
    return (
      <main className="onboarding">
        <div className="onboarding-card">
          <div className="wordmark">Loop</div>
          <h1>Welcome to Loop</h1>
          <p>
            Keep track of what you owe, what you’re waiting on, and what needs a
            follow-up.
          </p>
          <div className="privacy-note">
            <h2>Your conversations, your control</h2>
            <p>
              Loop will track only conversations you select. AI analysis will
              require separate consent before tracked email text is sent to
              Anthropic. Every send will need your review and confirmation.
            </p>
          </div>
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <button className="primary" onClick={() => void start()}>
            Try the demo <ArrowRight size={16} />
          </button>
          <button disabled>Connect Gmail · coming in Phase 3</button>
          <p className="text-small muted">
            Synthetic conversations. No account or API key needed. Demo edits
            are saved on this Mac.
          </p>
          {window.loop?.platform !== 'desktop' && (
            <p role="alert">
              Desktop bridge unavailable. Open Loop from the desktop app.
            </p>
          )}
        </div>
      </main>
    )

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <div className="wordmark">Loop</div>
        <div className="workspace-label">
          <span className="avatar">H</span>
          <div>
            Personal workspace<small>Demo mode</small>
          </div>
        </div>
        <nav aria-label="Main navigation">
          {navigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              aria-label={name}
              title={name}
              className={screen === name ? 'active' : ''}
              aria-current={screen === name ? 'page' : undefined}
              onClick={() => setScreen(name)}
            >
              <Icon size={18} />
              <span>{name}</span>
              {name === 'Suggestions' && pending > 0 && (
                <span className="nav-count">{pending}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <CircleHelp size={16} />
          <p>
            Demo workspace
            <br />
            <span>No live connections</span>
          </p>
        </div>
      </aside>
      <main id="main" className="workspace">
        <header className="page-header">
          <div>
            <p className="eyebrow">
              {now.toLocaleDateString([], {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </p>
            <h1>{screen}</h1>
            <p className="muted">{current?.subtitle}</p>
          </div>
          <div className="action-row">
            <button onClick={undo} disabled={!canUndo}>
              <Undo2 size={16} />
              Undo
            </button>
            <button
              className="primary"
              onClick={() => setDialog({ kind: 'new' })}
            >
              <Plus size={16} />
              New card
            </button>
          </div>
        </header>
        <div className="demo-banner">
          Demo mode · Sample conversations stored separately on this Mac.
        </div>
        {scenario === 'offline' && (
          <div className="status-banner" role="status">
            <WifiOff size={16} />
            Offline preview. Local cards and drafts are still editable.
            <button onClick={() => setScenario('ready')}>
              Restore demo connection
            </button>
          </div>
        )}
        <div className="page-content">
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          {screen === 'Settings' ||
          screen === 'Connections' ||
          screen === 'Automations' ? (
            <Settings
              key={screen}
              automations={screen === 'Automations'}
              connections={screen === 'Connections'}
            />
          ) : scenario === 'loading' ? (
            <div className="state-panel" role="status">
              <h2>Loading conversations…</h2>
              <p>This is the demo loading preview.</p>
              <button onClick={() => setScenario('ready')}>
                Finish loading
              </button>
            </div>
          ) : scenario === 'error' ? (
            <div className="state-panel" role="alert">
              <h2>Couldn’t refresh conversations</h2>
              <p>
                Your existing cards are safe. This is a simulated connection
                error.
              </p>
              <button className="primary" onClick={() => setScenario('ready')}>
                Retry
              </button>
            </div>
          ) : screen === 'Today' ? (
            <Today items={items} now={now} onOpen={open} />
          ) : screen === 'Board' ? (
            <Board items={items} now={now} onOpen={open} onMove={move} />
          ) : screen === 'Inbox' ? (
            <Inbox />
          ) : (
            <Suggestions />
          )}
        </div>
        <div className="sr-only" role="status" aria-live="polite">
          {items.length} cards. {pending} pending suggestions.
        </div>
      </main>
      {dialog?.kind === 'new' && <ItemEditor onClose={() => setDialog(null)} />}
      {selected && dialog?.kind === 'edit' && (
        <ItemEditor item={selected} onClose={() => open(selected.id)} />
      )}
      {selected && dialog?.kind === 'detail' && (
        <ItemDetail
          item={selected}
          now={now}
          onClose={() => setDialog(null)}
          onEdit={() => setDialog({ kind: 'edit', id: selected.id })}
          onMove={(column) => move(selected.id, column)}
          onCompose={() => setDialog({ kind: 'compose', id: selected.id })}
        />
      )}
      {selected && dialog?.kind === 'move' && (
        <MoveDialog
          item={selected}
          column={dialog.column}
          onClose={() => setDialog(null)}
        />
      )}
      {selected && dialog?.kind === 'compose' && (
        <Composer item={selected} onClose={() => open(selected.id)} />
      )}
    </div>
  )
}
