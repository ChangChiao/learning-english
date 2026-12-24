<script setup lang="ts">
import { computed, ref } from 'vue'
import { type Grade, newCard, review, streakInfo, today } from './srs'
import { buildScenarioSession, buildSession, type ItemStep, speak, state, type Step } from './store'
import Home from './Home.vue'
import Listen from './Listen.vue'
import Speak from './Speak.vue'
import Words from './Words.vue'
import Scenarios from './Scenarios.vue'
import Settings from './Settings.vue'
import Check from './Check.vue'
import Icon from './Icon.vue'

const tabs = [
  { id: 'today', label: '今天', icon: 'today' },
  { id: 'scenarios', label: '情境', icon: 'grid' },
  { id: 'words', label: '單字', icon: 'book' },
  { id: 'settings', label: '設定', icon: 'settings' },
] as const
type Tab = (typeof tabs)[number]['id']

const tab = ref<Tab>('today')
// 全螢幕模式：學習中、完成、程度檢查；null = 一般分頁
const mode = ref<'session' | 'done' | 'check' | null>(null)
const steps = ref<Step[]>([])
const i = ref(0)
const revealed = ref(false)

const step = computed(() => steps.value[i.value])
const card = computed(() => (step.value?.kind === 'new' || step.value?.kind === 'review' ? (step.value as ItemStep) : undefined))
const days = computed(() => streakInfo(state.log, today()).streak)
const progress = computed(() => `${(100 * i.value) / Math.max(steps.value.length, 1)}%`)
const stepLabel = computed(() => {
  const s = step.value
  if (!s) return ''
  const name = s.kind === 'new' ? '新單字' : s.kind === 'review' ? '複習' : s.kind === 'listen' ? '聽力' : '口說跟讀'
  return `${name} · ${'item' in s ? s.item.scenario.title : s.scenario.title}`
})
// 今天學到新字的情境，結束時複習它們的句型
const patterns = computed(() => [...new Set(steps.value.flatMap((s) => (s.kind === 'new' ? [s.item.scenario] : [])))].flatMap((s) => s.patterns))

function go(t: Tab) {
  tab.value = t
  window.scrollTo(0, 0)
}

// scenario：從情境列表自選加練
function start(mini = false, scenario?: string) {
  steps.value = scenario ? buildScenarioSession(scenario) : buildSession(mini)
  i.value = 0
  revealed.value = false
  mode.value = steps.value.length ? 'session' : 'done'
  if (!steps.value.length) state.log[today()] = true
  window.scrollTo(0, 0)
  sayTerm()
}

// 已作答的卡片都存了，中途離開不會丟進度
function exit() {
  speechSynthesis.cancel()
  mode.value = null
}

function sayTerm() {
  if (card.value) speak(card.value.item.term)
}

function grade(g?: Grade) {
  const s = card.value
  if (!s) return
  const t = today()
  state.cards[s.item.id] = { ...(s.kind === 'new' ? newCard(t) : review(state.cards[s.item.id], g!, t)), at: Date.now() }
  advance()
}

function advance() {
  i.value++
  revealed.value = false
  window.scrollTo(0, 0)
  if (i.value < steps.value.length) return sayTerm()
  state.log[today()] = true
  mode.value = 'done'
}
</script>

<template>
  <div v-if="mode === 'session' && step" class="session">
    <div class="session-top">
      <button class="icon-btn plain" aria-label="離開練習" @click="exit"><Icon name="x" :size="20" /></button>
      <div class="progress" role="progressbar" :aria-valuenow="i" aria-valuemin="0" :aria-valuemax="steps.length">
        <span :style="{ width: progress }" />
      </div>
      <span class="count">{{ i + 1 }}/{{ steps.length }}</span>
    </div>
    <span class="pill">{{ stepLabel }}</span>

    <Listen v-if="step.kind === 'listen'" :key="i" :scenario="step.scenario" :question="step.question" @done="advance" />
    <Speak v-else-if="step.kind === 'speak'" :key="i" :lines="step.lines" @done="advance" />
    <template v-else-if="card">
      <div class="session-body">
        <section class="card word">
          <div class="term-row">
            <h1 class="term">{{ card.item.term }}</h1>
            <button class="icon-btn" aria-label="播放發音" @click="speak(card.item.term)"><Icon name="speaker" /></button>
          </div>
          <template v-if="card.kind === 'new' || revealed">
            <hr class="sep" />
            <p class="meaning">{{ card.item.meaning }}</p>
            <p v-if="card.item.example" class="example">
              {{ card.item.example }}
              <button class="icon-btn plain small" aria-label="播放例句" @click="speak(card.item.example)"><Icon name="speaker" :size="18" /></button>
            </p>
          </template>
          <p v-else class="muted">先想想意思，再看答案</p>
        </section>
      </div>
      <div class="actions">
        <button v-if="card.kind === 'new'" class="btn btn-primary" @click="grade()">記住了，下一個</button>
        <button v-else-if="!revealed" class="btn btn-primary" @click="revealed = true">顯示答案</button>
        <template v-else>
          <p class="hint">你記得多少？</p>
          <div class="grades">
            <button class="btn btn-danger" @click="grade(0)">忘記</button>
            <button class="btn btn-plain" @click="grade(1)">模糊</button>
            <button class="btn btn-primary" @click="grade(2)">記得</button>
          </div>
        </template>
      </div>
    </template>
  </div>

  <div v-else-if="mode === 'done'" class="session">
    <div class="session-body done">
      <span class="done-mark"><Icon name="check" :size="40" /></span>
      <h1>今日完成</h1>
      <p class="muted">連續 {{ days }} 天，明天見！</p>
      <section v-if="patterns.length" class="card patterns">
        <p class="card-title">今天的句型</p>
        <div v-for="p in patterns" :key="p.en" class="pattern">
          <p><strong>{{ p.en }}</strong> <span class="muted">{{ p.zh }}</span></p>
          <p class="example">
            {{ p.example }}
            <button class="icon-btn plain small" aria-label="播放句型例句" @click="speak(p.example)"><Icon name="speaker" :size="18" /></button>
          </p>
        </div>
      </section>
    </div>
    <div class="actions"><button class="btn btn-primary" @click="mode = null">回首頁</button></div>
  </div>

  <Check v-else-if="mode === 'check'" @back="mode = null" />

  <template v-else>
    <main class="page">
      <Home v-if="tab === 'today'" @start="(mini) => start(mini)" @check="mode = 'check'" />
      <Scenarios v-else-if="tab === 'scenarios'" @pick="(id) => start(false, id)" />
      <Words v-else-if="tab === 'words'" />
      <Settings v-else @check="mode = 'check'" />
    </main>
    <nav class="tabbar" aria-label="主選單">
      <button v-for="t in tabs" :key="t.id" :aria-current="tab === t.id ? 'page' : undefined" @click="go(t.id)">
        <Icon :name="t.icon" :size="24" />
        {{ t.label }}
      </button>
    </nav>
  </template>
</template>

<style scoped>
.word { align-items: center; text-align: center; padding: 36px 24px; gap: 16px; }
.term-row { display: flex; align-items: center; gap: 10px; }
.term { font-size: 38px; font-weight: 700; overflow-wrap: anywhere; }
.meaning { font-size: 26px; font-weight: 600; }
.example { color: var(--text2); font-size: 16px; line-height: 1.5; }
.small { width: 36px; height: 36px; vertical-align: middle; background: none; }
.done { align-items: center; text-align: center; padding-top: 48px; }
.done h1 { font-size: 30px; }
.done-mark { width: 72px; height: 72px; border-radius: 36px; background: var(--accent); color: #fff; display: flex; align-items: center; justify-content: center; }
.patterns { width: 100%; text-align: left; }
.pattern { display: flex; flex-direction: column; gap: 4px; }
.pattern + .pattern { border-top: 1px solid var(--sep); padding-top: 12px; }
</style>
