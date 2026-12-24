import { expect, test } from 'vitest'
import { addDays, calendar, merge, newCard, review } from './srs'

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

test('merge keeps newer card per word and unions log', () => {
  const old = { ...newCard('2026-12-23'), at: 1 }
  const fresh = { ...review(old, 2, '2026-12-24'), at: 2 }
  const phone = { cards: { a: fresh, b: old }, log: { '2026-12-24': true as const } }
  const laptop = { cards: { a: old, c: old }, log: { '2026-12-23': true as const } }
  const m = merge(laptop, phone)
  expect(m.cards).toEqual({ a: fresh, b: old, c: old })
  expect(Object.keys(m.log).sort()).toEqual(['2026-12-23', '2026-12-24'])
  expect(merge(phone, laptop).cards.a).toBe(fresh)
})

test('calendar grid starts on Sunday and ends at today', () => {
  const t = '2026-12-24' // 星期四
  const cells = calendar({ '2026-12-23': true, '2026-09-01': true }, t)
  expect(cells).toHaveLength(16 * 7)
  expect(new Date(cells[0]!.date + 'T00:00:00').getDay()).toBe(0)
  expect(cells.filter((c) => c === null)).toHaveLength(2) // 週五、週六還沒到
  expect(cells.filter((c) => c?.done).map((c) => c!.date)).toEqual(['2026-12-23']) // 9/1 超過 16 週
  expect(cells.findLast((c) => c)!.date).toBe(t)
})

test('merge my words: newer edit or delete wins, old remote data without words is fine', () => {
  const w = { term: 'deadline', meaning: '期限', example: '', at: 1 }
  const edited = { ...w, meaning: '截止日', at: 2 }
  const gone = { ...w, deleted: true as const, at: 3 }
  expect(merge({ cards: {}, log: {}, words: { x: w } }, { cards: {}, log: {}, words: { x: edited } }).words!.x).toBe(edited)
  expect(merge({ cards: {}, log: {}, words: { x: gone } }, { cards: {}, log: {}, words: { x: edited } }).words!.x).toBe(gone)
  expect(merge({ cards: {}, log: {} }, { cards: {}, log: {}, words: { x: w } }).words).toEqual({ x: w })
})

test('merge keeps the newer pace and unions checks', () => {
  const a = { cards: {}, log: {}, pace: { n: 2, at: 5 }, checks: { '2027-03-24': { score: 70, total: 20, at: 5 } } }
  const b = { cards: {}, log: {}, pace: { n: 4, at: 9 }, checks: { '2027-06-24': { score: 90, total: 20, at: 9 } } }
  const m = merge(a, b)
  expect(m.pace).toEqual({ n: 4, at: 9 })
  expect(Object.keys(m.checks!).sort()).toEqual(['2027-03-24', '2027-06-24'])
  expect(merge({ cards: {}, log: {} }, { cards: {}, log: {} }).pace).toBeUndefined()
})
