import { expect, test } from 'vitest'
import { due, localNow, streakBefore } from './due.ts'

const sub = { remind_at: '21:00', tz: 'Asia/Taipei', last_sent: null }
const at = (iso: string) => new Date(iso)

test('localNow converts to the subscriber timezone', () => {
  expect(localNow('Asia/Taipei', at('2026-12-24T13:05:00Z'))).toEqual({ date: '2026-12-24', time: '21:05' })
})

test('due only after remind time, once a day, when not practiced', () => {
  expect(due(sub, {}, at('2026-12-24T12:59:00Z'))).toBeNull() // 20:59
  expect(due(sub, {}, at('2026-12-24T13:00:00Z'))).toBe('2026-12-24') // 21:00
  expect(due({ ...sub, last_sent: '2026-12-24' }, {}, at('2026-12-24T13:30:00Z'))).toBeNull()
  expect(due(sub, { '2026-12-24': true }, at('2026-12-24T13:30:00Z'))).toBeNull()
  expect(due(sub, {}, at('2026-12-24T16:30:00Z'))).toBeNull() // 隔天 00:30，還沒到 21:00
})

test('streakBefore counts back from yesterday', () => {
  expect(streakBefore({ '2026-12-22': true, '2026-12-23': true }, '2026-12-24')).toBe(2)
  expect(streakBefore({ '2026-12-22': true }, '2026-12-24')).toBe(0)
  expect(streakBefore({ '2026-12-31': true }, '2027-01-01')).toBe(1)
})
