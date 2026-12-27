import {
  ShieldCheck,
  HardDrive,
  FlaskConical,
  RefreshCw,
  Bell,
  ListChecks,
} from 'lucide-react'
import { useState } from 'react'
import { useWorkspace } from '../../state/workspace'
import { Modal } from '../../components/Modal'

export function Settings({ automations = false }: { automations?: boolean }) {
  const scenario = useWorkspace((state) => state.scenario),
    setScenario = useWorkspace((state) => state.setScenario),
    start = useWorkspace((state) => state.start),
    mode = useWorkspace((state) => state.mode),
    live = useWorkspace((state) => state.live)
  const [reset, setReset] = useState(false)
  return (
    <div className="settings-content">
      {automations ? (
        <>
          <section className="settings-section">
            <h2>
              <ListChecks size={19} />
              Review comes first
              <span className="status-pill">Manual review</span>
            </h2>
            <p>
              Every suggestion requires your approval. AI extraction is not
              enabled yet.
            </p>
          </section>
          <section className="settings-section">
            <h2>
              <RefreshCw size={19} />
              Checks while Loop is running
              <span className="status-pill">Every 2 minutes</span>
            </h2>
            <p>
              Connected Gmail accounts are checked every two minutes in the live
              workspace. Checks stop when you quit or switch to demo mode.
              Failures use a delayed retry.
            </p>
          </section>
          <section className="settings-section">
            <h2>
              <Bell size={19} />
              Reminders<span className="status-pill">Not enabled</span>
            </h2>
            <p>
              Use Today to see due items and follow-ups. Desktop notifications
              will need permission before they can be enabled.
            </p>
          </section>
        </>
      ) : (
        <>
          <section className="settings-section">
            <h2>
              <HardDrive size={19} />
              Data on this Mac<span className="status-pill">Local storage</span>
            </h2>
            <p>
              Cards, drafts and cached conversations are encrypted in SQLite.
              Demo and live data use separate databases. OAuth tokens are
              encrypted and never shown in the renderer.
            </p>
          </section>
          <section className="settings-section">
            <h2>
              <ShieldCheck size={19} />
              AI & privacy<span className="status-pill">AI is off</span>
            </h2>
            <p>
              AI analysis is not connected. Enabling it will require your
              consent to send selected conversation text to Anthropic. Your
              existing cards and drafts work without it.
            </p>
          </section>
          <section className="settings-section">
            <h2>
              <FlaskConical size={19} />
              {mode === 'demo' ? 'Demo workspace' : 'Live workspace'}
            </h2>
            <p>
              {mode === 'demo'
                ? 'Reset restores the original samples and discards demo changes.'
                : 'Switching to demo does not remove live data or modify Gmail messages.'}
            </p>
            <div className="action-row">
              <button onClick={() => setReset(true)}>
                {mode === 'demo' ? 'Reset demo data' : 'Open demo workspace'}
              </button>
              {mode === 'demo' && (
                <button onClick={() => void live()}>Open live workspace</button>
              )}
            </div>
          </section>
          {mode === 'demo' && (
            <section className="settings-section">
              <h2>Preview application states</h2>
              <p>
                These controls simulate connection states using synthetic data.
              </p>
              <label>
                Demo connection state
                <select
                  value={scenario}
                  onChange={(event) => {
                    const value = event.target.value
                    if (
                      value === 'ready' ||
                      value === 'loading' ||
                      value === 'error' ||
                      value === 'offline'
                    )
                      setScenario(value)
                  }}
                >
                  <option value="ready">Ready</option>
                  <option value="loading">Loading</option>
                  <option value="error">Connection error</option>
                  <option value="offline">Offline</option>
                </select>
              </label>
            </section>
          )}
        </>
      )}
      {reset && (
        <Modal title="Reset demo data?" onClose={() => setReset(false)}>
          <div className="form-stack">
            <p>
              This replaces all saved demo edits, reviews and drafts with the
              original sample data. Your live workspace is unchanged.
            </p>
            <footer className="dialog-actions">
              <button onClick={() => setReset(false)}>Cancel</button>
              <button
                className="primary"
                onClick={async () => {
                  if (await start()) setReset(false)
                }}
              >
                Reset demo
              </button>
            </footer>
          </div>
        </Modal>
      )}
    </div>
  )
}
