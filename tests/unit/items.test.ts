import { describe, expect, it } from 'vitest'
import { columnFor, moveItem, type Item } from '../../src/shared/items'

const now = new Date('2026-12-26T12:00:00Z')
const item: Item = {
  id: 'one',
  title: 'Deliver report',
  person: 'Alex',
  owner: 'them',
  state: 'open',
  dueAt: '2026-12-25T17:00:00Z',
  followUpAt: '2026-12-26T12:00:00Z',
  snoozedUntil: null,
  threadId: null,
  evidence: null,
  version: 1,
}

describe('board rules', () => {
  it('becomes follow-up eligible at the exact instant without changing the deadline', () => {
    expect(columnFor(item, new Date(now.getTime() - 1))).toBe('Waiting on them')
    expect(columnFor(item, now)).toBe('Follow up')
    expect(moveItem(item, 'Follow up', now).dueAt).toBe(item.dueAt)
  })
  it('hides snoozed and archived cards while preserving done semantics', () => {
    expect(
      columnFor({ ...item, snoozedUntil: '2026-12-27T09:00:00Z' }, now),
    ).toBeNull()
    expect(columnFor({ ...item, state: 'archived' }, now)).toBeNull()
    expect(columnFor({ ...item, state: 'done' }, now)).toBe('Done')
  })
  it('requires a future follow-up when moving to waiting', () => {
    expect(() => moveItem(item, 'Waiting on them', now)).toThrow('future')
    expect(() =>
      moveItem(item, 'Waiting on them', now, now.toISOString()),
    ).toThrow('future')
    expect(() => moveItem(item, 'Waiting on them', now, 'invalid')).toThrow(
      'future',
    )
  })
  it('reopens completed cards and explicitly changes ownership', () => {
    expect(
      moveItem({ ...item, state: 'done' }, 'Needs my action', now),
    ).toMatchObject({ state: 'open', owner: 'me', dueAt: item.dueAt })
  })
})
