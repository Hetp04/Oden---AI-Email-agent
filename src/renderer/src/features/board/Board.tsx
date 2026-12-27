import { useMemo, useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  LayoutList,
  Columns3,
  Search,
  ArrowUpRight,
  X,
} from 'lucide-react'
import {
  columnFor,
  columns,
  tomorrowMorning,
  type Column,
  type Item,
} from '../../../../shared/items'
import { useWorkspace } from '../../state/workspace'
import { Card } from '../../components/Card'
import { ItemSource, PersonAvatar, shortDate } from '../../components/ItemMeta'
import { Empty } from '../../components/Empty'
import { sortColumnItems } from './cardMeta'

function BoardColumn({
  column,
  items,
  threadSubjects,
  completedAtById,
  now,
  onOpen,
}: {
  column: Column
  items: Item[]
  threadSubjects: Map<string, string>
  completedAtById: Map<string, string>
  now: Date
  onOpen: (id: string) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column })
  return (
    <section
      className={`board-column ${isOver ? 'drop-target' : ''}`}
      ref={setNodeRef}
      aria-label={column}
    >
      <header className="board-column-header">
        <h3>{column}</h3>
        <span className="count">{items.length}</span>
      </header>
      <div className="board-column-cards">
        {items.map((item) => (
          <Card
            key={item.id}
            item={item}
            threadSubject={
              item.threadId ? threadSubjects.get(item.threadId) : undefined
            }
            now={now}
            completedAt={completedAtById.get(item.id)}
            onOpen={onOpen}
            draggable
          />
        ))}
        {!items.length && (
          <p className="column-empty">
            {column === 'Done' ? 'Completed cards will appear here.' : 'Nothing here yet.'}
          </p>
        )}
      </div>
    </section>
  )
}

export function Board({
  items,
  now,
  onOpen,
  onDragMove,
}: {
  items: Item[]
  now: Date
  onOpen: (id: string) => void
  onDragMove: (item: Item, column: Column, followUpAt?: string) => void
}) {
  const threads = useWorkspace((state) => state.threads)
  const activity = useWorkspace((state) => state.activity)
  const [query, setQuery] = useState('')
  const [owner, setOwner] = useState('all')
  const [visibility, setVisibility] = useState('active')
  const [list, setList] = useState(false)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  )

  const threadSubjects = useMemo(
    () => new Map(threads.map((thread) => [thread.id, thread.subject])),
    [threads],
  )
  const completedAtById = useMemo(() => {
    const map = new Map<string, string>()
    for (const entry of activity) {
      if (entry.text.toLowerCase().includes('completed')) {
        const previous = map.get(entry.itemId)
        if (!previous || entry.at > previous) map.set(entry.itemId, entry.at)
      }
    }
    return map
  }, [activity])

  const filtered = items.filter((item) => {
    const visible =
      visibility === 'archived'
        ? item.state === 'archived'
        : visibility === 'snoozed'
          ? item.state === 'open' &&
            !!item.snoozedUntil &&
            new Date(item.snoozedUntil) > now
          : columnFor(item, now) !== null
    return (
      visible &&
      (owner === 'all' || item.owner === owner) &&
      `${item.title} ${item.person}`.toLowerCase().includes(query.toLowerCase())
    )
  })

  return (
    <>
      <div className="board-controls">
        <div className="view-tabs" aria-label="Card view">
          <button
            aria-label="Show board"
            aria-pressed={!list}
            className={!list ? 'selected' : ''}
            onClick={() => setList(false)}
          >
            <Columns3 size={15} />
            Board
          </button>
          <button
            aria-label="Show list"
            aria-pressed={list}
            className={list ? 'selected' : ''}
            onClick={() => setList(true)}
          >
            <LayoutList size={15} />
            List
          </button>
        </div>
        <div className="board-filters">
          <label className="search">
            <Search size={15} />
            <input
              aria-label="Search cards"
              placeholder="Search cards or people"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <select
            aria-label="Filter owner"
            value={owner}
            onChange={(event) => setOwner(event.target.value)}
          >
            <option value="all">All owners</option>
            <option value="me">Me</option>
            <option value="them">Them</option>
          </select>
          <select
            aria-label="Filter status"
            value={visibility}
            onChange={(event) => setVisibility(event.target.value)}
          >
            <option value="active">Active & done</option>
            <option value="snoozed">Snoozed</option>
            <option value="archived">Archived</option>
          </select>
          {(query || owner !== 'all' || visibility !== 'active') && (
            <button
              className="quiet"
              onClick={() => {
                setQuery('')
                setOwner('all')
                setVisibility('active')
              }}
            >
              <X size={14} />
              Clear filters
            </button>
          )}
          <span className="text-small muted board-count">
            {filtered.length} {filtered.length === 1 ? 'card' : 'cards'}
          </span>
        </div>
      </div>
      {!filtered.length ? (
        <Empty
          title="No cards found"
          detail="Try another search or filter, or add a new card."
        />
      ) : list || visibility !== 'active' ? (
        <div className="table-scroll">
          <table className="item-table">
            <thead>
              <tr>
                <th>Deliverable</th>
                <th>Person</th>
                <th>Status</th>
                <th>Due date</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <button
                      className="table-title"
                      onClick={() => onOpen(item.id)}
                    >
                      {item.title}
                      <ArrowUpRight size={14} />
                    </button>
                  </td>
                  <td>
                    <span className="person-inline">
                      <PersonAvatar name={item.person} />
                      {item.person || 'Personal'}
                    </span>
                  </td>
                  <td>
                    <span className="status-pill">
                      {columnFor(item, now) ??
                        (item.state === 'archived' ? 'Archived' : 'Snoozed')}
                    </span>
                  </td>
                  <td>{item.dueAt ? shortDate(item.dueAt) : '—'}</td>
                  <td>
                    <ItemSource linked={!!item.threadId} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          onDragEnd={({ active, over }) => {
            const targetColumn = columns.find((entry) => entry === over?.id)
            if (!targetColumn) return
            const item = items.find((entry) => entry.id === String(active.id))
            if (!item || columnFor(item, now) === targetColumn) return
            const followUpAt =
              targetColumn === 'Waiting on them'
                ? item.followUpAt && new Date(item.followUpAt) > now
                  ? item.followUpAt
                  : tomorrowMorning(now).toISOString()
                : undefined
            onDragMove(item, targetColumn, followUpAt)
          }}
        >
          <div className="board">
            {columns.map((column) => (
              <BoardColumn
                key={column}
                column={column}
                items={sortColumnItems(
                  filtered.filter((item) => columnFor(item, now) === column),
                  completedAtById,
                )}
                threadSubjects={threadSubjects}
                completedAtById={completedAtById}
                now={now}
                onOpen={onOpen}
              />
            ))}
          </div>
        </DndContext>
      )}
    </>
  )
}
