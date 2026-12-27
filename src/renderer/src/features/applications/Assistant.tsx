import { useState } from 'react'
import { ArrowUp, ArrowUpRight, Infinity as LoopIcon } from 'lucide-react'
import { useJobs } from '../../state/applications'

export function Assistant({
  context,
  setContext,
  open,
}: {
  context: string | null
  setContext: (id: string | null) => void
  open: (id: string) => void
}) {
  const { chat, applications, ai, run, busy } = useJobs()
  const [prompt, setPrompt] = useState('')
  async function ask(text: string) {
    if (await run(() => window.loop.jobs.ask(text, context))) setPrompt('')
  }
  return (
    <div className="assistant-page">
      <div className="assistant-top">
        <span className="muted small">
          {ai.enabled && ai.configured
            ? 'AI enabled · selected context'
            : 'Local assistant · no external AI calls'}
        </span>
        <button
          disabled={busy || !chat.length}
          onClick={() => void run(() => window.loop.jobs.clearChat())}
        >
          Clear conversation
        </button>
      </div>
      <div
        className="chat-history"
        role="log"
        aria-label="Assistant conversation"
      >
        {!chat.length ? (
          <div className="assistant-welcome">
            <LoopIcon size={34} />
            <h2>Your search, a little clearer.</h2>
            <p>Find the next step in your applications and conversations.</p>
            <div className="prompt-grid">
              {[
                'Which applications need a follow-up?',
                'Show applications waiting for a reply',
                'Show all applications',
              ].map((text) => (
                <button
                  key={text}
                  disabled={busy}
                  onClick={() => void ask(text)}
                >
                  {text}
                  <ArrowUpRight size={15} />
                </button>
              ))}
            </div>
          </div>
        ) : (
          chat.map((m) => (
            <article key={m.id} className={`chat-message ${m.role}`}>
              <small>{m.role === 'user' ? 'You' : 'Loop'}</small>
              <p>{m.text}</p>
              {m.role === 'assistant' && m.applicationIds.length > 0 && (
                <div className="source-links">
                  {m.applicationIds.map((id) => {
                    const a = applications.find((a) => a.id === id)
                    return a ? (
                      <button key={id} onClick={() => open(id)}>
                        {a.company}
                        <ArrowUpRight size={12} />
                      </button>
                    ) : null
                  })}
                </div>
              )}
            </article>
          ))
        )}
        {busy && (
          <p role="status" className="muted">
            Working with your application context…
          </p>
        )}
      </div>
      <form
        className="assistant-compose"
        onSubmit={(e) => {
          e.preventDefault()
          if (prompt.trim()) void ask(prompt)
        }}
      >
        <label className="context-select">
          Context
          <select
            value={context ?? ''}
            onChange={(e) => setContext(e.target.value || null)}
          >
            <option value="">All active applications</option>
            {applications
              .filter((a) => !a.archived)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.company} · {a.role}
                </option>
              ))}
          </select>
        </label>
        <div className="prompt-input">
          <textarea
            aria-label="Message Loop"
            placeholder="Ask about your job search…"
            rows={2}
            value={prompt}
            maxLength={4000}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <button
            className="primary icon-button"
            aria-label="Send to assistant"
            disabled={busy || !prompt.trim()}
          >
            <ArrowUp size={18} />
          </button>
        </div>
        <p className="small muted">
          Loop can help you review and draft. Nothing is sent to recruiters from
          this chat.
        </p>
      </form>
    </div>
  )
}
