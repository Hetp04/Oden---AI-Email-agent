import { useState } from 'react'
import { useWorkspace } from '../../state/workspace'
import { Modal } from '../../components/Modal'
import gmailLogo from '../../assets/gmail.png'

export function Connections() {
  const gmail = useWorkspace((state) => state.gmail),
    mode = useWorkspace((state) => state.mode),
    saving = useWorkspace((state) => state.saving)
  const configure = useWorkspace((state) => state.configure),
    connect = useWorkspace((state) => state.connect),
    cancel = useWorkspace((state) => state.cancel),
    disconnect = useWorkspace((state) => state.disconnect),
    check = useWorkspace((state) => state.check),
    live = useWorkspace((state) => state.live)
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="settings-content">
      <section className="settings-section">
        <h2 className="action-row">
          <img src={gmailLogo} width={24} height={24} alt="" />
          Gmail
        </h2>
        <p>
          {gmail.email ?? 'No account connected'} · {gmail.state}
        </p>
        <p className="text-small">
          Read access lets Google authorize mailbox access. Loop fetches message
          bodies only for threads you explicitly track. Sending is not enabled.
        </p>
        {mode === 'demo' && (
          <p>
            You’re viewing demo data. Connecting switches to your separate live
            workspace.
          </p>
        )}
        <div className="action-row">
          <button
            disabled={saving || gmail.state === 'connecting'}
            onClick={() => void configure()}
          >
            {gmail.configured ? 'Replace OAuth client' : 'Choose OAuth client'}
          </button>
          <button
            className="primary"
            disabled={gmail.state === 'connecting'}
            onClick={() => void connect()}
          >
            {gmail.connected ? 'Reconnect Gmail' : 'Connect Gmail'}
          </button>
          {gmail.state === 'connecting' && (
            <button onClick={() => void cancel()}>Cancel sign-in</button>
          )}
          {gmail.connected && (
            <>
              <button
                disabled={mode === 'demo' || gmail.state === 'syncing'}
                onClick={() => void check()}
              >
                {gmail.state === 'syncing' ? 'Checking…' : 'Check now'}
              </button>
              <button onClick={() => setConfirm(true)}>Disconnect</button>
            </>
          )}
        </div>
        <p className="text-small">
          {gmail.configured
            ? 'Desktop OAuth client configured.'
            : 'Choose the JSON file downloaded for a Google Desktop OAuth client. Never enter a Gmail password in Loop.'}
        </p>
        {gmail.lastChecked && (
          <p className="text-small">
            Last successful check:{' '}
            {new Date(gmail.lastChecked).toLocaleString()}
          </p>
        )}
        {gmail.nextRetryAt && (
          <p className="text-small">
            Next retry: {new Date(gmail.nextRetryAt).toLocaleString()}
          </p>
        )}
        {gmail.scopes.length > 0 && (
          <p className="text-small">
            Granted capabilities:{' '}
            {gmail.scopes.some((scope) => scope.endsWith('gmail.readonly'))
              ? 'Read email'
              : 'No read scope'}
          </p>
        )}
        {mode === 'demo' && (
          <button onClick={() => void live()}>Open live workspace</button>
        )}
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
