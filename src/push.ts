import { ref, watch } from 'vue'
import { supabase, user } from './sync'

// 公鑰本來就是公開的，私鑰只在 Supabase Edge Function 的 secrets
const VAPID_PUBLIC_KEY = 'BN3uTSDGgAWP8S1rwpy8ML_VCqxob464tABEvZAQnq0VXOuXssUptDUlPnrj34p3kJk9oWtagVwdUzFwI_lGLsk'

// iPhone 只有從主畫面打開的 App 才有 PushManager
export const pushSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const remindAt = ref('21:00')
export const pushOn = ref(false)
export const pushError = ref('')

const subscription = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription()

watch(user, async (u) => {
  if (!u || !pushSupported || !supabase) return
  const sub = await subscription()
  if (!sub) return
  const { data } = await supabase.from('push_subscriptions').select('remind_at').eq('endpoint', sub.endpoint).maybeSingle()
  pushOn.value = !!data
  if (data) remindAt.value = data.remind_at
})

export async function enablePush() {
  pushError.value = ''
  try {
    if ((await Notification.requestPermission()) !== 'granted') throw new Error('通知權限被拒絕，請到系統設定允許通知')
    const reg = await navigator.serviceWorker.ready
    const key = Uint8Array.from(atob(VAPID_PUBLIC_KEY.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }))
    const { error } = await supabase!.from('push_subscriptions').upsert({
      endpoint: sub.endpoint,
      user_id: user.value!.id,
      subscription: sub.toJSON(),
      remind_at: remindAt.value,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    })
    if (error) throw error
    pushOn.value = true
  } catch (e) {
    pushError.value = (e as Error).message
  }
}

export async function disablePush() {
  const sub = await subscription()
  if (sub) {
    await supabase!.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
    await sub.unsubscribe()
  }
  pushOn.value = false
}
