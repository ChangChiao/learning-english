<script setup lang="ts">
import { computed, ref } from 'vue'
import { type Grade, newCard, review, streakInfo, today } from './srs'
import { buildScenarioSession, buildSession, type ItemStep, newPerDay, remainingNew, speak, state, type Step } from './store'
import { checkDue } from './check'
import Listen from './Listen.vue'
import Speak from './Speak.vue'
import Calendar from './Calendar.vue'
import Words from './Words.vue'
import Scenarios from './Scenarios.vue'
import Check from './Check.vue'
import { signIn, signOut, supabase, syncError, user } from './sync'
import { disablePush, enablePush, pushError, pushOn, pushSupported, remindAt } from './push'

const view = ref<'home' | 'session' | 'done' | 'words' | 'scenarios' | 'check'>('home')
const steps = ref<Step[]>([])
const i = ref(0)
const revealed = ref(false)
const account = ref('')
const password = ref('')
const loginError = ref('')

async function login() {
  const { error } = await signIn(account.value.trim(), password.value)
  loginError.value = error ? '帳號或密碼錯誤' : ''
  if (!error) password.value = ''
}

const step = computed(() => steps.value[i.value])
const card = computed(() => (step.value?.kind === 'new' || step.value?.kind === 'review' ? (step.value as ItemStep) : undefined))
const doneToday = computed(() => !!state.log[today()])
// 新字剩不到兩週的量就提醒準備下一批內容
const left = computed(() => remainingNew())
const pace = computed(() => newPerDay())
const checkNeeded = computed(() =>
  checkDue(Object.keys(state.checks ?? {}).sort().at(-1), Object.keys(state.log).sort()[0], today()),
)
const myCount = computed(() => Object.values(state.words!).filter((w) => !w.deleted).length)
const info = computed(() => streakInfo(state.log, today()))
const days = computed(() => info.value.streak)
// 今天學到新字的情境，結束時複習它們的句型
const patterns = computed(() => [...new Set(steps.value.flatMap((s) => (s.kind === 'new' ? [s.item.scenario] : [])))].flatMap((s) => s.patterns))

// scenario：從情境列表自選加練
function start(mini = false, scenario?: string) {
  steps.value = scenario ? buildScenarioSession(scenario) : buildSession(mini)
  i.value = 0
  revealed.value = false
  view.value = steps.value.length ? 'session' : 'done'
  if (!steps.value.length) state.log[today()] = true
  sayTerm()
}

function sayTerm() {
  if (card.value) speak(card.value.item.term)
}

function grade(g?: Grade) {
  const s = step.value
  if (s.kind !== 'new' && s.kind !== 'review') return
  const t = today()
  state.cards[s.item.id] = { ...(s.kind === 'new' ? newCard(t) : review(state.cards[s.item.id], g!, t)), at: Date.now() }
  advance()
}

function advance() {
  i.value++
  revealed.value = false
  if (i.value < steps.value.length) return sayTerm()
  state.log[today()] = true
  view.value = 'done'
}
</script>

<template>
  <main>
    <section v-if="view === 'home'" class="center">
      <p class="streak">🔥 {{ days }} 天</p>
      <p class="muted">{{ doneToday ? '今天已完成，想多練也可以' : '今天還沒練習' }}</p>
      <p v-if="left === 0" class="notice">🎉 內建情境的新字都學完了！現在每天是複習和聽說練習，新內容請找 Claude 產生下一批情境。</p>
      <p v-else-if="left <= pace * 14" class="notice">📦 新字只剩 {{ left }} 個（約 {{ Math.ceil(left / pace) }} 天），該請 Claude 準備下一批情境了。</p>
      <p v-if="checkNeeded" class="notice">📊 已經三個月了，<button class="link" @click="view = 'check'">做一次程度檢查</button>看看熟記率吧。</p>
      <p v-if="info.cards" class="muted">🧊 補救卡 × {{ info.cards }}（漏掉一天會自動用掉）</p>
      <button class="primary" @click="start()">{{ doneToday ? '再練一次' : '開始今日學習' }}</button>
      <button v-if="!doneToday" class="link" @click="start(true)">只有 1 分鐘？迷你模式（只複習）</button>
      <Calendar />
      <nav class="more">
        <button class="link" @click="view = 'scenarios'">🗂️ 情境列表</button>
        <button class="link" @click="view = 'words'">📒 我的單字（{{ myCount }}）</button>
        <button class="link" @click="view = 'check'">📊 程度檢查</button>
      </nav>

      <footer v-if="supabase" class="sync">
        <template v-if="user">
          <span>☁️ 已同步：{{ user.email?.replace('@example.com', '') }}</span>
          <button class="link" @click="signOut">登出</button>
          <p v-if="syncError" class="error">同步失敗：{{ syncError }}</p>
          <div class="remind">
            <template v-if="pushSupported">
              <label>每日提醒 <input v-model="remindAt" type="time" /></label>
              <button @click="enablePush">{{ pushOn ? '更新時間' : '開啟提醒' }}</button>
              <button v-if="pushOn" class="link" @click="disablePush">關閉</button>
            </template>
            <p v-else class="muted">iPhone 請從主畫面的 App 打開，才能設定提醒</p>
            <p v-if="pushError" class="error">{{ pushError }}</p>
          </div>
        </template>
        <form v-else @submit.prevent="login">
          <span>登入以跨裝置同步</span>
          <input v-model="account" aria-label="帳號" autocomplete="username" autocapitalize="none" required placeholder="帳號" />
          <input v-model="password" aria-label="密碼" type="password" autocomplete="current-password" required placeholder="密碼" />
          <button>登入</button>
          <p v-if="loginError" class="error">{{ loginError }}</p>
        </form>
      </footer>
    </section>

    <section v-else-if="view === 'check'" class="card">
      <Check @back="view = 'home'" />
    </section>

    <section v-else-if="view === 'scenarios'" class="card">
      <Scenarios @back="view = 'home'" @pick="(id) => start(false, id)" />
    </section>

    <section v-else-if="view === 'words'" class="card">
      <Words @back="view = 'home'" />
    </section>

    <section v-else-if="view === 'session' && step?.kind === 'listen'" class="card">
      <Listen :key="i" :scenario="step.scenario" :question="step.question" @done="advance" />
    </section>

    <section v-else-if="view === 'session' && step?.kind === 'speak'" class="card">
      <Speak :key="i" :title="step.scenario.title" :lines="step.lines" @done="advance" />
    </section>

    <section v-else-if="view === 'session' && card" class="card">
      <p class="muted">
        {{ card.kind === 'review' ? '複習' : '新單字' }} · {{ card.item.scenario.title }} · {{ i + 1 }}/{{ steps.length }}
      </p>
      <h1>
        {{ card.item.term }}
        <button class="icon" aria-label="播放發音" @click="speak(card.item.term)">🔊</button>
      </h1>

      <template v-if="card.kind === 'new' || revealed">
        <p class="meaning">{{ card.item.meaning }}</p>
        <p v-if="card.item.example" class="example">
          {{ card.item.example }}
          <button class="icon" aria-label="播放例句" @click="speak(card.item.example)">🔊</button>
        </p>
      </template>

      <div class="actions">
        <button v-if="card.kind === 'new'" class="primary" @click="grade()">記住了，下一個</button>
        <button v-else-if="!revealed" class="primary" @click="revealed = true">顯示答案</button>
        <template v-else>
          <button class="bad" @click="grade(0)">忘記</button>
          <button @click="grade(1)">模糊</button>
          <button class="good" @click="grade(2)">記得</button>
        </template>
      </div>
    </section>

    <section v-else class="center">
      <p class="streak">🎉 今日完成</p>
      <p class="muted">連續 {{ days }} 天，明天見！</p>
      <ul v-if="patterns.length" class="patterns">
        <li v-for="p in patterns" :key="p.en">
          <strong>{{ p.en }}</strong> {{ p.zh }}
          <span class="example">{{ p.example }} <button class="icon" aria-label="播放句型例句" @click="speak(p.example)">🔊</button></span>
        </li>
      </ul>
      <button @click="view = 'home'">回首頁</button>
    </section>
  </main>
</template>

<style>
body { margin: 0; font-family: system-ui, sans-serif; background: #f6f5f2; color: #222; }
main { max-width: 480px; margin: 0 auto; padding: 24px 16px; min-height: 100dvh; box-sizing: border-box; display: flex; }
section { flex: 1; display: flex; flex-direction: column; gap: 12px; }
.center { align-items: center; justify-content: center; text-align: center; }
.streak { font-size: 2.5rem; margin: 0; }
.muted { color: #777; margin: 0; }
h1 { font-size: 2.2rem; margin: 24px 0 0; display: flex; align-items: center; gap: 8px; }
.meaning { font-size: 1.4rem; margin: 0; }
.example { color: #444; margin: 0; }
.actions { margin-top: auto; display: flex; gap: 8px; }
.actions button { flex: 1; }
button { font: inherit; padding: 14px 20px; border: 1px solid #ccc; border-radius: 12px; background: #fff; cursor: pointer; }
button.primary { background: #2f6fed; color: #fff; border-color: #2f6fed; }
button.good { background: #2e9d5b; color: #fff; border-color: #2e9d5b; }
button.bad { background: #d9534f; color: #fff; border-color: #d9534f; }
.patterns { list-style: none; padding: 0; margin: 8px 0; text-align: left; display: flex; flex-direction: column; gap: 10px; }
.patterns .example { display: block; }
.sync { margin-top: 32px; font-size: 0.9rem; color: #555; }
.sync form { display: flex; flex-direction: column; gap: 8px; }
.sync input { font: inherit; padding: 12px; border: 1px solid #ccc; border-radius: 12px; }
.error { color: #d9534f; }
.more { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.notice { background: #fff; border-radius: 12px; padding: 12px 16px; margin: 0; font-size: 0.95rem; }
.remind { margin-top: 16px; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; }
.remind input { font: inherit; padding: 8px; border: 1px solid #ccc; border-radius: 8px; }
button.link { border: none; background: none; padding: 4px 8px; text-decoration: underline; }
button.icon { border: none; background: none; padding: 4px; font-size: 1.2rem; }
</style>
