import {
  ArrowRight,
  Check,
  Clock3,
  FilePenLine,
  History,
  Sun,
  CalendarDays,
} from 'lucide-react'
import { columnFor, tomorrowMorning, type Item } from '../../../../shared/items'
import { ItemSource, PersonAvatar, shortDate } from '../../components/ItemMeta'
import { useWorkspace } from '../../state/workspace'

export function Today({
  items,
  now,
  onOpen,
  onCompose,
  onBoard,
}: {
  items: Item[]
  now: Date
  onOpen: (id: string) => void
  onCompose: (id: string) => void
  onBoard: () => void
}) {
  const events = useWorkspace((state) => state.activity)
  const drafts = useWorkspace((state) => state.drafts)
  const save = useWorkspace((state) => state.save)
  const saving = useWorkspace((state) => state.saving)
  const end = new Date(now)
  end.setHours(23, 59, 59, 999)
  const active = items.filter(
    (item) => item.state === 'open' && columnFor(item, now),
  )
  const groups = [
    {
      title: 'Due today & overdue',
      icon: Sun,
      items: active.filter((item) => item.dueAt && new Date(item.dueAt) <= end),
    },
    {
      title: 'Ready to follow up',
      icon: Clock3,
      items: active.filter((item) => columnFor(item, now) === 'Follow up'),
    },
    {
      title: 'Coming up',
      icon: CalendarDays,
      items: active.filter((item) => item.dueAt && new Date(item.dueAt) > end),
    },
  ]
  const draftItems = items.filter(
    (item) => item.state !== 'archived' && drafts[item.id]?.trim(),
  )
  const attention = new Set(
    groups.slice(0, 2).flatMap((group) => group.items.map((item) => item.id)),
  ).size
  return (
    <div className="today-layout">
      <div className="today-content">
        <div className="focus-summary">
          <span className="summary-icon">
            <Sun size={22} />
          </span>
          <div>
            <h2>
              {attention
                ? `${attention} ${attention === 1 ? 'item needs' : 'items need'} your attention`
                : 'Nothing due today'}
            </h2>
          </div>
          <button className="quiet" onClick={onBoard}>
            View board
            <ArrowRight size={15} />
          </button>
        </div>
        {groups.map(({ title, icon: Icon, items: groupItems }) => (
          <section key={title}>
            <div className="section-title">
              <Icon size={16} />
              <h2>{title}</h2>
              <span className="section-count">{groupItems.length}</span>
            </div>
            {groupItems.length ? (
              <div className="today-rows">
                {groupItems.map((item) => (
                  <article className="today-row" key={item.id}>
                    <button
                      className="complete-button"
                      aria-label={`Complete ${item.title}`}
                      title="Mark complete"
                      disabled={saving}
                      onClick={() =>
                        void save({
                          ...item,
                          state: 'done',
                          snoozedUntil: null,
                        })
                      }
                    >
                      <Check size={14} />
                    </button>
                    <div className="today-row-main">
                      <button
                        className="card-title"
                        onClick={() => onOpen(item.id)}
                      >
                        {item.title}
                      </button>
                      <div className="row-meta">
                        <PersonAvatar name={item.person} />
                        <span>{item.person || 'Personal'}</span>
                        <span className="meta-divider">·</span>
                        <ItemSource linked={!!item.threadId} />
                      </div>
                    </div>
                    <div className="row-date">
                      <span>
                        {item.dueAt
                          ? `Due ${shortDate(item.dueAt)}`
                          : item.followUpAt
                            ? `Follow up ${shortDate(item.followUpAt)}`
                            : 'No deadline'}
                      </span>
                      <small>{columnFor(item, now)}</small>
                    </div>
                    <button
                      className="icon-button quiet"
                      aria-label={`Snooze ${item.title} until tomorrow`}
                      title="Snooze until tomorrow"
                      disabled={saving}
                      onClick={() =>
                        void save({
                          ...item,
                          snoozedUntil: tomorrowMorning(now).toISOString(),
                        })
                      }
                    >
                      <Clock3 size={15} />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <p className="quiet-empty">Nothing scheduled here.</p>
            )}
          </section>
        ))}
      </div>
      <aside className="today-aside">
        <section>
          <div className="section-title">
            <FilePenLine size={16} />
            <h2>Drafts</h2>
            <span className="section-count">{draftItems.length}</span>
          </div>
          {draftItems.length ? (
            draftItems.map((item) => (
              <button
                className="draft-row"
                key={item.id}
                onClick={() => onCompose(item.id)}
              >
                <span>
                  {item.title}
                  <small>{drafts[item.id]}</small>
                </span>
                <ArrowRight size={14} />
              </button>
            ))
          ) : (
            <p className="aside-empty">No drafts</p>
          )}
        </section>
        <section>
          <div className="section-title">
            <History size={16} />
            <h2>Recent changes</h2>
          </div>
          {events.length ? (
            <ul className="activity recent-activity">
              {events
                .slice(-5)
                .reverse()
                .map((event) => (
                  <li key={event.id}>
                    <span className="activity-dot" />
                    <div>
                      <button
                        className="text-button"
                        onClick={() => onOpen(event.itemId)}
                      >
                        {items.find((item) => item.id === event.itemId)
                          ?.title ?? 'Suggestion'}
                      </button>
                      <span>{event.text}</span>
                      <time>
                        {new Date(event.at).toLocaleTimeString([], {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </time>
                    </div>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="aside-empty">No recent changes</p>
          )}
        </section>
      </aside>
    </div>
  )
}
