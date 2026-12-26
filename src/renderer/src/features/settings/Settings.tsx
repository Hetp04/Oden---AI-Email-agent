import { useState } from 'react'
import { useDemo } from '../../demo/store'
import { Modal } from '../../components/Modal'

export function Settings({
  automations = false,
  connections = false,
}: {
  automations?: boolean
  connections?: boolean
}) {
  const scenario = useDemo((state) => state.scenario)
  const setScenario = useDemo((state) => state.setScenario)
  const start = useDemo((state) => state.start)
  const [reset, setReset] = useState(false)
  return (
    <div className="settings-content">
      {automations ? (
        <>
          <section className="settings-section">
            <h2>Review comes first</h2>
            <p>
              Suggestions need your approval. Automatic application is
              unavailable until extraction has been evaluated.
            </p>
            <label>
              Review mode
              <select disabled>
                <option>Suggest changes for review</option>
              </select>
            </label>
          </section>
          <section className="settings-section">
            <h2>Checks & reminders</h2>
            <p>
              The live prototype will check tracked threads every two minutes
              while Loop is running. Scheduling and desktop notifications arrive
              in later phases.
            </p>
            <button disabled>Notifications unavailable in demo</button>
          </section>
        </>
      ) : (
        <>
          {connections && (
            <>
              <section className="settings-section">
                <h2>Connections</h2>
                <div className="setting-row">
                  <div>
                    <strong>Gmail</strong>
                    <p>Not connected. Demo conversations are synthetic.</p>
                  </div>
                  <button disabled>Connect in Phase 3</button>
                </div>
                <div className="setting-row">
                  <div>
                    <strong>Anthropic</strong>
                    <p>AI is off. No email content is being sent to a model.</p>
                  </div>
                  <button disabled>Set up in Phase 4</button>
                </div>
              </section>
            </>
          )}
          {!connections && (
            <>
              <section className="settings-section">
                <h2>Demo workspace</h2>
                <p>
                  Edits, drafts, tracking and reviews live only in memory.
                  Closing or resetting this build discards them. Phase 2 adds
                  durable SQLite storage.
                </p>
                <button onClick={() => setReset(true)}>Reset demo data</button>
              </section>
              <section className="settings-section">
                <h2>Preview application states</h2>
                <p>
                  Use these controls to inspect loading, connection errors and
                  offline behavior with synthetic data.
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
            </>
          )}
        </>
      )}
      {reset && (
        <Modal title="Reset demo data?" onClose={() => setReset(false)}>
          <div className="form-stack">
            <p>
              This discards this session’s card changes, reviews and drafts and
              restores the original sample data.
            </p>
            <footer className="dialog-actions">
              <button onClick={() => setReset(false)}>Cancel</button>
              <button
                className="primary"
                onClick={() => {
                  start()
                  setReset(false)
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
