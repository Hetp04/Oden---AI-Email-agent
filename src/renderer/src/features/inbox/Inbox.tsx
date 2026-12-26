import { useState } from 'react'
import { Check, Plus, Search } from 'lucide-react'
import { useDemo } from '../../demo/store'
import { Empty } from '../../components/Empty'

export function Inbox() {
  const threads = useDemo((state) => state.threads)
  const track = useDemo((state) => state.track)
  const [selected, setSelected] = useState(threads[0]?.id)
  const [query, setQuery] = useState('')
  const thread = threads.find((entry) => entry.id === selected)
  const filtered = threads.filter((entry) =>
    `${entry.subject} ${entry.person}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  )
  return (
    <>
      <div className="toolbar">
        <label className="search">
          <Search size={16} />
          <input
            aria-label="Search conversations"
            placeholder="Search demo conversations"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <span className="muted text-small">Demo fixtures · No live sync</span>
      </div>
      <div className="inbox-layout">
        <div className="thread-list">
          {filtered.length ? (
            filtered.map((entry) => (
              <button
                key={entry.id}
                className={`thread-row ${selected === entry.id ? 'selected' : ''}`}
                onClick={() => setSelected(entry.id)}
              >
                <span>
                  <strong>{entry.person}</strong>
                  {entry.tracked && <Check size={14} aria-label="Tracked" />}
                </span>
                <p>{entry.subject}</p>
              </button>
            ))
          ) : (
            <Empty title="No conversations" detail="Try a different search." />
          )}
        </div>
        <section className="thread-preview">
          {thread ? (
            <>
              <header>
                <h2>{thread.subject}</h2>
                <button onClick={() => track(thread.id)}>
                  {thread.tracked ? <Check size={15} /> : <Plus size={15} />}
                  {thread.tracked ? 'Stop tracking' : 'Track conversation'}
                </button>
              </header>
              <p className="muted text-small">
                {thread.tracked
                  ? 'Tracked in this demo. Existing cards remain when tracking stops.'
                  : 'Not tracked. Tracking does not run AI in demo mode.'}
              </p>
              {thread.messages.map((message) => (
                <article className="message" key={message.id}>
                  <header>
                    <strong>{message.sender}</strong>
                    <time>{new Date(message.sentAt).toLocaleString()}</time>
                  </header>
                  <p>{message.body}</p>
                </article>
              ))}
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
