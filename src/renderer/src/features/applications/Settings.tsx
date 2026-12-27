import { useState } from 'react'
import { ShieldCheck, Download, Trash2, Mail, RefreshCw } from 'lucide-react'
import { useJobs } from '../../state/applications'
import { useWorkspace } from '../../state/workspace'
import { Modal } from '../../components/Modal'
import gmailLogo from '../../assets/gmail.png'

export function Connections() {
  const { gmail, mode, saving, configure, connect, disconnect, cancel, check } =
      useWorkspace(),
    [confirm, setConfirm] = useState(false)
  return (
    <div className="settings-content">
      <section className="settings-section">
        <div className="connector-heading">
          <img src={gmailLogo} width={30} height={30} alt="" />
          <div>
            <h2>Gmail</h2>
            <p>{gmail.email || 'Your recruiter conversations, connected.'}</p>
          </div>
          <span className="pill">
            {gmail.state === 'ready' ? 'Connected' : gmail.state}
          </span>
        </div>
        <p>
          Read selected threads and link them to your applications. Your
          original emails remain in Gmail.
        </p>
        <div className="detail-actions">
          {gmail.state === 'connecting' ? (
            <button onClick={() => void cancel()}>Cancel sign-in</button>
          ) : (
            <button
              className="primary"
              disabled={saving}
              onClick={() => void connect()}
            >
              {gmail.connected ? 'Reconnect Gmail' : 'Connect Gmail'}
            </button>
          )}
          <button disabled={saving} onClick={() => void configure()}>
            Choose OAuth client
          </button>
          {gmail.connected && (
            <>
              <button
                disabled={saving || mode === 'demo'}
                onClick={() => void check()}
              >
                <RefreshCw size={14} />
                Check now
              </button>
              <button onClick={() => setConfirm(true)}>Disconnect</button>
            </>
          )}
        </div>
        <div className="settings-foot">
          <ShieldCheck size={14} />
          <span>Read-only access · sending is not enabled</span>
        </div>
        <p className="small muted">
          {gmail.lastChecked
            ? `Last checked ${new Date(gmail.lastChecked).toLocaleString()}`
            : 'No successful sync yet.'}{' '}
          Checks run while Loop is open.
        </p>
      </section>
      <section className="settings-section">
        <h2>
          <Mail size={18} /> Outlook
        </h2>
        <p>
          Planned for a later release. Gmail is the available connector in this
          prototype.
        </p>
        <span className="pill">Not available yet</span>
      </section>
      {confirm && (
        <Modal title="Disconnect Gmail?" onClose={() => setConfirm(false)}>
          <div className="form-stack">
            <p>
              Sync will stop and local credentials will be removed. Cached
              messages and applications stay on this Mac. Gmail messages are
              unchanged.
            </p>
            <div className="dialog-actions">
              <button onClick={() => setConfirm(false)}>Cancel</button>
              <button
                disabled={saving}
                onClick={async () => {
                  if (await disconnect()) setConfirm(false)
                }}
              >
                Disconnect
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
export function Settings() {
  const { ai, run, busy } = useJobs(),
    { mode, live } = useWorkspace()
  const [key, setKey] = useState(''),
    [model, setModel] = useState(ai.model),
    [enabled, setEnabled] = useState(ai.enabled),
    [confirm, setConfirm] = useState(false),
    [saved, setSaved] = useState(false),
    [exportStatus, setExportStatus] = useState('')
  return (
    <div className="settings-content">
      <section className="settings-section">
        <h2>Assistant</h2>
        <p>
          Local queries work without AI. Enable Anthropic to ask broader
          questions and draft replies using selected application records and
          linked message content. This content leaves your Mac when you ask a
          question.
        </p>
        <form
          className="form-stack compact"
          onSubmit={async (e) => {
            e.preventDefault()
            if (
              await run(() =>
                window.loop.jobs.configureAi({
                  enabled,
                  model,
                  ...(key ? { key } : {}),
                }),
              )
            ) {
              setKey('')
              setSaved(true)
            }
          }}
        >
          <label>
            API key
            <input
              type="password"
              value={key}
              autoComplete="off"
              placeholder={
                ai.configured
                  ? 'Key saved securely · enter to replace'
                  : 'Anthropic API key'
              }
              onChange={(e) => {
                setKey(e.target.value)
                setSaved(false)
              }}
            />
          </label>
          <label>
            Model
            <input
              value={model}
              required
              onChange={(e) => {
                setModel(e.target.value)
                setSaved(false)
              }}
            />
          </label>
          <label className="check-label">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => {
                setEnabled(e.target.checked)
                setSaved(false)
              }}
            />{' '}
            Allow selected application and email content to be sent to Anthropic
            when I use AI.
          </label>
          <div className="detail-actions">
            <button
              className="primary"
              disabled={busy || (enabled && !ai.configured && !key)}
            >
              Save assistant settings
            </button>
            {saved && <span role="status">Settings saved</span>}
          </div>
        </form>
      </section>
      <section className="settings-section">
        <h2>Workspace & data</h2>
        <p>
          {mode === 'demo'
            ? 'You are exploring a separate workspace with fictional applications.'
            : 'Your application records and cached email are stored locally in encrypted SQLite.'}{' '}
          Quitting Loop stops synchronization.
        </p>
        {mode === 'demo' && (
          <button
            onClick={async () => {
              if (await live()) await useJobs.getState().load()
            }}
          >
            Switch to my workspace
          </button>
        )}
        <div className="detail-actions">
          <button
            onClick={async () => {
              const result = await window.loop.jobs.export()
              setExportStatus(
                result.ok
                  ? result.value
                    ? 'Export saved.'
                    : 'Export cancelled.'
                  : 'Export failed. Try again.',
              )
            }}
          >
            <Download size={14} />
            Export applications
          </button>
          <button className="danger" onClick={() => setConfirm(true)}>
            <Trash2 size={14} />
            Clear job workspace
          </button>
        </div>
        <p role="status" className="small muted">
          {exportStatus}
        </p>
      </section>
      <section className="settings-section">
        <h2>About Loop Jobs</h2>
        <p>
          A quieter place for your next move. Applications, conversations, and
          follow-through.
        </p>
        <p className="small muted">
          V1 development prototype · macOS · Local storage
        </p>
      </section>
      {confirm && (
        <Modal title="Clear job workspace?" onClose={() => setConfirm(false)}>
          <div className="form-stack">
            <p>
              This permanently removes applications, application history, local
              job drafts and assistant chat from this workspace. Cached email,
              Gmail credentials and legacy Loop data are retained. Emails in
              Gmail are unchanged.
            </p>
            <div className="dialog-actions">
              <button onClick={() => setConfirm(false)}>Cancel</button>
              <button
                className="danger"
                disabled={busy}
                onClick={async () => {
                  if (await run(() => window.loop.jobs.clear()))
                    setConfirm(false)
                }}
              >
                Clear job workspace
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
