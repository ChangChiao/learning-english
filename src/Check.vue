<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from './Icon.vue'
import { advise, makeQuiz, type Question } from './check'
import { allMeanings, learnedForCheck, newPerDay, recordCheck, setPace, speak, state } from './store'

const emit = defineEmits<{ back: [] }>()
const MIN = 10
const learned = learnedForCheck()
const quiz = ref<Question[]>([])
const k = ref(0)
const picked = ref<number | null>(null)
const wrong = ref<Question[]>([])
const finished = ref(false)

const q = computed(() => quiz.value[k.value])
const score = computed(() => Math.round((100 * (quiz.value.length - wrong.value.length)) / quiz.value.length))
const last = computed(() => Object.entries(state.checks ?? {}).sort().at(-1))

function begin() {
  quiz.value = makeQuiz(learned, allMeanings())
  k.value = 0
  wrong.value = []
  finished.value = false
  speak(quiz.value[0].item.term)
}

function pick(n: number) {
  picked.value = n
  if (n !== q.value.answer) wrong.value.push(q.value)
}

function next() {
  picked.value = null
  if (++k.value < quiz.value.length) return speak(q.value.item.term)
  recordCheck(score.value, quiz.value.length, wrong.value.map((w) => w.item.id))
  finished.value = true
}
</script>

<template>
  <div class="session">
    <div class="session-top">
      <button class="icon-btn plain" aria-label="離開程度檢查" @click="emit('back')"><Icon name="x" :size="20" /></button>
      <template v-if="quiz.length && !finished">
        <div class="progress" role="progressbar" :aria-valuenow="k" aria-valuemin="0" :aria-valuemax="quiz.length">
          <span :style="{ width: `${(100 * k) / quiz.length}%` }" />
        </div>
        <span class="count">{{ k + 1 }}/{{ quiz.length }}</span>
      </template>
    </div>

    <template v-if="!quiz.length">
      <div class="session-body">
        <h1 class="title">程度檢查</h1>
        <section class="card">
          <p>從學過的字隨機抽 20 題，選出正確的中文意思。答錯的字會排回明天的複習。建議每季做一次。</p>
          <p v-if="last" class="muted">上次：{{ last[0] }} · {{ last[1].score }} 分</p>
          <p v-if="learned.length < MIN" class="muted">學滿 {{ MIN }} 個字再來檢查（目前 {{ learned.length }} 個）。</p>
        </section>
      </div>
      <div class="actions">
        <button v-if="learned.length >= MIN" class="btn btn-primary" @click="begin">開始檢查（{{ Math.min(20, learned.length) }} 題）</button>
        <button v-else class="btn btn-plain" @click="emit('back')">返回</button>
      </div>
    </template>

    <template v-else-if="!finished">
      <div class="session-body">
        <section class="card word">
          <h1 class="term">{{ q.item.term }}</h1>
          <button class="icon-btn" aria-label="播放發音" @click="speak(q.item.term)"><Icon name="speaker" /></button>
        </section>
        <div class="options">
          <button
            v-for="(o, n) in q.options"
            :key="o"
            class="option"
            :disabled="picked !== null"
            :class="{ correct: picked !== null && n === q.answer, wrong: picked === n && n !== q.answer }"
            @click="pick(n)"
          >
            {{ o }}
          </button>
        </div>
      </div>
      <div class="actions">
        <button class="btn btn-primary" :disabled="picked === null" @click="next">{{ k + 1 < quiz.length ? '下一題' : '看結果' }}</button>
      </div>
    </template>

    <template v-else>
      <div class="session-body">
        <section class="card result">
          <p class="card-title">熟記率</p>
          <p class="big">{{ score }}%</p>
          <p class="muted">{{ quiz.length }} 題答對 {{ quiz.length - wrong.length }} 題</p>
        </section>
        <section v-if="wrong.length" class="card">
          <p class="card-title">這些字明天會再複習</p>
          <div class="rows">
            <div v-for="w in wrong" :key="w.item.id" class="row"><strong>{{ w.item.term }}</strong><span class="value">{{ w.item.meaning }}</span></div>
          </div>
        </section>
        <section class="card">
          <p>
            {{ advise(score) > 3 ? '很穩！可以加快一點。' : advise(score) < 3 ? '有點吃力，建議放慢新字，多花時間複習。' : '節奏剛好，維持下去。' }}
            建議每天 <strong>{{ advise(score) }}</strong> 個新字。
          </p>
          <div class="seg" role="group" aria-label="每天新字數">
            <button v-for="n in [2, 3, 4]" :key="n" :aria-pressed="newPerDay() === n" @click="setPace(n)">每天 {{ n }} 個</button>
          </div>
        </section>
      </div>
      <div class="actions"><button class="btn btn-primary" @click="emit('back')">完成</button></div>
    </template>
  </div>
</template>

<style scoped>
.title { font-size: 28px; font-weight: 700; }
.word { flex-direction: row; align-items: center; justify-content: center; gap: 10px; padding: 32px 20px; }
.term { font-size: 34px; font-weight: 700; overflow-wrap: anywhere; }
.result { align-items: center; text-align: center; gap: 4px; }
.big { font-size: 48px; font-weight: 700; color: var(--accent-text); }
.card p { line-height: 1.5; }
</style>
