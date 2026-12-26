import { useState, type FormEvent } from 'react'
import type { Item, Owner } from '../../../../shared/items'
import { Modal } from '../../components/Modal'
import { useWorkspace } from '../../state/workspace'

export function localInput(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16)
}

export function ItemEditor({
  item,
  onClose,
}: {
  item?: Item
  onClose: () => void
}) {
  const threads = useWorkspace((state) => state.threads)
  const saving = useWorkspace((state) => state.saving)
  const [threadId, setThreadId] = useState(item?.threadId ?? '')
  const save = useWorkspace((state) => state.save)
  const [version] = useState(item?.version ?? 1)
  const [title, setTitle] = useState(item?.title ?? '')
  const [person, setPerson] = useState(item?.person ?? '')
  const [owner, setOwner] = useState<Owner>(item?.owner ?? 'me')
  const [due, setDue] = useState(localInput(item?.dueAt ?? null))
  const [followUp, setFollowUp] = useState(localInput(item?.followUpAt ?? null))
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return
    const saved = await save(
      {
        id: item?.id ?? crypto.randomUUID(),
        title: title.trim(),
        person: person.trim(),
        owner,
        state: item?.state ?? 'open',
        dueAt: due ? new Date(due).toISOString() : null,
        followUpAt:
          owner === 'them' && followUp
            ? new Date(followUp).toISOString()
            : null,
        snoozedUntil: item?.snoozedUntil ?? null,
        threadId: threadId || null,
        evidence: item?.threadId === threadId ? (item?.evidence ?? null) : null,
        version,
      },
      item ? 'Card edited' : 'Card created',
    )
    if (saved) onClose()
  }
  return (
    <Modal title={item ? 'Edit card' : 'New card'} onClose={onClose}>
      <form onSubmit={submit} className="form-stack">
        <label>
          Deliverable
          <input
            autoFocus
            required
            maxLength={240}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What needs to happen?"
          />
        </label>
        <div className="form-row">
          <label>
            Owner
            <select
              value={owner}
              onChange={(event) =>
                setOwner(event.target.value === 'them' ? 'them' : 'me')
              }
            >
              <option value="me">Me</option>
              <option value="them">Someone else</option>
            </select>
          </label>
          <label>
            Person
            <input
              maxLength={120}
              value={person}
              onChange={(event) => setPerson(event.target.value)}
              placeholder="Name"
            />
          </label>
        </div>
        <label>
          Promised deadline <span className="muted">(optional)</span>
          <input
            type="datetime-local"
            value={due}
            onChange={(event) => setDue(event.target.value)}
          />
        </label>
        {owner === 'them' && (
          <label>
            Follow-up time
            <input
              type="datetime-local"
              required
              value={followUp}
              onChange={(event) => setFollowUp(event.target.value)}
            />
            <span className="field-hint">
              Choose when to check back. This is separate from the deadline.
            </span>
          </label>
        )}
        <label>
          Source conversation (optional)
          <select
            value={threadId}
            onChange={(event) => setThreadId(event.target.value)}
          >
            <option value="">None</option>
            {threads
              .filter((thread) => thread.tracked)
              .map((thread) => (
                <option key={thread.id} value={thread.id}>
                  {thread.subject}
                </option>
              ))}
          </select>
        </label>
        <p className="field-hint">
          Times use {Intl.DateTimeFormat().resolvedOptions().timeZone}.
        </p>
        <footer className="dialog-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" type="submit" disabled={saving}>
            Save card
          </button>
        </footer>
      </form>
    </Modal>
  )
}
