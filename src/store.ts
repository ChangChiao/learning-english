import { reactive, watch } from 'vue'
import { newCard, type State, today } from './srs'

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

// 自己的單字掛在一個沒有對話的「我的單字」情境底下
const MINE: Scenario = { id: 'my', title: '我的單字', level: '', words: [], dialogue: [], patterns: [], questions: [] }
function itemOf(id: string): Item | undefined {
  const w = state.words![id]
  return w ? (w.deleted ? undefined : { ...w, id, scenario: MINE }) : byId.get(id)
}

// 本地永遠是主要儲存，離線也能用；登入後由 sync.ts 跟雲端合併
const KEY = 'learning-english:v1'
export const state = reactive<State>(JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? { cards: {}, log: {} })
state.words ??= {}
watch(state, (s) => localStorage.setItem(KEY, JSON.stringify(s)), { deep: true })

export type Question = Scenario['questions'][number]
export type ItemStep = { kind: 'review' | 'new'; item: Item }
export type Step =
  | ItemStep
  | { kind: 'listen'; scenario: Scenario; question: Question }
  | { kind: 'speak'; scenario: Scenario; lines: string[] }

// mini：迷你模式只做複習（約 1 分鐘）；沒有要複習的就改學新字，不會變成空的一天
export function buildSession(mini = false): Step[] {
  const t = today()
  const due = Object.entries(state.cards)
    .filter(([id, c]) => c.due <= t && itemOf(id))
    .sort((a, b) => a[1].due.localeCompare(b[1].due))
    .slice(0, MAX_REVIEW)
    .map(([id]): ItemStep => ({ kind: 'review', item: itemOf(id)! }))
  const fresh = items
    .filter((i) => !state.cards[i.id])
    .slice(0, NEW_PER_DAY)
    .map((item): ItemStep => ({ kind: 'new', item }))
  // 聽力：用今天新字的情境（新字學完就用複習的情境），隨機一題
  if (mini) return due.length ? due : fresh
  const scenario = [...fresh, ...due].find((s) => s.item.scenario.dialogue.length)?.item.scenario
  if (!scenario) return [...due, ...fresh]
  const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
  // 跟讀：同一情境隨機 2 句，排除有數字的句子（電話號碼之類辨識難比對）
  const lines = scenario.dialogue.map((l) => l.en).filter((l) => !/\d/.test(l))
  const shadow = lines.sort(() => Math.random() - 0.5).slice(0, 2)
  return [
    ...due,
    ...fresh,
    { kind: 'listen', scenario, question: pick(scenario.questions) },
    { kind: 'speak', scenario, lines: shadow },
  ]
}

function utter(text: string, rate: number, pitch = 1) {
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = rate
  u.pitch = pitch
  speechSynthesis.speak(u)
}

export function speak(text: string, rate = 0.9) {
  speechSynthesis.cancel()
  utter(text, rate)
}

// 整段對話排進佇列連續播放；不同角色用不同音高區分
export function playDialogue(lines: Scenario['dialogue'], rate: number) {
  speechSynthesis.cancel()
  const speakers = [...new Set(lines.map((l) => l.speaker))]
  for (const l of lines) utter(l.en, rate, [1, 1.3][speakers.indexOf(l.speaker) % 2])
}

// 我的單字：新增時直接排進複習（明天開始出現），編輯保留複習進度
export function saveWord(word: { term: string; meaning: string; example: string }, id: string = crypto.randomUUID()) {
  const isNew = !state.words![id]
  state.words![id] = { ...word, at: Date.now() }
  if (isNew) state.cards[id] = { ...newCard(today()), at: Date.now() }
}

export function removeWord(id: string) {
  state.words![id] = { ...state.words![id], deleted: true, at: Date.now() }
}
