import { useState } from 'react'
import { ArrowUpRight, Search } from 'lucide-react'
import type { Item } from '../../../shared/items'
import { Modal } from './Modal'
import { Empty } from './Empty'

export function QuickSearch({
  items,
  onOpen,
  onClose,
}: {
  items: Item[]
  onOpen: (id: string) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const results = items
    .filter(
      (item) =>
        item.state !== 'archived' &&
        `${item.title} ${item.person}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .slice(0, 20)
  return (
    <Modal title="Search workspace" onClose={onClose}>
      <div className="quick-search">
        <label className="search">
          <Search size={18} />
          <input
            aria-label="Search workspace cards"
            placeholder="Find a card or person…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <p className="eyebrow">{query ? 'Matching cards' : 'Your cards'}</p>
        {results.map((item) => (
          <button
            className="search-result"
            key={item.id}
            onClick={() => onOpen(item.id)}
          >
            <span>
              {item.title}
              <small>
                {item.person || 'Personal'} ·{' '}
                {item.state === 'done'
                  ? 'Done'
                  : item.owner === 'me'
                    ? 'Needs my action'
                    : 'Waiting on them'}
              </small>
            </span>
            <ArrowUpRight size={16} />
          </button>
        ))}
        {!results.length && (
          <Empty
            title="No matching cards"
            detail="Try another title or person’s name."
          />
        )}
      </div>
    </Modal>
  )
}
