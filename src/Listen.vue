<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { playDialogue, speak, type Question, type Scenario } from './store'

const props = defineProps<{ scenario: Scenario; question: Question }>()
const emit = defineEmits<{ done: [] }>()
const slow = ref(false)
const picked = ref<number | null>(null)

const play = () => playDialogue(props.scenario.dialogue, slow.value ? 0.7 : 1)
onMounted(play)
onUnmounted(() => speechSynthesis.cancel())
</script>

<template>
  <p class="muted">聽力 · {{ scenario.title }}</p>
  <div class="controls">
    <button class="primary" @click="play">▶ 播放對話</button>
    <button :aria-pressed="slow" @click="slow = !slow">速度 {{ slow ? '0.7x' : '1x' }}</button>
  </div>

  <p class="q">{{ question.q }}</p>
  <div class="options">
    <button
      v-for="(o, k) in question.options"
      :key="o"
      :disabled="picked !== null"
      :class="{ good: picked !== null && k === question.answer, bad: picked === k && k !== question.answer }"
      @click="picked = k"
    >
      {{ o }}
    </button>
  </div>

  <template v-if="picked !== null">
    <p>{{ picked === question.answer ? '✅ 答對了！' : '❌ 看看原文再聽一次' }}</p>
    <ul class="transcript">
      <li v-for="l in scenario.dialogue" :key="l.en">
        <strong>{{ l.speaker }}</strong> {{ l.en }}
        <button class="icon" aria-label="播放這句" @click="speak(l.en)">🔊</button>
        <span class="zh">{{ l.zh }}</span>
      </li>
    </ul>
  </template>

  <div class="actions">
    <button class="primary" :disabled="picked === null" @click="emit('done')">下一步</button>
  </div>
</template>

<style scoped>
.controls { display: flex; gap: 8px; margin-top: 16px; }
.q { font-size: 1.2rem; margin: 16px 0 0; }
.options { display: flex; flex-direction: column; gap: 8px; }
.options button { text-align: left; }
.options button:disabled { color: inherit; opacity: 1; }
.options button.good, .options button.bad { color: #fff; }
.transcript { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 10px; }
.zh { display: block; color: #777; font-size: 0.9rem; }
</style>
