import { expect, test } from 'vitest'
import type { Scenario } from './store'

const files = import.meta.glob<Scenario>('./content/*.json', { eager: true, import: 'default' })

test('every scenario is well-formed', () => {
  const ids = new Set<string>()
  for (const [f, s] of Object.entries(files)) {
    expect(ids.has(s.id), `duplicate id ${s.id}`).toBe(false)
    ids.add(s.id)
    expect(new Set(s.words.map((w) => w.term)).size, f).toBe(s.words.length)
    for (const w of s.words) expect(w.term && w.meaning && w.example, f).toBeTruthy()
    expect(s.dialogue.length, f).toBeGreaterThan(0)
    expect(s.patterns?.length, `${f}: patterns`).toBeGreaterThanOrEqual(2)
    for (const p of s.patterns) expect(p.en && p.zh && p.example, f).toBeTruthy()
    for (const q of s.questions) expect(q.options[q.answer], `${f}: ${q.q}`).toBeDefined()
  }
  expect(ids.size).toBeGreaterThanOrEqual(12)
})
