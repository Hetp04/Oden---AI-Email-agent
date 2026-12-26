import { columnFor, type Item } from '../../../../shared/items'
import { Empty } from '../../components/Empty'
import { ItemCard } from './Board'
import { useWorkspace } from '../../state/workspace'

export function Today({
  items,
  now,
  onOpen,
}: {
  items: Item[]
  now: Date
  onOpen: (id: string) => void
}) {
  const events = useWorkspace((state) => state.activity)
  const end = new Date(now)
  end.setHours(23, 59, 59, 999)
  const active = items.filter(
    (item) => item.state === 'open' && columnFor(item, now),
  )
  const groups = [
    {
      title: 'Due today & overdue',
      detail: 'Deliverables with a deadline to keep an eye on.',
      items: active.filter((item) => item.dueAt && new Date(item.dueAt) <= end),
    },
    {
      title: 'Ready to follow up',
      detail: 'A gentle nudge could move things forward.',
      items: active.filter((item) => columnFor(item, now) === 'Follow up'),
    },
    {
      title: 'Coming up',
      detail: 'Keep a little space for what’s next.',
      items: active.filter((item) => item.dueAt && new Date(item.dueAt) > end),
    },
  ]
  return (
    <div className="today-content">
      {groups.map((group) => (
        <section key={group.title}>
          <div className="section-title">
            <h2>{group.title}</h2>
            <span>{group.items.length}</span>
          </div>
          <p className="section-subtitle">{group.detail}</p>
          {group.items.length ? (
            <div className="today-cards">
              {group.items.map((item) => (
                <ItemCard key={item.id} item={item} onOpen={onOpen} />
              ))}
            </div>
          ) : (
            <Empty
              title="All clear here"
              detail="There’s nothing scheduled in this group."
            />
          )}
        </section>
      ))}
      <section>
        <h2>Recent changes</h2>
        {events.length ? (
          <ul className="activity">
            {events
              .slice(-5)
              .reverse()
              .map((event) => (
                <li key={event.id}>
                  <button
                    className="text-button"
                    onClick={() => onOpen(event.itemId)}
                  >
                    {items.find((item) => item.id === event.itemId)?.title ??
                      'Suggestion'}
                  </button>
                  <span>{event.text}</span>
                </li>
              ))}
          </ul>
        ) : (
          <p className="muted">Your card changes will appear here.</p>
        )}
      </section>
    </div>
  )
}
