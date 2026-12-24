import { expect, test } from 'vitest'
import { streakInfo } from './streak.ts'

// 從 2026-12-01 起，依字串排出練習紀錄：1 = 有練、0 = 沒練
const log = (pattern: string) =>
  Object.fromEntries([...pattern].flatMap((c, i) => (c === '1' ? [[`2026-12-${String(i + 1).padStart(2, '0')}`, true]] : []))) as Record<string, true>
const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`

test('today not practiced yet does not break the streak', () => {
  expect(streakInfo(log('111'), day(4))).toEqual({ streak: 3, cards: 0, frozen: [] })
  expect(streakInfo(log('1111'), day(4)).streak).toBe(4)
})

test('a miss without a card resets', () => {
  expect(streakInfo(log('11011'), day(5)).streak).toBe(2)
  expect(streakInfo({}, day(5))).toEqual({ streak: 0, cards: 0, frozen: [] })
})

test('7 days earn a card that covers one missed day', () => {
  expect(streakInfo(log('1111111'), day(7)).cards).toBe(1)
  expect(streakInfo(log('111111101'), day(9))).toEqual({ streak: 8, cards: 0, frozen: [day(8)] })
})

test('second miss after the card is used resets', () => {
  expect(streakInfo(log('11111110011'), day(11)).streak).toBe(2)
})

test('cards cap at 2', () => {
  expect(streakInfo(log('1'.repeat(21)), day(21)).cards).toBe(2)
})
