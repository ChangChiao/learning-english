// 日期一律用本地時區的 'YYYY-MM-DD' 字串，可直接比較大小
export const today = () => new Date().toLocaleDateString('sv-SE')

export function addDays(d: string, n: number) {
  const date = new Date(d + 'T00:00:00')
  date.setDate(date.getDate() + n)
  return date.toLocaleDateString('sv-SE')
}

// at：最後作答時間（ms），跨裝置合併時用
export type Card = { ease: number; interval: number; reps: number; lapses: number; due: string; at?: number }
export type Grade = 0 | 1 | 2 // 忘記 / 模糊 / 記得

export const newCard = (t: string): Card => ({ ease: 2.5, interval: 1, reps: 0, lapses: 0, due: addDays(t, 1) })

// 簡化版 SM-2：三個按鈕對應 quality 1 / 3 / 5
export function review(c: Card, g: Grade, t: string): Card {
  const q = [1, 3, 5][g]
  const ease = Math.max(1.3, c.ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  if (g === 0) return { ease, interval: 1, reps: 0, lapses: c.lapses + 1, due: addDays(t, 1) }
  const reps = c.reps + 1
  const interval = reps === 1 ? 3 : reps === 2 ? 7 : Math.round(c.interval * ease)
  return { ease, interval, reps, lapses: c.lapses, due: addDays(t, interval) }
}

// 今天練過就從今天往回數；今天還沒練就從昨天數（還有機會延續）
export function streak(log: Record<string, true>, t: string) {
  let d = log[t] ? t : addDays(t, -1)
  let n = 0
  while (log[d]) { n++; d = addDays(d, -1) }
  return n
}

export type State = { cards: Record<string, Card>; log: Record<string, true> }

// 跨裝置合併：每張卡以 at 較新的為準（同時間保留 a），練習日期取聯集
export function merge(a: State, b: State): State {
  const cards = { ...a.cards }
  for (const [id, c] of Object.entries(b.cards)) if ((c.at ?? 0) > (cards[id]?.at ?? -1)) cards[id] = c
  return { cards, log: { ...a.log, ...b.log } }
}

// 學習日曆：最近 weeks 週，由週日開始逐欄排列（每欄 7 天）；今天之後是 null
export function calendar(log: Record<string, true>, t: string, weeks = 16) {
  const start = addDays(t, -new Date(t + 'T00:00:00').getDay() - 7 * (weeks - 1))
  return Array.from({ length: weeks * 7 }, (_, n) => {
    const date = addDays(start, n)
    return date > t ? null : { date, done: !!log[date] }
  })
}
