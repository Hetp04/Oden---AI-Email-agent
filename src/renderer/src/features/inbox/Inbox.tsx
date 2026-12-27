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
    [query, setQuery] = useState('')
  const readThread = useWorkspace((state) => state.readThread)
  useEffect(() => {
    if (selected) void readThread(selected)
  }, [selected, readThread])
  const thread = threads.find((entry) => entry.id === selected)
  const filtered = threads.filter((entry) =>
    mode === 'demo'
      ? `${entry.subject} ${entry.person}`
          .toLowerCase()
          .includes(query.toLowerCase())
      : !listedIds || listedIds.includes(entry.id),
  )
  return (
    <>
      <form
        className="toolbar"
        onSubmit={(event) => {
          event.preventDefault()
          if (mode === 'live') void list(query)
        }}
      >
        <label className="search">
          <Search size={16} />
          <input
            aria-label="Search conversations"
            placeholder={
              mode === 'demo' ? 'Search demo conversations' : 'Search Gmail'
            }
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {mode === 'live' && (
          <button disabled={!gmail.connected || saving} type="submit">
            <RefreshCw size={16} />
            {saving ? 'Loading…' : 'Search / refresh'}
          </button>
        )}
        <span className="muted text-small">
          {mode === 'demo'
            ? 'Demo fixtures · No live sync'
            : gmail.lastChecked
              ? `Last checked ${new Date(gmail.lastChecked).toLocaleTimeString()}`
              : 'No successful check yet'}
        </span>
      </form>
      {mode === 'live' && (
        <p className="view-note">
          Only metadata is fetched here. Track a thread to download its
          plain-text messages. AI is currently off.
        </p>
      )}
      <div className="inbox-layout">
        <div className="thread-list" aria-label="Conversations">
          <div className="thread-list-heading">
            Conversations<span>{filtered.length}</span>
          </div>
          {filtered.length ? (
            filtered.map((entry) => (
              <button
                key={entry.id}
                className={`thread-row ${selected === entry.id ? 'selected' : ''}`}
                onClick={() => setSelected(entry.id)}
              >
                <div className="thread-person">
                  <PersonAvatar name={entry.person} />
                  <strong>{entry.person}</strong>
                  {entry.tracked && (
                    <span className="tracked-label">
                      <Check size={12} />
                      Tracked
                    </span>
                  )}
                </div>
                <p className="thread-subject">{entry.subject}</p>
                <p className="thread-snippet">
                  {entry.messages.at(-1)?.body ??
                    'Select to view conversation details'}
                </p>
              </button>
            ))
          ) : (
            <Empty
              title="No conversations"
              detail={
                mode === 'demo'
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
                  Gmail conversation
                </span>
                <h2>{thread.subject}</h2>
                <div className="action-row">
                  <button
                    disabled={saving || (mode === 'live' && !gmail.connected)}
                    onClick={() => void track(thread.id)}
                  >
                    {thread.tracked ? <Check size={15} /> : <Plus size={15} />}{' '}
                    {thread.tracked ? 'Stop tracking' : 'Track conversation'}
                  </button>
                  {mode === 'live' && (
                    <button onClick={() => void openGmail(thread.id)}>
                      Open Gmail search
                    </button>
                  )}
                </div>
              </header>
              <p className="muted text-small">
                {thread.tracked
                  ? 'Tracked. Existing cards remain when tracking stops.'
                  : 'Not tracked. Tracking fetches this conversation for local use.'}
              </p>
              {thread.messages.map((message) => (
                <article className="message" key={message.id}>
                  <header>
                    <span className="person-inline">
                      <PersonAvatar name={message.sender} />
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
                      : 'Track to read messages'
                  }
                  detail={
                    thread.tracked
                      ? 'The source may have been removed, or is not cached yet.'
                      : 'Loop does not download unselected message bodies.'
                  }
                />
              )}
            </>
          ) : (
            <Empty
              title="Select a conversation"
              detail="Read its messages and choose whether to track it."
            />
          )}
        </section>
      </div>
    </>
  )
}
