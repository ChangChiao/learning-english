import { expect, test } from 'vitest'
import { matchWords } from './match'

const missed = (t: string, h: string) => matchWords(t, h).words.filter((w) => !w.ok).map((w) => w.word)

test('perfect read ignores case and punctuation', () => {
  expect(matchWords("Hi, I'm Amy. Nice to meet you.", "hi I'm amy nice to meet you").score).toBe(100)
  expect(matchWords('I’m fine.', "I'm fine").score).toBe(100)
})

test('marks missing and wrong words', () => {
  expect(missed('Can I get a medium latte, please?', 'can I get a large latte please')).toEqual(['medium'])
  expect(missed('Go straight and turn left.', 'go straight turn left')).toEqual(['and'])
})

test('repeated words align in order', () => {
  expect(missed('Nice to meet you too.', 'nice to meet you')).toEqual(['too.'])
  expect(matchWords('to go to the station', 'to the station').score).toBe(60)
})

test('nothing heard scores 0', () => {
  expect(matchWords('Hello there', '').score).toBe(0)
})
