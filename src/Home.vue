<script setup lang="ts">
import { computed } from 'vue'
import { checkDue } from './check'
import Calendar from './Calendar.vue'
import Icon from './Icon.vue'
import { streakInfo, today } from './srs'
import { newPerDay, remainingNew, state, todayPlan } from './store'

const emit = defineEmits<{ start: [mini: boolean]; check: [] }>()

const date = new Date().toLocaleDateString('zh-TW', { month: 'long', day: 'numeric', weekday: 'long' })
const info = computed(() => streakInfo(state.log, today()))
const doneToday = computed(() => !!state.log[today()])
const plan = computed(() => todayPlan())
// 新字剩不到兩週的量就提醒準備下一批內容
const left = computed(() => remainingNew())
const pace = computed(() => newPerDay())
const checkNeeded = computed(() => checkDue(Object.keys(state.checks ?? {}).sort().at(-1), Object.keys(state.log).sort()[0], today()))
</script>

<template>
  <header class="page-title">
    <p class="eyebrow">{{ date }}</p>
    <h1>今天</h1>
  </header>

  <section class="card">
    <div class="streak-row">
      <div class="streak">
        <span class="flame"><Icon name="flame" :size="32" /></span>
        <span class="num">{{ info.streak }}</span>
        <span class="muted">天連續</span>
      </div>
      <span v-if="info.cards" class="pill" :title="`補救卡 ${info.cards} 張：漏掉一天會自動用掉`">補救卡 ×{{ info.cards }}</span>
    </div>
    <p class="status">{{ doneToday ? '今天完成了，想多練也可以。' : '今天還沒練習，大約 5 分鐘。' }}</p>
    <button class="btn btn-primary" @click="emit('start', false)">{{ doneToday ? '再練一次' : '開始今日學習' }}</button>
    <button v-if="!doneToday" class="btn btn-secondary" @click="emit('start', true)">只有 1 分鐘？迷你模式</button>
  </section>

  <section v-if="left === 0" class="card notice">
    <Icon name="box" />
    <p>內建情境的新字都學完了！現在每天是複習和聽說練習，新內容請找 Claude 產生下一批情境。</p>
  </section>
  <section v-else-if="left <= pace * 14" class="card notice">
    <Icon name="box" />
    <p>新字只剩 {{ left }} 個（約 {{ Math.ceil(left / pace) }} 天），該請 Claude 準備下一批情境了。</p>
  </section>
  <section v-if="checkNeeded" class="card notice">
    <Icon name="chart" />
    <p>已經三個月了，做一次程度檢查看看熟記率吧。</p>
    <button class="text-btn" @click="emit('check')">開始</button>
  </section>

  <section class="card">
    <p class="card-title">今天的內容</p>
    <div class="rows">
      <div class="row"><span>複習</span><span class="value">{{ plan.review ? `${plan.review} 個字` : '今天沒有' }}</span></div>
      <div class="row"><span>新單字</span><span class="value">{{ plan.fresh ? `${plan.fresh} 個 · ${plan.scenario}` : '都學完了' }}</span></div>
      <div class="row"><span>聽力</span><span class="value">1 段對話</span></div>
      <div class="row"><span>口說</span><span class="value">跟讀 2 句</span></div>
    </div>
  </section>

  <Calendar />
</template>

<style scoped>
.streak-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.streak { display: flex; align-items: center; gap: 8px; }
.flame { color: var(--flame); display: flex; }
.num { font-size: 44px; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
.status { color: var(--text2); font-size: 15px; }
.notice { flex-direction: row; align-items: center; gap: 12px; color: var(--accent-text); }
.notice p { flex: 1; color: var(--text); font-size: 15px; line-height: 1.45; }
</style>
