// 由 pg_cron 每 15 分鐘呼叫；重複呼叫也安全（last_sent 擋住同一天第二次）
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3'
import { due, type Log } from './due.ts'
import { streakInfo } from '../_shared/streak.ts'

webpush.setVapidDetails('https://learning-english-one-swart.vercel.app', Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!)
// 新版金鑰專案裡預設的 SUPABASE_SERVICE_ROLE_KEY 會被 RLS 擋住，改用自己設定的 sb_secret_ 金鑰
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SERVICE_KEY')!)

Deno.serve(async () => {
  const [{ data: subs, error: e1 }, { data: progress, error: e2 }] = await Promise.all([
    db.from('push_subscriptions').select('*'),
    db.from('progress').select('user_id, data'),
  ])
  if (e1 || e2) return new Response((e1 ?? e2)!.message, { status: 500 })
  const logs = new Map(progress!.map((p) => [p.user_id, (p.data?.log ?? {}) as Log]))
  let sent = 0

  for (const sub of subs!) {
    const log = logs.get(sub.user_id) ?? {}
    const date = due(sub, log, new Date())
    if (!date) continue
    const { streak } = streakInfo(log, date)
    const body = (streak ? `🔥 已經連續 ${streak} 天，今天還沒練！` : '今天還沒練習！') + '沒空就用迷你模式，1 分鐘也算。'
    try {
      await webpush.sendNotification(sub.subscription, JSON.stringify({ title: '每日英文', body }))
      await db.from('push_subscriptions').update({ last_sent: date }).eq('endpoint', sub.endpoint)
      sent++
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode
      // 訂閱已失效（解除安裝、清除資料）就刪掉
      if (status === 404 || status === 410) await db.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
      else console.error(status, e)
    }
  }
  return Response.json({ checked: subs!.length, sent })
})
