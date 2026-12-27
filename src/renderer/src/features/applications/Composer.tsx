import { useState } from 'react'
import type { Application } from '../../../../shared/applications'
import { useJobs } from '../../state/applications'
import { useWorkspace } from '../../state/workspace'
import { Modal } from '../../components/Modal'

export function Composer({
  application: a,
  onClose,
}: {
  application: Application
  onClose: () => void
}) {
  const { drafts, run, busy } = useJobs(),
    { threads, gmail, mode, openGmail } = useWorkspace()
  const [body, setBody] = useState(drafts[a.id] ?? ''),
    [saved, setSaved] = useState(false),
    [preview, setPreview] = useState(false)
  const thread = threads.find((t) => a.threadIds.includes(t.id))
  async function close() {
    if (
      body !== (drafts[a.id] ?? '') &&
      !(await run(() => window.loop.jobs.draft(a.id, body)))
    )
      return
    onClose()
  }
  return (
    <Modal title="Draft reply" onClose={() => void close()}>
      <div className="form-stack">
        <dl className="properties">
          <dt>From</dt>
          <dd>
            {mode === 'demo'
              ? 'Demo account'
              : (gmail.email ?? 'No account connected')}
          </dd>
          <dt>To</dt>
          <dd>{a.email || thread?.email || 'No recruiter email recorded'}</dd>
          <dt>Subject</dt>
          <dd>{thread?.subject ?? `${a.role} at ${a.company}`}</dd>
        </dl>
        {preview ? (
          <p className="draft-preview">{body || 'Your draft is empty.'}</p>
        ) : (
          <label>
            Reply body
            <textarea
              rows={10}
              value={body}
              maxLength={50000}
              onChange={(e) => {
                setBody(e.target.value)
                setSaved(false)
              }}
              placeholder="Write your reply…"
            />
          </label>
        )}
        <p className="small muted">
          {saved
            ? 'Saved on this Mac.'
            : 'Your draft is saved locally when you save or close.'}
        </p>
        <div className="notice">
          {mode === 'demo'
            ? 'Demo draft. No email will be sent.'
            : 'Sending is not enabled. Save your draft and open Gmail to send it.'}
        </div>
        <div className="dialog-actions">
          <button onClick={() => setPreview(!preview)}>
            {preview ? 'Edit draft' : 'Preview'}
          </button>
          <button
            disabled={busy}
            onClick={async () => {
              if (await run(() => window.loop.jobs.draft(a.id, body)))
                setSaved(true)
            }}
          >
            Save draft
          </button>
          <button
            disabled={mode === 'demo' || !thread}
            onClick={() => thread && void openGmail(thread.id)}
          >
            Open Gmail
          </button>
          <button
            className="primary"
            onClick={() => void close()}
            disabled={busy}
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  )
}
