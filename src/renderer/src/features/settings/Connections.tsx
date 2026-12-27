import { useState } from 'react'
import { RefreshCw, ShieldCheck, Upload } from 'lucide-react'
import { useWorkspace } from '../../state/workspace'
import { Modal } from '../../components/Modal'
import { BrandIcon, type BrandKey } from '../../components/BrandIcons'
import gmailLogo from '../../assets/gmail.png'

const plannedApps: ReadonlyArray<{
  brand: BrandKey
  name: string
  category: string
  description: string
}> = [
  {
    brand: 'outlook',
    name: 'Outlook',
    category: 'Email',
    description: 'Track threads from Microsoft 365 and Outlook.com.',
  },
  {
    brand: 'slack',
    name: 'Slack',
    category: 'Messaging',
    description: 'Follow commitments across channels and direct messages.',
  },
  {
    brand: 'teams',
    name: 'Microsoft Teams',
    category: 'Messaging',
    description: 'Turn chat requests and mentions into trackable loops.',
  },
  {
    brand: 'apple-mail',
    name: 'Apple Mail',
    category: 'Email',
    description: 'Monitor selected conversations from macOS Mail.',
  },
  {
    brand: 'google-calendar',
    name: 'Google Calendar',
    category: 'Calendar',
    description: 'Align follow-ups and due dates with your schedule.',
  },
  {
    brand: 'linear',
    name: 'Linear',
    category: 'Issues',
    description: 'Keep email requests linked to your tracked issues.',
  },
]

const stateLabels: Record<string, string> = {
  disconnected: 'Not connected',
  connecting: 'Connecting…',
  connected: 'Connected',
  syncing: 'Syncing…',
  offline: 'Offline',
  reconnect: 'Reconnect needed',
  'rate-limited': 'Rate limited',
}

export function Connections() {
  const gmail = useWorkspace((state) => state.gmail)
  const mode = useWorkspace((state) => state.mode)
  const saving = useWorkspace((state) => state.saving)
  const configure = useWorkspace((state) => state.configure)
  const connect = useWorkspace((state) => state.connect)
  const cancel = useWorkspace((state) => state.cancel)
  const disconnect = useWorkspace((state) => state.disconnect)
  const check = useWorkspace((state) => state.check)
  const [confirm, setConfirm] = useState(false)

  const statusLabel = stateLabels[gmail.state] ?? gmail.state
  const hasReadScope = gmail.scopes.some((scope) =>
    scope.endsWith('gmail.readonly'),
  )

  return (
    <div className="connections-page">
      <section className="connections-group" aria-label="Available connectors">
        <h2 className="connections-group-title">Available</h2>
        <article className="connector-card connector-card-featured">
          <div className="connector-header">
            <span className="connector-icon connector-icon-brand">
              <img src={gmailLogo} width={22} height={22} alt="" />
            </span>
            <div className="connector-identity">
              <div className="connector-title-row">
                <h3>Gmail</h3>
                <span
                  className={`connector-status ${gmail.connected ? 'is-connected' : ''}`}
                >
                  {statusLabel}
                </span>
              </div>
              <p className="connector-subtitle">
                {gmail.email ??
                  'Connect your personal Gmail account with desktop OAuth.'}
              </p>
            </div>
            <div className="connector-actions">
              {gmail.state === 'connecting' ? (
                <button type="button" onClick={() => void cancel()}>
                  Cancel sign-in
                </button>
              ) : (
                <>
                  {gmail.connected && (
                    <button
                      type="button"
                      disabled={mode === 'demo' || gmail.state === 'syncing'}
                      onClick={() => void check()}
                    >
                      <RefreshCw size={14} />
                      {gmail.state === 'syncing' ? 'Checking…' : 'Check now'}
                    </button>
                  )}
                  <button
                    type="button"
                    className={gmail.connected ? '' : 'primary'}
                    disabled={saving}
                    onClick={() => void connect()}
                  >
                    {gmail.connected ? 'Reconnect' : 'Connect Gmail'}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="connector-footer">
            <div className="connector-details">
              <span className="connector-detail-item">
                <ShieldCheck size={14} aria-hidden="true" />
                {gmail.connected
                  ? hasReadScope
                    ? 'Read-only · selected threads only'
                    : 'No read scope granted'
                  : 'Read-only access · sending disabled'}
              </span>
              <span className="connector-detail-dot" aria-hidden="true">
                ·
              </span>
              <span className="connector-detail-item">
                {gmail.configured
                  ? 'Desktop OAuth client configured'
                  : 'OAuth client JSON required'}
              </span>
              {gmail.lastChecked && (
                <>
                  <span className="connector-detail-dot" aria-hidden="true">
                    ·
                  </span>
                  <span className="connector-detail-item">
                    Last checked {new Date(gmail.lastChecked).toLocaleString()}
                  </span>
                </>
              )}
              {gmail.nextRetryAt && (
                <>
                  <span className="connector-detail-dot" aria-hidden="true">
                    ·
                  </span>
                  <span className="connector-detail-item">
                    Retry at {new Date(gmail.nextRetryAt).toLocaleString()}
                  </span>
                </>
              )}
            </div>
            <div className="connector-footer-actions">
              <button
                type="button"
                className="quiet connector-link-btn"
                disabled={saving || gmail.state === 'connecting'}
                onClick={() => void configure()}
              >
                <Upload size={13} />
                {gmail.configured ? 'Replace OAuth JSON' : 'Choose OAuth JSON'}
              </button>
              {gmail.connected && (
                <button
                  type="button"
                  className="quiet connector-link-btn connector-disconnect"
                  onClick={() => setConfirm(true)}
                >
                  Disconnect
                </button>
              )}
            </div>
          </div>
        </article>
        <p className="connections-note">
          Loop fetches message bodies only for threads you explicitly track.
          Never enter a Gmail password in Loop.
        </p>
      </section>

      <section className="connections-group" aria-label="Planned connectors">
        <div className="connections-group-header">
          <h2 className="connections-group-title">More apps</h2>
          <span className="text-small muted">Planned integrations</span>
        </div>
        <div className="connector-grid">
          {plannedApps.map(({ brand, name, category, description }) => (
            <article key={name} className="connector-card connector-card-muted">
              <div className="connector-header">
                <span className="connector-icon connector-icon-brand">
                  <BrandIcon brand={brand} />
                </span>
                <div className="connector-identity">
                  <div className="connector-title-row">
                    <h3>{name}</h3>
                    <span className="connector-soon">Coming soon</span>
                  </div>
                  <p className="connector-category">{category}</p>
                </div>
              </div>
              <p className="connector-description">{description}</p>
            </article>
          ))}
        </div>
      </section>

      {confirm && (
        <Modal title="Disconnect Gmail?" onClose={() => setConfirm(false)}>
          <div className="form-stack">
            <p>
              This stops checks and removes the saved OAuth tokens from this
              Mac. Cached conversations, cards and drafts remain available.
              Gmail messages are unchanged.
            </p>
            <footer className="dialog-actions">
              <button onClick={() => setConfirm(false)}>Cancel</button>
              <button
                className="primary"
                onClick={async () => {
                  await disconnect()
                  setConfirm(false)
                }}
              >
                Disconnect Gmail
              </button>
            </footer>
          </div>
        </Modal>
      )}
    </div>
  )
}
