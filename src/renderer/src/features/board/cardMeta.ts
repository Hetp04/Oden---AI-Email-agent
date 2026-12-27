import type { Item } from '../../../../shared/items'

export type DateTone = 'danger' | 'warning' | 'muted' | 'subtle'

export interface CardDateInfo {
  label: string
  tone: DateTone
  kind: 'overdue' | 'today' | 'due' | 'follow-up' | 'none' | 'done'
}

const DAY_MS = 86_400_000

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

function formatMonthDay(value: string): string {
  return new Date(value).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  })
}

export function cardDateInfo(
  item: Item,
  now: Date,
  completedAt?: string,
): CardDateInfo {
  if (item.state === 'done') {
    const dateValue = completedAt ?? item.dueAt ?? now.toISOString()
    return {
      label: `Completed ${formatMonthDay(dateValue)}`,
      tone: 'muted',
      kind: 'done',
    }
  }

  if (item.dueAt) {
    const due = new Date(item.dueAt)
    const daysPast = Math.round(
      (startOfLocalDay(now) - startOfLocalDay(due)) / DAY_MS,
    )
    if (daysPast > 0) {
      return {
        label: daysPast === 1 ? 'Overdue 1 day' : `Overdue ${daysPast} days`,
        tone: 'danger',
        kind: 'overdue',
      }
    }
    if (daysPast === 0) {
      return {
        label: 'Due today',
        tone: 'warning',
        kind: 'today',
      }
    }
    return {
      label: `Due ${formatMonthDay(item.dueAt)}`,
      tone: 'muted',
      kind: 'due',
    }
  }

  if (item.owner === 'them' && item.followUpAt) {
    return {
      label: `Follow up ${formatMonthDay(item.followUpAt)}`,
      tone: 'muted',
      kind: 'follow-up',
    }
  }

  return {
    label: 'No due date',
    tone: 'subtle',
    kind: 'none',
  }
}

export function cardContextLine(item: Item, threadSubject?: string): string {
  const person = item.person.trim() || 'Personal'
  const subject = threadSubject?.trim()
  if (!subject) return person
  if (subject.toLowerCase() === item.title.trim().toLowerCase()) return person
  return `${person} · ${subject}`
}

export function sortColumnItems(
  items: Item[],
  completedAtById: Map<string, string>,
): Item[] {
  return [...items].sort((a, b) => {
    if (a.state === 'done' && b.state === 'done') {
      const aTime = Date.parse(completedAtById.get(a.id) ?? a.dueAt ?? '') || 0
      const bTime = Date.parse(completedAtById.get(b.id) ?? b.dueAt ?? '') || 0
      if (aTime !== bTime) return bTime - aTime
      return a.title.localeCompare(b.title)
    }

    const aDue = a.dueAt ? Date.parse(a.dueAt) : null
    const bDue = b.dueAt ? Date.parse(b.dueAt) : null
    if (aDue !== null && bDue !== null && aDue !== bDue) return aDue - bDue
    if (aDue !== null && bDue === null) return -1
    if (aDue === null && bDue !== null) return 1

    const aFollow = a.followUpAt ? Date.parse(a.followUpAt) : null
    const bFollow = b.followUpAt ? Date.parse(b.followUpAt) : null
    if (aFollow !== null && bFollow !== null && aFollow !== bFollow)
      return aFollow - bFollow
    if (aFollow !== null && bFollow === null) return -1
    if (aFollow === null && bFollow !== null) return 1

    return a.title.localeCompare(b.title)
  })
}
