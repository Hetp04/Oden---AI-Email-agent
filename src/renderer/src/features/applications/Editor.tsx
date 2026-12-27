import { useState } from 'react'
import {
  applicationSchema,
  stages,
  actionStates,
  type Application,
} from '../../../../shared/applications'
import { Modal } from '../../components/Modal'
import { useJobs } from '../../state/applications'

export function Editor({
  application,
  onClose,
  onSaved,
}: {
  application: Application
  onClose: () => void
  onSaved: (id: string) => void
}) {
  const [draft, setDraft] = useState(application),
    [error, setError] = useState('')
  const { save, busy } = useJobs()
  function field(key: keyof Application, label: string, type = 'text') {
    return (
      <label>
        {label}
        <input
          type={type}
          value={String(draft[key] ?? '')}
          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
          required={key === 'company' || key === 'role'}
          maxLength={key === 'role' ? 240 : 200}
        />
      </label>
    )
  }
  return (
    <Modal
      title={application.company ? 'Edit application' : 'Add application'}
      onClose={onClose}
    >
      <form
        className="form-stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const result = applicationSchema.safeParse(draft)
          if (!result.success) {
            setError(result.error.issues[0]?.message ?? 'Check your fields')
            return
          }
          if (await save(result.data)) onSaved(draft.id)
        }}
      >
        <div className="form-row">
          {field('company', 'Company')}
          {field('role', 'Role')}
        </div>
        <div className="form-row">
          <label>
            Stage
            <select
              value={draft.stage}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  stage: e.target.value as Application['stage'],
                })
              }
            >
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          {field('url', 'Job link', 'url')}
        </div>
        <div className="form-row">
          {field('location', 'Location / work mode')}
          {field('salary', 'Salary (optional)')}
        </div>
        <div className="form-row">
          {field('recruiter', 'Recruiter')}
          {field('email', 'Recruiter email', 'email')}
        </div>
        <div className="form-row">
          <label>
            Date applied
            <input
              type="date"
              value={draft.appliedAt ?? ''}
              onChange={(e) =>
                setDraft({ ...draft, appliedAt: e.target.value || null })
              }
            />
          </label>
          <label>
            Follow-up date
            <input
              type="date"
              value={draft.followUpAt ?? ''}
              onChange={(e) =>
                setDraft({ ...draft, followUpAt: e.target.value || null })
              }
            />
          </label>
        </div>
        <div className="form-row">
          {field('source', 'Source')}
          {field('resume', 'Resume version')}
        </div>
        {field('nextAction', 'Next action')}
        <label>
          Conversation status
          <select
            value={draft.actionState}
            onChange={(e) =>
              setDraft({
                ...draft,
                actionState: e.target.value as Application['actionState'],
              })
            }
          >
            {actionStates.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {draft.stage === 'Closed' && (
          <label>
            Closed reason
            <select
              value={draft.closedReason ?? 'Other'}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  closedReason: e.target.value as Application['closedReason'],
                })
              }
            >
              {['Rejected', 'Withdrawn', 'Accepted', 'Other'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Notes
          <textarea
            rows={3}
            value={draft.notes}
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            maxLength={20000}
          />
        </label>
        {error && (
          <p role="alert" className="error-text">
            {error}
          </p>
        )}
        <footer className="dialog-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save application'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
