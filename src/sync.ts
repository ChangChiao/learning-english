import { createClient, type User } from '@supabase/supabase-js'
import { ref, watch } from 'vue'
import { merge, type State } from './srs'
import { state } from './store'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
// 沒設定金鑰就只用本地儲存
export const supabase = url && key ? createClient(url, key) : null
export const user = ref<User | null>(null)
export const syncError = ref('')

let running = false
// 拉雲端 → 合併 → 寫回本地與雲端
// ponytail: 拉和寫之間沒有鎖，兩台裝置在同一秒同步可能蓋掉對方一筆；單人使用可忽略
async function sync() {
  if (!supabase || !user.value || running || !navigator.onLine) return
  running = true
  try {
    const { data, error } = await supabase.from('progress').select('data').maybeSingle()
    if (error) throw error
    const merged = merge(state, (data?.data as State) ?? { cards: {}, log: {} })
    if (JSON.stringify(merged) !== JSON.stringify(state)) Object.assign(state, merged)
    const { error: e } = await supabase
      .from('progress')
      .upsert({ user_id: user.value.id, data: merged, updated_at: new Date().toISOString() })
    if (e) throw e
    syncError.value = ''
  } catch (e) {
    syncError.value = (e as Error).message
  } finally {
    running = false
  }
}

let timer: ReturnType<typeof setTimeout>
watch(state, () => { clearTimeout(timer); timer = setTimeout(sync, 2000) }, { deep: true })
addEventListener('online', sync)
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && sync())

// 回呼裡不能直接 await supabase 呼叫（官方文件警告會卡住），所以用 setTimeout
supabase?.auth.onAuthStateChange((_e, session) => {
  user.value = session?.user ?? null
  setTimeout(sync)
})

// Supabase 帳號一定是 Email：只打帳號名稱時補上保留網域（不會真的寄信）
export const signIn = (account: string, password: string) =>
  supabase!.auth.signInWithPassword({ email: account.includes('@') ? account : `${account}@example.com`, password })
export const signOut = () => supabase!.auth.signOut()
