import { useState } from 'react'
import type { Item } from '../../../../shared/items'
import { Modal } from '../../components/Modal'
import { useDemo } from '../../demo/store'

export function Composer({
  item,
  onClose,
}: {
  item: Item
  onClose: () => void
}) {
  const thread = useDemo((state) =>
    state.threads.find((entry) => entry.id === item.threadId),
  )
  const draft = useDemo((state) => state.drafts[item.id] ?? '')
  const saveDraft = useDemo((state) => state.saveDraft)
  const [preview, setPreview] = useState(false)
  return (
    <Modal title="Draft reply" onClose={onClose}>
      <div className="composer-address">
        <span>From</span>
        <strong>you@example.com · Demo</strong>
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
              autoFocus
              rows={10}
              value={draft}
              onChange={(event) => saveDraft(item.id, event.target.value)}
              placeholder="Write your reply…"
            />
          </label>
        )}
        <p className="muted text-small">
          Saved in this demo session. Sending and AI drafting become available
          in later phases.
        </p>
        <footer className="dialog-actions">
          <button onClick={() => setPreview(!preview)}>
            {preview ? 'Edit draft' : 'Preview'}
          </button>
          <button onClick={onClose}>Close draft</button>
          <button className="primary" disabled title="Demo cannot send email">
            Send unavailable
          </button>
        </footer>
      </div>
    </Modal>
  )
}
