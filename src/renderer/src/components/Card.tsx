import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock3,
} from 'lucide-react'
import type { Item } from '../../../shared/items'
import { PersonAvatar } from './ItemMeta'
import {
  cardContextLine,
  cardDateInfo,
  type CardDateInfo,
} from '../features/board/cardMeta'

function DateIcon({ kind }: { kind: CardDateInfo['kind'] }) {
  switch (kind) {
    case 'overdue':
      return <AlertCircle size={12} aria-hidden="true" />
    case 'today':
    case 'follow-up':
      return <Clock3 size={12} aria-hidden="true" />
    case 'done':
      return <CheckCircle2 size={12} aria-hidden="true" />
    case 'due':
    case 'none':
      return <Calendar size={12} aria-hidden="true" />
  }
}

export function Card({
  item,
  threadSubject,
  now,
  completedAt,
  onOpen,
  draggable = false,
}: {
  item: Item
  threadSubject?: string | undefined
  now: Date
  completedAt?: string | undefined
  onOpen: (id: string) => void
  draggable?: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: item.id, disabled: !draggable })
  const dateInfo = cardDateInfo(item, now, completedAt)
  const context = cardContextLine(item, threadSubject)

  return (
    <button
      type="button"
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={`loop-card ${isDragging ? 'is-dragging' : ''}`}
      aria-label={item.title}
      onClick={() => onOpen(item.id)}
      {...attributes}
      {...listeners}
    >
      <span className="loop-card-title">{item.title}</span>
      <span className="loop-card-meta">
        <PersonAvatar name={item.person} size="sm" />
        <span className="loop-card-context">{context}</span>
      </span>
      <span className={`loop-card-date tone-${dateInfo.tone}`}>
        <DateIcon kind={dateInfo.kind} />
        <span>{dateInfo.label}</span>
      </span>
    </button>
  )
}
