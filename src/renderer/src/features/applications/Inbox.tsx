import { useEffect, useState } from 'react'
import { Mail, Search, RefreshCw, Link2, Plus } from 'lucide-react'
import {
  newApplication,
  type Application,
} from '../../../../shared/applications'
import { useJobs } from '../../state/applications'
import { useWorkspace } from '../../state/workspace'

export function Inbox({
  open,
  create,
  connections,
}: {
  open: (id: string) => void
  create: (a: Application) => void
  connections: () => void
}) {
  const {
    threads,
    mode,
    gmail,
    listedThreadIds,
    listThreads,
    readThread,
    track,
    openGmail,
    saving,
  } = useWorkspace()
  const { applications, save } = useJobs()
  const [selected, setSelected] = useState<string | null>(null),
    [query, setQuery] = useState(''),
    [link, setLink] = useState('')
  const thread = threads.find((t) => t.id === selected)
  useEffect(() => {
    if (selected) void readThread(selected)
  }, [selected, readThread])
  const visible = threads.filter(
    (t) =>
      (mode === 'demo'
        ? t.id.startsWith('job-thread-')
        : !listedThreadIds || listedThreadIds.includes(t.id)) &&
      `${t.subject} ${t.person}`
        .toLowerCase()
        .includes(mode === 'demo' ? query.toLowerCase() : ''),
  )
  const linked = applications.filter(
    (a) => thread && a.threadIds.includes(thread.id),
  )
  return (
    <>
      <form
        className="view-toolbar"
        onSubmit={(e) => {
          e.preventDefault()
          if (mode === 'live') void listThreads(query)
        }}
      >
        <label className="search">
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search recruiter conversations…"
            aria-label="Search email"
          />
        </label>
        <button disabled={mode === 'demo' || !gmail.connected || saving}>
          <RefreshCw size={14} /> Search Gmail
        </button>
        <span className="muted small">
          {mode === 'demo'
            ? 'Sample conversations'
            : gmail.lastChecked
              ? `Checked ${new Date(gmail.lastChecked).toLocaleTimeString()}`
              : 'No successful sync yet'}
        </span>
      </form>
      {mode === 'live' && !gmail.connected ? (
        <div className="empty">
          <Mail size={28} />
          <h2>Bring your conversations together</h2>
          <p>
            Connect Gmail to find recruiter emails and link them to
            applications.
          </p>
          <button onClick={connections} className="primary">
            Connect Gmail
          </button>
        </div>
      ) : (
        <div className="inbox-layout">
          <div className="thread-list">
            <div className="list-caption">
              CONVERSATIONS <span>{visible.length}</span>
            </div>
            {visible.map((t) => {
              const a = applications.find((a) => a.threadIds.includes(t.id))
              return (
                <button
                  key={t.id}
                  className={`thread-row ${selected === t.id ? 'selected' : ''}`}
                  onClick={() => setSelected(t.id)}
                >
                  <span className="thread-top">
                    <strong>{a?.company || t.person}</strong>
                    <small>
                      {t.messages.at(-1)
                        ? new Date(
                            t.messages.at(-1)!.sentAt,
                          ).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                          })
                        : ''}
                    </small>
                  </span>
                  <span>{a?.role || t.subject}</span>
                  <p>
                    {t.messages.at(-1)?.body.slice(0, 100) ||
                      'Select to review this conversation'}
                  </p>
                  <small>
                    {a?.actionState ?? 'Not linked to an application'}
                  </small>
                </button>
              )
            })}
            {!visible.length && (
              <div className="empty">
                {mode === 'live'
                  ? 'Search Gmail to load conversations.'
                  : 'No matching conversations.'}
              </div>
            )}
            {gmail.hasMore && mode === 'live' && (
              <button
                disabled={saving}
                onClick={() => void listThreads(query, true)}
              >
                Load more
              </button>
            )}
          </div>
          <div className="thread-preview">
            {thread ? (
              <>
                <header>
                  <p className="eyebrow">
                    {linked[0]?.company || 'Recruiter conversation'}
                  </p>
                  <h2>{thread.subject}</h2>
                  <p className="muted">
                    {thread.person} · {thread.email}
                  </p>
                </header>
                <div className="detail-actions">
                  {linked.map((a) => (
                    <button key={a.id} onClick={() => open(a.id)}>
                      <Link2 size={14} />
                      {a.company}
                    </button>
                  ))}
                  <button
                    disabled={saving}
                    onClick={async () => {
                      if (!thread.tracked && !(await track(thread.id))) return
                      create({
                        ...newApplication('Applied'),
                        recruiter: thread.person,
                        email: thread.email,
                        threadIds: [thread.id],
                        source: 'Email',
                      })
                    }}
                  >
                    <Plus size={14} /> Create application
                  </button>
                  <button
                    disabled={mode === 'demo'}
                    onClick={() => void openGmail(thread.id)}
                  >
                    Open in Gmail
                  </button>
                </div>
                <form
                  className="link-form"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const a = applications.find((a) => a.id === link)
                    if (!a || a.threadIds.includes(thread.id)) return
                    if (!thread.tracked && !(await track(thread.id))) return
                    if (
                      await save({
                        ...a,
                        threadIds: [...a.threadIds, thread.id],
                      })
                    )
                      setLink('')
                  }}
                >
                  <select
                    aria-label="Link existing application"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                  >
                    <option value="">Link to an existing application…</option>
                    {applications
                      .filter(
                        (a) => !a.archived && !a.threadIds.includes(thread.id),
                      )
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.company} · {a.role}
                        </option>
                      ))}
                  </select>
                  <button disabled={!link || saving}>Link</button>
                </form>
                {!thread.tracked && (
                  <div className="notice">
                    <p>
                      Read this selected thread to see its contents. Gmail
                      permission covers the mailbox; Loop loads only threads you
                      select.
                    </p>
                    <button
                      disabled={saving}
                      onClick={() => void track(thread.id)}
                    >
                      Read conversation
                    </button>
                  </div>
                )}
                {thread.messages.map((m) => (
                  <article className="message" key={m.id}>
                    <header>
                      <strong>{m.sender}</strong>
                      <time>{new Date(m.sentAt).toLocaleString()}</time>
                    </header>
                    <p>{m.body}</p>
                  </article>
                ))}
                {thread.tracked && (
                  <button
                    disabled={saving}
                    onClick={() => void track(thread.id)}
                  >
                    Stop tracking this thread
                  </button>
                )}
              </>
            ) : (
              <div className="empty inbox-empty">
                <Mail size={28} />
                <h2>A little context goes a long way</h2>
                <p>
                  Select a conversation to read it and connect it to an
                  opportunity.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
