import { reactive, watch } from 'vue'
import { newCard, review, type State, today } from './srs'
import type { QuizItem } from './check'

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
// 每天新字數：預設 3，程度檢查後可以調整
export const newPerDay = () => state.pace?.n ?? 3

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
    .slice(0, newPerDay())
    .map((item): ItemStep => ({ kind: 'new', item }))
  // 新字用完又沒有要複習的那天，隨機挑一個情境練聽說，不會變成 0 步直接打卡
  const any = () => practice(scenarios[Math.floor(Math.random() * scenarios.length)])
  if (mini) return due.length ? due : fresh.length ? fresh : any()
  // 聽力和跟讀：用今天新字的情境，新字學完就用複習字的情境
  const scenario = [...fresh, ...due].find((s) => s.item.scenario.dialogue.length)?.item.scenario
  return [...due, ...fresh, ...(scenario ? practice(scenario) : any())]
}

// 內建情境還剩幾個新字沒學
export const remainingNew = () => items.filter((i) => !state.cards[i.id]).length

// 聽力一題 + 跟讀 2 句（排除有數字的句子，電話號碼之類辨識難比對）
function practice(scenario: Scenario): Step[] {
  const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
  const lines = scenario.dialogue.map((l) => l.en).filter((l) => !/\d/.test(l))
  return [
    { kind: 'listen', scenario, question: pick(scenario.questions) },
    { kind: 'speak', scenario, lines: lines.sort(() => Math.random() - 0.5).slice(0, 2) },
  ]
}

// 情境列表：每個情境學了幾個字
export const progressOf = (s: Scenario) => s.words.filter((w) => state.cards[`${s.id}:${w.term}`]).length

// 自選情境加練：這個情境還沒學的字（最多 5 個）+ 聽力 + 跟讀
export function buildScenarioSession(id: string): Step[] {
  const scenario = scenarios.find((s) => s.id === id)!
  const fresh = items
    .filter((i) => i.scenario === scenario && !state.cards[i.id])
    .slice(0, 5)
    .map((item): ItemStep => ({ kind: 'new', item }))
  return [...fresh, ...practice(scenario)]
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

// 程度檢查：學過的字（內建 + 自己的）和所有中文意思（當干擾選項）
export const learnedForCheck = (): QuizItem[] =>
  Object.keys(state.cards).flatMap((id) => {
    const i = itemOf(id)
    return i ? [{ id, term: i.term, meaning: i.meaning }] : []
  })
export const allMeanings = () => [...items, ...Object.values(state.words!).filter((w) => !w.deleted)].map((w) => w.meaning)

// 記錄結果；答錯的字當作「忘記」，明天重新複習
export function recordCheck(score: number, total: number, wrongIds: string[]) {
  const t = today()
  state.checks = { ...state.checks, [t]: { score, total, at: Date.now() } }
  for (const id of wrongIds) state.cards[id] = { ...review(state.cards[id], 0, t), at: Date.now() }
}

export const setPace = (n: number) => (state.pace = { n, at: Date.now() })

// 首頁「今天的內容」：預覽今天會練什麼（不含隨機的部分）
export function todayPlan() {
  const t = today()
  const due = Object.entries(state.cards).filter(([id, c]) => c.due <= t && itemOf(id)).length
  const fresh = items.filter((i) => !state.cards[i.id]).slice(0, newPerDay())
  return { review: Math.min(due, MAX_REVIEW), fresh: fresh.length, scenario: fresh[0]?.scenario.title }
}
