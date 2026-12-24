<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from './Icon.vue'
import { disablePush, enablePush, pushError, pushOn, pushSupported, remindAt } from './push'
import { newPerDay, setPace, state } from './store'
import { signIn, signOut, supabase, syncError, user } from './sync'

const emit = defineEmits<{ check: [] }>()
const account = ref('')
const password = ref('')
const loginError = ref('')
const last = computed(() => Object.entries(state.checks ?? {}).sort().at(-1))

async function login() {
  const { error } = await signIn(account.value.trim(), password.value)
  loginError.value = error ? '帳號或密碼錯誤' : ''
  if (!error) password.value = ''
}
</script>

<template>
  <header class="page-title"><h1>設定</h1></header>

  <section class="card">
    <p class="card-title">帳號與同步</p>
    <p v-if="!supabase" class="muted">這個版本沒有設定雲端同步，進度只存在這台裝置。</p>
    <template v-else-if="user">
      <div class="rows">
        <div class="row"><span>帳號</span><span class="value">{{ user.email?.replace('@example.com', '') }}</span></div>
        <div class="row">
          <span>同步</span>
          <span class="value" :class="{ error: syncError }">{{ syncError ? `失敗：${syncError}` : '已同步' }}</span>
        </div>
      </div>
      <button class="btn btn-secondary" @click="signOut">登出</button>
    </template>
    <form v-else class="form" @submit.prevent="login">
      <p class="muted">登入後，手機和電腦的進度會自動同步。</p>
      <label class="sr" for="acc">帳號</label>
      <input id="acc" v-model="account" class="field" autocomplete="username" autocapitalize="none" required placeholder="帳號" />
      <label class="sr" for="pw">密碼</label>
      <input id="pw" v-model="password" class="field" type="password" autocomplete="current-password" required placeholder="密碼" />
      <button class="btn btn-primary">登入</button>
      <p v-if="loginError" class="error">{{ loginError }}</p>
    </form>
  </section>

  <section v-if="user" class="card">
    <p class="card-title">每日提醒</p>
    <template v-if="pushSupported">
      <div class="row">
        <label for="remind">提醒時間</label>
        <input id="remind" v-model="remindAt" class="field time" type="time" />
      </div>
      <p class="muted">只在當天還沒練習時提醒，一天最多一次。</p>
      <button class="btn btn-primary" @click="enablePush">{{ pushOn ? '更新提醒時間' : '開啟提醒' }}</button>
      <button v-if="pushOn" class="btn btn-secondary" @click="disablePush">關閉提醒</button>
    </template>
    <p v-else class="muted">iPhone 請從主畫面的 App 打開，才能設定提醒。</p>
    <p v-if="pushError" class="error">{{ pushError }}</p>
  </section>

  <section class="card">
    <p class="card-title">每天新單字</p>
    <div class="seg" role="group" aria-label="每天新單字數">
      <button v-for="n in [2, 3, 4]" :key="n" :aria-pressed="newPerDay() === n" @click="setPace(n)">{{ n }} 個</button>
    </div>
    <p class="muted">覺得吃力就調少，複習會比較輕鬆。程度檢查會給建議。</p>
  </section>

  <section class="card">
    <button class="link-row" @click="emit('check')">
      <span class="lr-icon"><Icon name="chart" /></span>
      <span class="lr-text">
        <span>程度檢查</span>
        <span class="muted">{{ last ? `上次 ${last[0]} · ${last[1].score} 分` : '建議每季做一次' }}</span>
      </span>
      <Icon name="chevron" :size="18" />
    </button>
  </section>
</template>

<style scoped>
.form { display: flex; flex-direction: column; gap: 10px; }
.time { width: auto; min-height: 40px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.link-row { display: flex; align-items: center; gap: 12px; border: 0; background: none; padding: 0; min-height: 44px; text-align: left; color: var(--text3); }
.lr-icon { color: var(--accent-text); display: flex; }
.lr-text { flex: 1; display: flex; flex-direction: column; gap: 2px; color: var(--text); font-size: 16px; }
.lr-text .muted { font-size: 13px; }
</style>
