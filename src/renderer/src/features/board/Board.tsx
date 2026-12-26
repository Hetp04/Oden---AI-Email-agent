import { useWorkspace } from '../../state/workspace'
import { useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import {
  GripVertical,
  LayoutList,
  Columns3,
  Search,
  Mail,
  CalendarDays,
} from 'lucide-react'
import {
  columnFor,
  columns,
  type Column,
  type Item,
} from '../../../../shared/items'
import { Empty } from '../../components/Empty'

export function ItemCard({
  item,
  onOpen,
  draggable = false,
}: {
  item: Item
  onOpen: (id: string) => void
  draggable?: boolean
}) {
  const mode = useWorkspace((state) => state.mode)
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: item.id, disabled: !draggable })
  return (
    <article
      className={`item-card ${isDragging ? 'dragging' : ''}`}
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
    >
      <div className="card-heading">
        <button className="card-title" onClick={() => onOpen(item.id)}>
          {item.title}
        </button>
        {draggable && (
          <button
            className="drag-handle"
            {...attributes}
            {...listeners}
            aria-label={`Move ${item.title}`}
          >
            <GripVertical size={16} />
          </button>
        )}
      </div>
      <p className="card-person">
        {item.person || 'Personal'} · {item.owner === 'me' ? 'You' : 'Them'}
      </p>
      <footer>
        <span>
          <Mail size={12} />
          {item.threadId
            ? mode === 'demo'
              ? 'Demo email'
              : 'Gmail'
            : 'Manual'}
        </span>
        {item.dueAt && (
          <span>
            <CalendarDays size={12} />
            Due{' '}
            {new Date(item.dueAt).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
            })}
          </span>
        )}
        {item.owner === 'them' && item.followUpAt && item.state === 'open' && (
          <span>
            Follow up{' '}
            {new Date(item.followUpAt).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
            })}
          </span>
        )}
      </footer>
    </article>
  )
}

function BoardColumn({
  column,
  items,
  onOpen,
}: {
  column: Column
  items: Item[]
  onOpen: (id: string) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column })
  return (
    <section
      className={`board-column ${isOver ? 'drop-target' : ''}`}
      ref={setNodeRef}
      aria-label={column}
    >
      <header>
        <span className={`column-dot column-${columns.indexOf(column)}`} />
        <h3>{column}</h3>
        <span className="count">{items.length}</span>
      </header>
      {items.map((item) => (
        <ItemCard key={item.id} item={item} onOpen={onOpen} draggable />
      ))}
      {!items.length && <p className="column-empty">Nothing here yet</p>}
    </section>
  )
}

export function Board({
  items,
  now,
  onOpen,
  onMove,
}: {
  items: Item[]
  now: Date
  onOpen: (id: string) => void
  onMove: (id: string, column: Column) => void
}) {
  const [query, setQuery] = useState('')
  const [owner, setOwner] = useState('all')
  const [visibility, setVisibility] = useState('active')
  const [list, setList] = useState(false)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  )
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
      <div className="toolbar">
        <label className="search">
          <Search size={16} />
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
        <button
          className="icon-button"
          aria-label={list ? 'Show board' : 'Show list'}
          onClick={() => setList(!list)}
        >
          {list ? <Columns3 size={18} /> : <LayoutList size={18} />}
        </button>
      </div>
      {!filtered.length ? (
        <Empty
          title="No cards found"
          detail="Try another search or filter, or add a new card."
        />
      ) : list || visibility !== 'active' ? (
        <div className="item-list">
          {filtered.map((item) => (
            <ItemCard key={item.id} item={item} onOpen={onOpen} />
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          onDragEnd={({ active, over }) => {
            const column = columns.find((entry) => entry === over?.id)
            if (column) onMove(String(active.id), column)
          }}
        >
          <div className="board">
            {columns.map((column) => (
              <BoardColumn
                key={column}
                column={column}
                items={filtered.filter(
                  (item) => columnFor(item, now) === column,
                )}
                onOpen={onOpen}
              />
            ))}
          </div>
        </DndContext>
      )}
      <p className="view-note">
        Move cards with the grip, or open a card and use “Move to”. Every move
        asks for confirmation.
      </p>
    </>
  )
}
