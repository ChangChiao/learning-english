// 每季程度檢查的純邏輯（不碰 state，方便測試）
export type QuizItem = { id: string; term: string; meaning: string }
export type Question = { item: QuizItem; options: string[]; answer: number }

function shuffle<T>(xs: T[], rand: () => number) {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// 從學過的字抽 n 題，每題 1 個正確中文 + 3 個不重複的干擾選項
export function makeQuiz(learned: QuizItem[], meanings: string[], n = 20, rand = Math.random): Question[] {
  return shuffle(learned, rand)
    .slice(0, n)
    .map((item) => {
      const wrong = shuffle([...new Set(meanings)].filter((m) => m !== item.meaning), rand).slice(0, 3)
      const options = shuffle([item.meaning, ...wrong], rand)
      return { item, options, answer: options.indexOf(item.meaning) }
    })
}

// 依熟記率建議每天幾個新字
export const advise = (score: number) => (score >= 85 ? 4 : score >= 60 ? 3 : 2)

// 距離上次檢查（沒檢查過就從第一天練習算）滿 90 天就該檢查
export function checkDue(lastCheck: string | undefined, firstPractice: string | undefined, today: string) {
  const since = lastCheck ?? firstPractice
  if (!since) return false
  return (Date.parse(today) - Date.parse(since)) / 86400000 >= 90
}
