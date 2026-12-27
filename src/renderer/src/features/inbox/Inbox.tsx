import { useEffect, useState } from 'react'
import { Check, Plus, Search, RefreshCw } from 'lucide-react'
import { useWorkspace } from '../../state/workspace'
import { PersonAvatar } from '../../components/ItemMeta'
import gmailLogo from '../../assets/gmail.png'
import { Empty } from '../../components/Empty'

export function Inbox() {
  const threads = useWorkspace((state) => state.threads),
    track = useWorkspace((state) => state.track),
    mode = useWorkspace((state) => state.mode),
    gmail = useWorkspace((state) => state.gmail),
    saving = useWorkspace((state) => state.saving),
    list = useWorkspace((state) => state.listThreads),
    openGmail = useWorkspace((state) => state.openGmail),
    listedIds = useWorkspace((state) => state.listedThreadIds)
  const [selected, setSelected] = useState(threads[0]?.id),
    [query, setQuery] = useState(''),
    [scope, setScope] = useState<'all' | 'tracked'>('all')
  const readThread = useWorkspace((state) => state.readThread)
  useEffect(() => {
    if (selected) void readThread(selected)
  }, [selected, readThread])

  const baseThreads = threads.filter((entry) =>
    mode === 'demo'
      ? `${entry.subject} ${entry.person}`
          .toLowerCase()
          .includes(query.toLowerCase())
      : !listedIds || listedIds.includes(entry.id),
  )
  const trackedCount = baseThreads.filter((entry) => entry.tracked).length
  const filtered =
    scope === 'tracked'
      ? baseThreads.filter((entry) => entry.tracked)
      : baseThreads
  const thread = threads.find((entry) => entry.id === selected)

  return (
    <>
      <form
        className="toolbar inbox-toolbar"
        onSubmit={(event) => {
          event.preventDefault()
          if (mode === 'live') void list(query)
        }}
      >
        <div className="inbox-scope-tabs" role="group" aria-label="Filter threads">
          <button
            type="button"
            className={scope === 'all' ? 'selected' : ''}
            onClick={() => setScope('all')}
          >
            All ({baseThreads.length})
          </button>
          <button
            type="button"
            className={scope === 'tracked' ? 'selected' : ''}
            onClick={() => setScope('tracked')}
          >
            Tracked ({trackedCount})
          </button>
        </div>
        <label className="search">
          <Search size={15} />
          <input
            aria-label="Search conversations"
            placeholder="Search conversations"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {mode === 'live' && (
          <button disabled={!gmail.connected || saving} type="submit">
            <RefreshCw size={15} />
            {saving ? 'Loading…' : 'Search / refresh'}
          </button>
        )}
      </form>
      <div className="inbox-layout">
        <div className="thread-list" aria-label="Conversations">
          {filtered.length ? (
            filtered.map((entry) => (
              <div
                key={entry.id}
                className={`thread-item ${selected === entry.id ? 'selected' : ''}`}
              >
                <button
                  type="button"
                  className="thread-row"
                  onClick={() => setSelected(entry.id)}
                >
                  <div className="thread-person">
                    <PersonAvatar name={entry.person} size="sm" />
                    <strong>{entry.person}</strong>
                  </div>
                  <p className="thread-subject">{entry.subject}</p>
                  <p className="thread-snippet">
                    {entry.messages.at(-1)?.body ?? 'Click to preview'}
                  </p>
                </button>
                <button
                  type="button"
                  className={`thread-track-toggle ${entry.tracked ? 'is-tracked' : ''}`}
                  disabled={saving || (mode === 'live' && !gmail.connected)}
                  aria-label={
                    entry.tracked
                      ? `Stop tracking ${entry.subject}`
                      : `Track ${entry.subject}`
                  }
                  onClick={() => void track(entry.id)}
                >
                  {entry.tracked ? <Check size={12} /> : <Plus size={12} />}
                  {entry.tracked ? 'Tracked' : 'Track'}
                </button>
              </div>
            ))
          ) : (
            <Empty
              title="No conversations"
              detail={
                scope === 'tracked'
                  ? 'Pick a conversation from All to track it.'
                  : mode === 'demo'
                    ? 'Try a different search.'
                    : gmail.connected
                      ? 'Search or refresh to load recent threads.'
                      : 'Connect Gmail in Connections to choose threads.'
              }
            />
          )}
          {mode === 'live' && gmail.hasMore && (
            <button disabled={saving} onClick={() => void list(query, true)}>
              Load more threads
            </button>
          )}
        </div>
        <section className="thread-preview" aria-label="Conversation preview">
          {thread ? (
            <>
              <header>
                <span className="item-source">
                  <img src={gmailLogo} width={16} height={16} alt="" />
                  Gmail
                </span>
                <h2>{thread.subject}</h2>
                <div className="action-row">
                  <button
                    className={thread.tracked ? '' : 'primary'}
                    disabled={saving || (mode === 'live' && !gmail.connected)}
                    onClick={() => void track(thread.id)}
                  >
                    {thread.tracked ? <Check size={15} /> : <Plus size={15} />}{' '}
                    {thread.tracked ? 'Stop tracking' : 'Track conversation'}
                  </button>
                  {mode === 'live' && (
                    <button onClick={() => void openGmail(thread.id)}>
                      Open in Gmail
                    </button>
                  )}
                </div>
              </header>
              {thread.messages.map((message) => (
                <article className="message" key={message.id}>
                  <header>
                    <span className="person-inline">
                      <PersonAvatar name={message.sender} size="sm" />
                      <strong>{message.sender}</strong>
                    </span>
                    <time>{new Date(message.sentAt).toLocaleString()}</time>
                  </header>
                  <p>{message.body}</p>
                </article>
              ))}
              {!thread.messages.length && (
                <Empty
                  title={
                    thread.tracked
                      ? 'Messages unavailable'
                      : 'Not tracked yet'
                  }
                  detail={
                    thread.tracked
                      ? 'The source may have been removed, or is not cached yet.'
                      : 'Click Track conversation to fetch messages and watch for replies.'
                  }
                />
              )}
            </>
          ) : (
            <Empty
              title="Select a conversation"
              detail="Pick which conversations you want Loop to track."
            />
          )}
        </section>
      </div>
    </>
  )
}
