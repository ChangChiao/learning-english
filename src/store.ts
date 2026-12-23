import { reactive, watch } from 'vue'
import { type Card, today } from './srs'

export type Word = { term: string; meaning: string; example: string }
export type Scenario = {
  id: string
  title: string
  level: string
  words: Word[]
  dialogue: { speaker: string; en: string; zh: string }[]
  patterns: { en: string; zh: string; example: string }[]
  questions: { q: string; options: string[]; answer: number }[]
}
export type Item = Word & { id: string; scenario: Scenario }

const MAX_REVIEW = 8 // 漏幾天也不會積壓，每天固定上限
const NEW_PER_DAY = 3

// 檔名前綴（01-、02-…）決定情境順序，學完一個自動換下一個
const files = import.meta.glob<Scenario>('./content/*.json', { eager: true, import: 'default' })
export const scenarios = Object.keys(files).sort().map((k) => files[k])
const items: Item[] = scenarios.flatMap((s) => s.words.map((w) => ({ ...w, id: `${s.id}:${w.term}`, scenario: s })))
const byId = new Map(items.map((i) => [i.id, i]))

// ponytail: 先存 localStorage，W2 換成 Supabase 同步
const KEY = 'learning-english:v1'
type State = { cards: Record<string, Card>; log: Record<string, true> }
export const state = reactive<State>(JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? { cards: {}, log: {} })
watch(state, (s) => localStorage.setItem(KEY, JSON.stringify(s)), { deep: true })

export type Step = { kind: 'review' | 'new'; item: Item }

export function buildSession(): Step[] {
  const t = today()
  const due = Object.entries(state.cards)
    .filter(([id, c]) => c.due <= t && byId.has(id))
    .sort((a, b) => a[1].due.localeCompare(b[1].due))
    .slice(0, MAX_REVIEW)
    .map(([id]): Step => ({ kind: 'review', item: byId.get(id)! }))
  const fresh = items
    .filter((i) => !state.cards[i.id])
    .slice(0, NEW_PER_DAY)
    .map((item): Step => ({ kind: 'new', item }))
  return [...due, ...fresh]
}

export function speak(text: string) {
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = 0.9
  speechSynthesis.speak(u)
}
