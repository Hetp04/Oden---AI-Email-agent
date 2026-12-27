import { useState } from 'react'
import type { Item } from '../../../../shared/items'
import { Modal } from '../../components/Modal'
import { useWorkspace } from '../../state/workspace'

export function Composer({
  item,
  onClose,
}: {
  item: Item
  onClose: () => void
}) {
  const mode = useWorkspace((state) => state.mode)
  const account = useWorkspace((state) => state.gmail.email)
  const thread = useWorkspace((state) =>
    state.threads.find((entry) => entry.id === item.threadId),
  )
  const savedDraft = useWorkspace((state) => state.drafts[item.id] ?? '')
  const saveDraft = useWorkspace((state) => state.saveDraft)
  const [draft, setDraft] = useState(savedDraft)
  const saving = useWorkspace((state) => state.saving)
  const close = async () => {
    if (await saveDraft(item.id, draft)) onClose()
  }
  const [preview, setPreview] = useState(false)
  return (
    <Modal title="Draft reply" onClose={() => void close()}>
      <div className="composer-address">
        <span>From</span>
        <strong>
          {mode === 'demo'
            ? 'you@example.com · Demo'
            : (account ?? 'No account connected')}
        </strong>
        <span>To</span>
        <strong>{thread?.email ?? 'No conversation linked'}</strong>
        <span>Subject</span>
        <strong>{thread?.subject ?? item.title}</strong>
      </div>
      <div className="form-stack">
        {preview ? (
          <div className="draft-preview">{draft || 'Your draft is empty.'}</div>
        ) : (
          <label className="sr-only-label">
            Reply body
            <textarea
              rows={10}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Write your reply…"
            />
          </label>
        )}
        <p className="muted text-small">
          {saving
            ? 'Saving…'
            : draft === savedDraft
              ? 'Saved on this Mac.'
              : 'Unsaved changes. Save or close to keep this draft.'}
        </p>
        <p className="field-hint">
          {mode === 'demo'
            ? 'Demo conversation. No email will be sent.'
            : 'Sending is not enabled for this account. You can save and edit this draft locally.'}
        </p>
        <footer className="dialog-actions">
          <button onClick={() => setPreview(!preview)}>
            {preview ? 'Edit draft' : 'Preview'}
          </button>
          <button
            disabled={saving}
            onClick={() => void saveDraft(item.id, draft)}
          >
            Save draft
          </button>
          <button disabled={saving} onClick={() => void close()}>
            Close draft
          </button>
          <button
            className="primary"
            disabled
            title="Sending is not enabled. Your draft stays saved locally."
          >
            Send unavailable
          </button>
        </footer>
      </div>
    </Modal>
  )
}
