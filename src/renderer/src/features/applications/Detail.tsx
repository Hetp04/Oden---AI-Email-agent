import { useEffect, useState } from 'react'
import {
  ExternalLink,
  Mail,
  MessageCircle,
  Pencil,
  Archive,
  Undo2,
} from 'lucide-react'
import {
  stages,
  moveApplication,
  type Application,
  type Stage,
} from '../../../../shared/applications'
import { Modal } from '../../components/Modal'
import { useJobs } from '../../state/applications'
import { useWorkspace } from '../../state/workspace'

export function Detail({
  application: a,
  onClose,
  edit,
  ask,
  compose,
}: {
  application: Application
  onClose: () => void
  edit: () => void
  ask: () => void
  compose: () => void
}) {
  const { save, history, busy } = useJobs(),
    { threads, readThread, openGmail, mode } = useWorkspace()
  const [tab, setTab] = useState('Conversation')
  useEffect(() => {
    for (const id of a.threadIds) void readThread(id)
  }, [a.threadIds, readThread])
  const linked = threads.filter((t) => a.threadIds.includes(t.id))
  return (
    <Modal title="Application details" onClose={onClose}>
      <div className="detail-content">
        <div className="detail-identity">
          <span className="company-mark large">{a.company[0]}</span>
          <div>
            <p className="eyebrow">{a.company}</p>
            <h2>{a.role}</h2>
            <p className="muted">{a.location || 'Location not specified'}</p>
          </div>
        </div>
        <div className="detail-actions">
          <button onClick={edit}>
            <Pencil size={14} /> Edit
          </button>
          <button onClick={compose}>
            <Mail size={14} /> Draft reply
          </button>
          <button onClick={ask}>
            <MessageCircle size={14} /> Ask assistant
          </button>
        </div>
        <dl className="properties">
          <dt>Stage</dt>
          <dd>
            <select
              aria-label="Application stage"
              value={a.stage}
              disabled={busy}
              onChange={(e) =>
                void save(moveApplication(a, e.target.value as Stage))
              }
            >
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </dd>
          <dt>Recruiter</dt>
          <dd>
            {a.recruiter || 'Not added'}
            {a.email && <small>{a.email}</small>}
          </dd>
          <dt>Applied</dt>
          <dd>{a.appliedAt || 'Not applied'}</dd>
          <dt>Follow up</dt>
          <dd>
            <input
              aria-label="Follow-up date"
              type="date"
              value={a.followUpAt ?? ''}
              disabled={busy}
              onChange={(e) =>
                void save({ ...a, followUpAt: e.target.value || null })
              }
            />
          </dd>
          <dt>Next action</dt>
          <dd>{a.nextAction || 'Not set'}</dd>
          <dt>Salary</dt>
          <dd>{a.salary || 'Not specified'}</dd>
          <dt>Resume</dt>
          <dd>{a.resume || 'Not recorded'}</dd>
          {a.stage === 'Closed' && (
            <>
              <dt>Outcome</dt>
              <dd>{a.closedReason ?? 'Other'}</dd>
            </>
          )}
          {a.url && (
            <>
              <dt>Job posting</dt>
              <dd>
                <button
                  className="text-button"
                  onClick={() => void window.loop.jobs.openUrl(a.url)}
                >
                  Open job posting <ExternalLink size={13} />
                </button>
              </dd>
            </>
          )}
        </dl>
        <div className="view-tabs">
          {['Conversation', 'Notes', 'Activity'].map((t) => (
            <button
              key={t}
              className={tab === t ? 'selected' : ''}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === 'Conversation' && (
          <>
            {linked.length === 0 ? (
              <div className="empty">
                <Mail size={24} />
                <h3>No conversation linked</h3>
                <p>
                  Find a recruiter thread in Inbox and link it to this
                  application.
                </p>
              </div>
            ) : (
              linked.map((t) => (
                <section key={t.id} className="conversation">
                  <header>
                    <strong>{t.subject}</strong>
                    <div className="detail-actions">
                      <button
                        disabled={mode === 'demo'}
                        onClick={() => void openGmail(t.id)}
                      >
                        Open in Gmail
                      </button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          void save({
                            ...a,
                            threadIds: a.threadIds.filter((id) => id !== t.id),
                          })
                        }
                      >
                        Unlink
                      </button>
                    </div>
                  </header>
                  {t.messages.map((m) => (
                    <article className="message" key={m.id}>
                      <header>
                        <strong>{m.sender}</strong>
                        <time>{new Date(m.sentAt).toLocaleString()}</time>
                      </header>
                      <p>{m.body}</p>
                    </article>
                  ))}
                  {!t.messages.length && (
                    <p className="muted">
                      Message content has not been loaded. Track this thread in
                      Inbox.
                    </p>
                  )}
                </section>
              ))
            )}
          </>
        )}
        {tab === 'Notes' && (
          <p className="preserve-lines">
            {a.notes ||
              'No notes yet. Use Edit to add context for this opportunity.'}
          </p>
        )}
        {tab === 'Activity' && (
          <ul className="activity">
            {history
              .filter((h) => h.applicationId === a.id)
              .map((h) => (
                <li key={h.id}>
                  <span>{h.text}</span>
                  <time>{new Date(h.at).toLocaleString()}</time>
                </li>
              ))}
            {!history.some((h) => h.applicationId === a.id) && (
              <li>Created {new Date(a.createdAt).toLocaleDateString()}</li>
            )}
          </ul>
        )}
        <footer className="detail-actions">
          <button
            disabled={busy}
            onClick={async () => {
              if (await save({ ...a, archived: !a.archived })) onClose()
            }}
          >
            {a.archived ? <Undo2 size={14} /> : <Archive size={14} />}{' '}
            {a.archived ? 'Restore application' : 'Archive application'}
          </button>
        </footer>
      </div>
    </Modal>
  )
}
