// 純函式，不依賴 Deno，可以用 vitest 測
export type Sub = { remind_at: string; tz: string; last_sent: string | null }
import type { Log } from '../_shared/streak.ts'
export type { Log }

export function localNow(tz: string, now: Date) {
  const [date, time] = new Intl.DateTimeFormat('sv-SE', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(now).split(' ')
  return { date, time }
}

// 到了提醒時間、今天還沒推過、今天還沒練 → 要推
export function due(sub: Sub, log: Log, now: Date) {
  const { date, time } = localNow(sub.tz, now)
  return time >= sub.remind_at && sub.last_sent !== date && !log[date] ? date : null
}
