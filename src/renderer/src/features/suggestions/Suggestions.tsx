import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Empty } from '../../components/Empty'
import { useWorkspace } from '../../state/workspace'
import type { Suggestion } from '../../../../shared/workspace'

function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
  const [title, setTitle] = useState(suggestion.item.title)
  const review = useWorkspace((state) => state.review)
  return (
    <article className="suggestion-card">
      <p className="eyebrow">Suggested new card · {suggestion.item.person}</p>
      <label>
        Deliverable
        <input
          aria-label="Suggested deliverable"
          value={title}
          maxLength={240}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      <p className="muted text-small">
        Owner: {suggestion.item.owner === 'me' ? 'You' : 'Them'} · No deadline
        inferred
      </p>
      <blockquote>{suggestion.item.evidence}</blockquote>
      <p className="muted text-small">
        Review the source and edit the title before approving. This is a
        synthetic suggestion.
      </p>
      <div className="action-row">
        <button
          className="primary"
          disabled={!title.trim()}
          onClick={() => review(suggestion.id, title.trim())}
        >
          <Check size={15} />
          Approve card
        </button>
        <button onClick={() => review(suggestion.id, null)}>
          <X size={15} />
          Reject
        </button>
      </div>
    </article>
  )
}

export function Suggestions() {
  const suggestions = useWorkspace((state) => state.suggestions)
  const pending = suggestions.filter(
    (suggestion) => suggestion.status === 'pending',
  )
  return pending.length ? (
    <div className="suggestions-list">
      {pending.map((suggestion) => (
        <SuggestionCard key={suggestion.id} suggestion={suggestion} />
      ))}
    </div>
  ) : (
    <Empty
      title="No suggestions to review"
      detail="There are no pending suggestions. Undo can restore your last review."
    />
  )
}
