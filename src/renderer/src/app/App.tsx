import { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  Columns3,
  Inbox as InboxIcon,
  Sparkles,
  Building2,
  Users,
  CalendarDays,
  Settings as SettingsIcon,
  Infinity as LoopIcon,
  ShieldCheck,
  ArrowRight,
  PanelLeftOpen,
  PanelLeftClose,
  ChevronRight,
  Undo2,
  Plus,
} from 'lucide-react'
import {
  moveApplication,
  newApplication,
  type Application,
} from '../../../shared/applications'
import { useJobs } from '../state/applications'
import { useWorkspace } from '../state/workspace'
import { Board } from '../features/applications/Board'
import { Overview } from '../features/applications/Overview'
import { Inbox } from '../features/applications/Inbox'
import { Assistant } from '../features/applications/Assistant'
import { Editor } from '../features/applications/Editor'
import { Detail } from '../features/applications/Detail'
import { Composer } from '../features/applications/Composer'
import { Settings, Connections } from '../features/applications/Settings'
import {
  Companies,
  Contacts,
  Calendar,
} from '../features/applications/Directories'
import './jobs.css'
const navigation = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'Applications', icon: Columns3 },
  { name: 'Inbox', icon: InboxIcon },
  { name: 'Ask Loop', icon: Sparkles },
  { name: 'Companies', icon: Building2 },
  { name: 'Contacts', icon: Users },
  { name: 'Calendar', icon: CalendarDays },
  { name: 'Settings', icon: SettingsIcon },
] as const
type Screen = (typeof navigation)[number]['name']
type Dialog =
  | { kind: 'edit'; application: Application }
  | { kind: 'detail' | 'compose'; id: string }

export function App() {
  const { mode, connect, live, subscribe, ready, error, load, started, start } =
    useWorkspace()
  useEffect(() => {
    void load()
    return subscribe()
  }, [load, subscribe])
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
          <p className="eyebrow">JOB APPLICATION TRACKER</p>
          <div className="wordmark">
            <span className="brand-icon">
              <LoopIcon size={23} />
            </span>
            <span>Loop</span>
          </div>
          <h1>Welcome to Loop Jobs</h1>
          <p>
            Track applications and recruiter email in one place. Loop Jobs never
            applies on your behalf.
          </p>
          <div className="privacy-note">
            <h2>
              <ShieldCheck size={18} /> Your conversations, your control
            </h2>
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
          <button onClick={() => void connect()}>Connect Gmail</button>
          <button onClick={() => void live()}>Use local workspace</button>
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

  return <Jobs key={mode} />
}
function Jobs() {
  const { mode, threads, error, load } = useWorkspace()
  const {
    applications,
    save,
    run,
    initialize,
    canUndo,
    busy,
    error: jobsError,
  } = useJobs()
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let active = true
    async function prepare() {
      if ((await initialize()) && active) {
        await load()
        if (active) setLoaded(true)
      }
    }
    void prepare()
    return () => {
      active = false
    }
  }, [initialize, load])
  const [screen, setScreen] = useState<Screen>('Applications')
  const [collapsed, setCollapsed] = useState(false)
  const [context, setContext] = useState<string | null>(null)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const close = () => setDialog(null)
  const open = (id: string) => setDialog({ kind: 'detail', id })
  const edit = (application: Application) =>
    setDialog({ kind: 'edit', application })
  const selected =
    dialog && 'id' in dialog
      ? applications.find((a) => a.id === dialog.id)
      : undefined
  const directory = { applications, threads, openApplication: open }
  const pending = applications.filter(
    (a) =>
      !a.archived &&
      a.stage !== 'Closed' &&
      a.actionState === 'Needs your reply',
  ).length
  if (!loaded)
    return (
      <main className="state-panel">
        {jobsError ? (
          <div role="alert">
            {jobsError}
            <button onClick={() => window.location.reload()}>Retry</button>
          </div>
        ) : (
          'Opening applications…'
        )}
      </main>
    )
  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <div className="wordmark">
          <span className="brand-icon">
            <LoopIcon size={23} />
          </span>
          <span>Loop Jobs</span>
        </div>
        <nav aria-label="Main navigation" className="sidebar-nav">
          {navigation.map(({ name, icon: Icon }, index) => (
            <button
              key={name}
              aria-label={name}
              title={name}
              className={`${screen === name ? 'active' : ''} ${index === 4 ? 'nav-section-start' : ''}`}
              aria-current={screen === name ? 'page' : undefined}
              onClick={() => setScreen(name)}
            >
              <Icon size={16} />
              <span>{name}</span>
              {name === 'Inbox' && pending > 0 && (
                <span className="nav-count">{pending}</span>
              )}
            </button>
          ))}
        </nav>
      </aside>
      <main id="main" className="workspace">
        <div className="titlebar">
          <button
            className="icon-button quiet"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Show sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}
          </button>
          <span className="breadcrumb">
            Workspace <ChevronRight size={13} /> <strong>{screen}</strong>
          </span>
          <div className="titlebar-end">
            {mode === 'demo' && <span className="pill">Demo</span>}
            <button
              className="quiet"
              onClick={() => void run(() => window.loop.jobs.undo())}
              disabled={!canUndo || busy}
            >
              <Undo2 size={15} />
              Undo
            </button>
          </div>
        </div>
        <header className="page-header">
          <div>
            <h1>{screen}</h1>
          </div>
          <button className="primary" onClick={() => edit(newApplication())}>
            <Plus size={16} />
            Add application
          </button>
        </header>
        <div className="page-content">
          {(jobsError || error) && (
            <p role="alert" className="error-text">
              {jobsError || error}
            </p>
          )}
          {screen === 'Applications' && (
            <Board
              applications={applications}
              open={open}
              move={(a, s) => void save(moveApplication(a, s))}
              add={(s) => edit(newApplication(s))}
            />
          )}
          {screen === 'Overview' && (
            <Overview applications={applications} open={open} />
          )}
          {screen === 'Inbox' && (
            <Inbox
              open={open}
              create={edit}
              connections={() => setScreen('Settings')}
            />
          )}
          {screen === 'Ask Loop' && (
            <Assistant open={open} context={context} setContext={setContext} />
          )}
          {screen === 'Companies' && <Companies {...directory} />}
          {screen === 'Contacts' && <Contacts {...directory} />}
          {screen === 'Calendar' && <Calendar {...directory} />}
          {screen === 'Settings' && (
            <>
              <Connections />
              <Settings />
            </>
          )}
        </div>
      </main>
      {dialog?.kind === 'edit' && (
        <Editor
          application={dialog.application}
          onClose={close}
          onSaved={open}
        />
      )}
      {selected && dialog?.kind === 'detail' && (
        <Detail
          application={selected}
          onClose={close}
          edit={() => edit(selected)}
          ask={() => {
            setContext(selected.id)
            setScreen('Ask Loop')
            close()
          }}
          compose={() => setDialog({ kind: 'compose', id: selected.id })}
        />
      )}
      {selected && dialog?.kind === 'compose' && (
        <Composer application={selected} onClose={close} />
      )}
    </div>
  )
}
