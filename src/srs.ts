// 日期一律用本地時區的 'YYYY-MM-DD' 字串，可直接比較大小
export const today = () => new Date().toLocaleDateString('sv-SE')

export function addDays(d: string, n: number) {
  const date = new Date(d + 'T00:00:00')
  date.setDate(date.getDate() + n)
  return date.toLocaleDateString('sv-SE')
}

export type Card = { ease: number; interval: number; reps: number; lapses: number; due: string }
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
