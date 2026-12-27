import { describe, expect, it } from 'vitest'
import type { Item } from '../../src/shared/items'
import {
  cardContextLine,
  cardDateInfo,
  sortColumnItems,
} from '../../src/renderer/src/features/board/cardMeta'

const base: Item = {
  id: '1',
  title: 'Review proposal',
  person: 'Sarah Kim',
  owner: 'me',
  state: 'open',
  dueAt: null,
  followUpAt: null,
  snoozedUntil: null,
  threadId: 'thread-1',
  evidence: null,
  version: 1,
}

const now = new Date(2026, 11, 26, 12, 0, 0) // Dec 26, 2026 local noon

describe('cardDateInfo', () => {
  it('shows overdue days in danger tone for past due items', () => {
    const yesterday = new Date(2026, 11, 25, 17, 0, 0).toISOString()
    expect(cardDateInfo({ ...base, dueAt: yesterday }, now)).toMatchObject({
      label: 'Overdue 1 day',
      tone: 'danger',
      kind: 'overdue',
    })
    const threeDaysAgo = new Date(2026, 11, 23, 9, 0, 0).toISOString()
    expect(cardDateInfo({ ...base, dueAt: threeDaysAgo }, now)).toMatchObject({
      label: 'Overdue 3 days',
      tone: 'danger',
    })
  })

  it('shows Due today in warning tone', () => {
    const today = new Date(2026, 11, 26, 17, 0, 0).toISOString()
    expect(cardDateInfo({ ...base, dueAt: today }, now)).toMatchObject({
      label: 'Due today',
      tone: 'warning',
      kind: 'today',
    })
  })

  it('shows future due date in muted tone', () => {
    const later = new Date(2026, 11, 29, 17, 0, 0).toISOString()
    const info = cardDateInfo({ ...base, dueAt: later }, now)
    expect(info.tone).toBe('muted')
    expect(info.kind).toBe('due')
    expect(info.label).toContain('Due ')
  })

  it('shows follow up date when waiting without due date', () => {
    const followUp = new Date(2026, 11, 30, 9, 0, 0).toISOString()
    const info = cardDateInfo(
      { ...base, owner: 'them', dueAt: null, followUpAt: followUp },
      now,
    )
    expect(info.tone).toBe('muted')
    expect(info.kind).toBe('follow-up')
    expect(info.label).toContain('Follow up ')
  })

  it('shows No due date in subtle tone for my action without due date', () => {
    expect(cardDateInfo(base, now)).toMatchObject({
      label: 'No due date',
      tone: 'subtle',
      kind: 'none',
    })
  })

  it('shows Completed date for done items', () => {
    const completedAt = new Date(2026, 11, 26, 10, 0, 0).toISOString()
    const info = cardDateInfo({ ...base, state: 'done' }, now, completedAt)
    expect(info.tone).toBe('muted')
    expect(info.kind).toBe('done')
    expect(info.label).toContain('Completed ')
  })
})

describe('cardContextLine', () => {
  it('combines person and subject when they differ', () => {
    expect(cardContextLine(base, 'Q1 budget planning')).toBe(
      'Sarah Kim · Q1 budget planning',
    )
  })

  it('shows only person when subject matches title or is missing', () => {
    expect(cardContextLine(base, 'review proposal')).toBe('Sarah Kim')
    expect(cardContextLine(base)).toBe('Sarah Kim')
  })

  it('falls back to Personal when person is blank', () => {
    expect(cardContextLine({ ...base, person: '  ' }, 'Taxes')).toBe(
      'Personal · Taxes',
    )
  })
})

describe('sortColumnItems', () => {
  it('sorts most urgent due date first, then follow-up, then undated', () => {
    const items: Item[] = [
      { ...base, id: 'undated', title: 'Undated' },
      {
        ...base,
        id: 'follow',
        title: 'Follow',
        owner: 'them',
        followUpAt: '2026-12-28T09:00:00Z',
      },
      { ...base, id: 'later', title: 'Later', dueAt: '2026-12-29T17:00:00Z' },
      {
        ...base,
        id: 'overdue',
        title: 'Overdue',
        dueAt: '2026-12-24T17:00:00Z',
      },
    ]
    expect(sortColumnItems(items, new Map()).map((item) => item.id)).toEqual([
      'overdue',
      'later',
      'follow',
      'undated',
    ])
  })
})
