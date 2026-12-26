export const columns = [
  'Needs my action',
  'Waiting on them',
  'Follow up',
  'Done',
] as const
export type Column = (typeof columns)[number]
export type Owner = 'me' | 'them'

export interface Item {
  id: string
  title: string
  person: string
  owner: Owner
  state: 'open' | 'done' | 'archived'
  dueAt: string | null
  followUpAt: string | null
  snoozedUntil: string | null
  threadId: string | null
  evidence: string | null
  version: number
}

export function columnFor(item: Item, now: Date): Column | null {
  if (item.state === 'archived') return null
  if (item.state === 'done') return 'Done'
  if (item.snoozedUntil && new Date(item.snoozedUntil) > now) return null
  if (item.owner === 'me') return 'Needs my action'
  return item.followUpAt && new Date(item.followUpAt) <= now
    ? 'Follow up'
    : 'Waiting on them'
}

export function moveItem(
  item: Item,
  column: Column,
  now: Date,
  followUpAt?: string,
): Item {
  if (column === 'Done') return { ...item, state: 'done', snoozedUntil: null }
  if (
    column === 'Waiting on them' &&
    (!followUpAt ||
      !Number.isFinite(Date.parse(followUpAt)) ||
      new Date(followUpAt) <= now)
  ) {
    throw new Error('Choose a future follow-up time.')
  }
  return {
    ...item,
    state: 'open',
    owner: column === 'Needs my action' ? 'me' : 'them',
    followUpAt:
      column === 'Follow up'
        ? now.toISOString()
        : column === 'Waiting on them'
          ? (followUpAt ?? null)
          : item.followUpAt,
    snoozedUntil: null,
  }
}

export function tomorrowMorning(now: Date): Date {
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(9, 0, 0, 0)
  return tomorrow
}
