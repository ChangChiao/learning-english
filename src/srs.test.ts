import { expect, test } from 'vitest'
import { addDays, newCard, review, streak } from './srs'

test('addDays crosses month/year', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
})

test('review schedule', () => {
  const t = '2026-12-23'
  let c = newCard(t)
  expect(c.due).toBe('2026-12-24')
  c = review(c, 2, '2026-12-24')
  expect([c.interval, c.due]).toEqual([3, '2026-12-27'])
  c = review(c, 2, '2026-12-27')
  expect(c.interval).toBe(7)
  c = review(c, 2, '2027-01-03')
  expect(c.interval).toBeGreaterThan(7)
  c = review(c, 0, '2027-01-30')
  expect([c.interval, c.reps, c.lapses, c.due]).toEqual([1, 0, 1, '2027-01-31'])
  for (let i = 0; i < 20; i++) c = review(c, 0, t)
  expect(c.ease).toBe(1.3)
})

test('streak', () => {
  const log = { '2026-12-21': true, '2026-12-22': true } as const
  expect(streak(log, '2026-12-22')).toBe(2)
  expect(streak(log, '2026-12-23')).toBe(2) // 今天還沒練，不算斷
  expect(streak(log, '2026-12-24')).toBe(0)
})
