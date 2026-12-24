// 連續天數與補救卡：完全由練習紀錄推算、不另外存，所以各裝置與推播函式算出來一定一樣
// 網站（src/srs.ts）和 remind 函式共用這份
export type Log = Record<string, true>

const nextDay = (d: string) => {
  const x = new Date(d + 'T00:00:00Z')
  x.setUTCDate(x.getUTCDate() + 1)
  return x.toISOString().slice(0, 10)
}

// 每連續練 7 天得 1 張補救卡（最多 2 張）；漏掉一天自動用掉一張，連續天數不中斷但也不增加
export function streakInfo(log: Log, today: string, earnEvery = 7, maxCards = 2) {
  let streak = 0
  let cards = 0
  const frozen: string[] = []
  const first = Object.keys(log).sort()[0]
  for (let d = first; d && d <= today; d = nextDay(d)) {
    if (log[d]) {
      streak++
      if (streak % earnEvery === 0) cards = Math.min(maxCards, cards + 1)
    } else if (d === today) break // 今天還沒練不算斷
    else if (cards > 0) {
      cards--
      frozen.push(d)
    } else streak = 0
  }
  return { streak, cards, frozen }
}
