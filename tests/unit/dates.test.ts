import { expect, it } from 'vitest'
import { businessDayFollowUp } from '../../src/main/domain/dates'

it('skips weekends and resolves 9 AM using the destination DST offset', () => {
  expect(
    businessDayFollowUp(
      new Date('2026-03-06T15:00:00Z'),
      1,
      'America/Toronto',
    ).toISOString(),
  ).toBe('2026-03-09T13:00:00.000Z')
  expect(
    businessDayFollowUp(
      new Date('2026-10-30T15:00:00Z'),
      1,
      'America/Toronto',
    ).toISOString(),
  ).toBe('2026-11-02T14:00:00.000Z')
})
it('uses the source local calendar date and defaults can count three business days', () => {
  expect(
    businessDayFollowUp(
      new Date('2026-12-26T02:00:00Z'),
      3,
      'America/Toronto',
    ).toISOString(),
  ).toBe('2026-12-30T14:00:00.000Z')
  expect(() => businessDayFollowUp(new Date(), 0, 'America/Toronto')).toThrow()
})
