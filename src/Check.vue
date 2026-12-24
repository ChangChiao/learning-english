<script setup lang="ts">
import { computed, ref } from 'vue'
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
  <p><button class="link" @click="emit('back')">← 回首頁</button></p>

  <template v-if="!quiz.length">
    <h1>程度檢查</h1>
    <p class="muted">從學過的字隨機抽 20 題，選出正確的中文意思。答錯的字會排回明天的複習。建議每季做一次。</p>
    <p v-if="last" class="muted">上次：{{ last[0] }} · {{ last[1].score }} 分</p>
    <button v-if="learned.length >= MIN" class="primary" @click="begin">開始檢查（{{ Math.min(20, learned.length) }} 題）</button>
    <p v-else class="muted">學滿 {{ MIN }} 個字再來檢查（目前 {{ learned.length }} 個）。</p>
  </template>

  <template v-else-if="!finished">
    <p class="muted">程度檢查 · {{ k + 1 }}/{{ quiz.length }}</p>
    <h1>
      {{ q.item.term }}
      <button class="icon" aria-label="播放發音" @click="speak(q.item.term)">🔊</button>
    </h1>
    <div class="options">
      <button
        v-for="(o, n) in q.options"
        :key="o"
        :disabled="picked !== null"
        :class="{ good: picked !== null && n === q.answer, bad: picked === n && n !== q.answer }"
        @click="pick(n)"
      >
        {{ o }}
      </button>
    </div>
    <div class="actions">
      <button class="primary" :disabled="picked === null" @click="next">{{ k + 1 < quiz.length ? '下一題' : '看結果' }}</button>
    </div>
  </template>

  <template v-else>
    <h1>熟記率 {{ score }}%</h1>
    <p class="muted">{{ quiz.length }} 題答對 {{ quiz.length - wrong.length }} 題</p>
    <template v-if="wrong.length">
      <p>這些字明天會再複習：</p>
      <ul class="missed">
        <li v-for="w in wrong" :key="w.item.id"><strong>{{ w.item.term }}</strong> {{ w.item.meaning }}</li>
      </ul>
    </template>

    <p>
      {{ advise(score) > 3 ? '很穩！可以加快一點。' : advise(score) < 3 ? '有點吃力，建議放慢新字，多花時間複習。' : '節奏剛好，維持下去。' }}
      建議每天 <strong>{{ advise(score) }}</strong> 個新字（目前 {{ newPerDay() }} 個）。
    </p>
    <div class="pace" role="group" aria-label="每天新字數">
      <button v-for="n in [2, 3, 4]" :key="n" :class="{ primary: newPerDay() === n }" :aria-pressed="newPerDay() === n" @click="setPace(n)">
        每天 {{ n }} 個
      </button>
    </div>
    <div class="actions"><button @click="emit('back')">回首頁</button></div>
  </template>
</template>

<style scoped>
h1 { margin: 0; display: flex; align-items: center; gap: 8px; }
.options { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; }
.options button { text-align: left; }
.options button:disabled { color: inherit; opacity: 1; }
.options button.good, .options button.bad { color: #fff; }
.missed { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 4px; }
.pace { display: flex; gap: 8px; }
.pace button { flex: 1; }
</style>
