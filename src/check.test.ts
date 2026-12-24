import { expect, test } from 'vitest'
import { advise, checkDue, makeQuiz } from './check'

// 固定亂數，結果可重現
const seeded = (s = 1) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
const items = Array.from({ length: 30 }, (_, i) => ({ id: `w${i}`, term: `t${i}`, meaning: `m${i}` }))
const meanings = [...items.map((i) => i.meaning), 'm0', 'extra']

test('quiz: n unique words, 4 distinct options, answer points at the right meaning', () => {
  const q = makeQuiz(items, meanings, 20, seeded())
  expect(q).toHaveLength(20)
  expect(new Set(q.map((x) => x.item.id)).size).toBe(20)
  for (const x of q) {
    expect(new Set(x.options).size).toBe(4)
    expect(x.options[x.answer]).toBe(x.item.meaning)
  }
})

test('quiz uses all words when fewer than n learned', () => {
  expect(makeQuiz(items.slice(0, 12), meanings, 20, seeded())).toHaveLength(12)
})

test('advise new words per day by score', () => {
  expect([advise(90), advise(85), advise(70), advise(60), advise(59)]).toEqual([4, 4, 3, 3, 2])
})

test('check is due 90 days after the last check or first practice', () => {
  expect(checkDue(undefined, undefined, '2027-03-24')).toBe(false)
  expect(checkDue(undefined, '2026-12-24', '2027-03-23')).toBe(false)
  expect(checkDue(undefined, '2026-12-24', '2027-03-24')).toBe(true)
  expect(checkDue('2027-03-24', '2026-12-24', '2027-04-01')).toBe(false)
})
