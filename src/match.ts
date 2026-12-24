const norm = (s: string) =>
  s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean)

// 用最長共同子序列對齊：原句每個字標記有沒有被念到（順序和重複字都正確處理）
export function matchWords(target: string, heard: string) {
  const t = target.split(/\s+/).filter(Boolean)
  const a = t.map((w) => norm(w).join(''))
  const b = norm(heard)
  const L = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const ok = Array<boolean>(a.length).fill(false)
  for (let i = 0, j = 0; i < a.length && j < b.length; )
    if (a[i] === b[j]) { ok[i++] = true; j++ }
    else if (L[i + 1][j] >= L[i][j + 1]) i++
    else j++
  const words = t.map((word, i) => ({ word, ok: ok[i] || !a[i] }))
  return { words, score: Math.round((100 * words.filter((w) => w.ok).length) / words.length) }
}
