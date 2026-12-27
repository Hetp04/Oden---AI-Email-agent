import { useEffect } from 'react'
import { Archive, Check, Clock3, Pencil, RotateCcw, Send } from 'lucide-react'
import {
  columns,
  columnFor,
  tomorrowMorning,
  type Column,
  type Item,
} from '../../../../shared/items'
import { ItemSource } from '../../components/ItemMeta'
import { Modal } from '../../components/Modal'
import { useWorkspace } from '../../state/workspace'

export function ItemDetail({
  item,
  onClose,
  onEdit,
  onMove,
  onCompose,
  now,
}: {
  item: Item
  onClose: () => void
  onEdit: () => void
  onMove: (column: Column) => void
  onCompose: () => void
  now: Date
}) {
  const readThread = useWorkspace((state) => state.readThread)
  useEffect(() => {
    if (item.threadId) void readThread(item.threadId)
  }, [item.threadId, readThread])
  const mode = useWorkspace((state) => state.mode)
  const openGmail = useWorkspace((state) => state.openGmail)
  const thread = useWorkspace((state) =>
    state.threads.find((entry) => entry.id === item.threadId),
  )
  const activity = useWorkspace((state) => state.activity)
  const save = useWorkspace((state) => state.save)
  return (
    <Modal title="Card details" onClose={onClose}>
      <div className="detail-content">
        <p className="eyebrow">
          {columnFor(item, now) ??
            (item.state === 'archived' ? 'Archived' : 'Snoozed')}
        </p>
        <h3 className="detail-title">{item.title}</h3>
        <p className="muted detail-meta-line">
          <span>
            {item.owner === 'me' ? 'You owe' : 'Waiting on'} ·{' '}
            {item.person || 'Just you'}
          </span>
          <ItemSource linked={!!item.threadId} />
        </p>
        <dl className="detail-dates">
          <dt>Promised deadline</dt>
          <dd>
            {item.dueAt ? new Date(item.dueAt).toLocaleString() : 'No deadline'}
          </dd>
          <dt>Follow-up</dt>
          <dd>
            {item.followUpAt
              ? new Date(item.followUpAt).toLocaleString()
              : 'Not scheduled'}
          </dd>
          {item.snoozedUntil && (
            <>
              <dt>Snoozed until</dt>
              <dd>{new Date(item.snoozedUntil).toLocaleString()}</dd>
            </>
          )}
        </dl>
        <div className="action-row">
          <button onClick={onEdit}>
            <Pencil size={15} />
            Edit
          </button>
          <button
            onClick={() =>
              save(
                {
                  ...item,
                  state: item.state === 'open' ? 'done' : 'open',
                  snoozedUntil: null,
                },
                item.state === 'open' ? 'Completed' : 'Reopened',
              )
            }
          >
            <Check size={15} />
            {item.state === 'open' ? 'Complete' : 'Reopen'}
          </button>
          {item.state === 'open' && (
            <button
              onClick={() =>
                save(
                  {
                    ...item,
                    snoozedUntil: item.snoozedUntil
                      ? null
                      : tomorrowMorning(now).toISOString(),
                  },
                  item.snoozedUntil ? 'Unsnoozed' : 'Snoozed until tomorrow',
                )
              }
            >
              <Clock3 size={15} />
              {item.snoozedUntil ? 'Unsnooze' : 'Snooze until tomorrow'}
            </button>
          )}
          {item.state !== 'archived' && (
            <button
              onClick={async () => {
                if (await save({ ...item, state: 'archived' }, 'Archived'))
                  onClose()
              }}
            >
              <Archive size={15} />
              Archive
            </button>
          )}
        </div>
        <label>
          Move to
          <select
            aria-label="Move to"
            value=""
            onChange={(event) => {
              const column = columns.find(
                (value) => value === event.target.value,
              )
              if (column) onMove(column)
            }}
          >
            <option value="" disabled>
              Choose a column…
            </option>
            {columns.map((column) => (
              <option key={column}>{column}</option>
            ))}
          </select>
        </label>
        {item.evidence && (
          <section>
            <h4>Source evidence</h4>
            {thread &&
              !thread.messages.some(
                (message) =>
                  item.evidence && message.body.includes(item.evidence),
              ) && (
                <p className="error-text text-small">
                  This evidence is unavailable in the currently cached
                  conversation.
                </p>
              )}
            <blockquote>{item.evidence}</blockquote>
          </section>
        )}
        {thread && (
          <section>
            <h4>{thread.subject}</h4>
            {thread.messages.map((message) => (
              <article className="message" key={message.id}>
                <header>
                  <strong>{message.sender}</strong>
                  <time>{new Date(message.sentAt).toLocaleDateString()}</time>
                </header>
                <p>{message.body}</p>
              </article>
            ))}
            <div className="action-row">
              <button onClick={onCompose}>
                <Send size={15} />
                Draft reply
              </button>
              <button
                disabled={mode === 'demo'}
                onClick={() => void openGmail(thread.id)}
                title={
                  mode === 'demo'
                    ? 'Synthetic conversations do not exist in Gmail'
                    : 'Open Gmail search for this subject'
                }
              >
                Open Gmail search
              </button>
            </div>
          </section>
        )}
        <section>
          <h4>Activity</h4>
          <ul className="activity">
            <li>
              <RotateCcw size={13} />
              {mode === 'demo'
                ? 'Loaded from demo fixtures'
                : 'Tracked locally'}
            </li>
            {activity
              .filter((entry) => entry.itemId === item.id)
              .map((entry) => (
                <li key={entry.id}>
                  {entry.text}
                  <time>
                    {new Date(entry.at).toLocaleTimeString([], {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </time>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </Modal>
  )
}
