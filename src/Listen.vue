<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import Icon from './Icon.vue'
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
  <div class="session-body">
    <section class="card">
      <div class="controls">
        <button class="btn btn-primary" @click="play"><Icon name="play" :size="18" /> 播放對話</button>
        <div class="seg" role="group" aria-label="播放速度">
          <button :aria-pressed="!slow" @click="slow = false">1x</button>
          <button :aria-pressed="slow" @click="slow = true">0.7x</button>
        </div>
      </div>
    </section>

    <h2 class="q">{{ question.q }}</h2>
    <div class="options">
      <button
        v-for="(o, k) in question.options"
        :key="o"
        class="option"
        :disabled="picked !== null"
        :class="{ correct: picked !== null && k === question.answer, wrong: picked === k && k !== question.answer }"
        @click="picked = k"
      >
        {{ o }}
      </button>
    </div>

    <section v-if="picked !== null" class="card">
      <p class="verdict" :class="picked === question.answer ? 'ok' : 'no'">{{ picked === question.answer ? '答對了！' : '看看原文，再聽一次' }}</p>
      <div v-for="l in scenario.dialogue" :key="l.en" class="line">
        <p>
          <strong>{{ l.speaker }}</strong> {{ l.en }}
          <button class="icon-btn plain small" aria-label="播放這句" @click="speak(l.en)"><Icon name="speaker" :size="18" /></button>
        </p>
        <p class="zh">{{ l.zh }}</p>
      </div>
    </section>
  </div>

  <div class="actions">
    <button class="btn btn-primary" :disabled="picked === null" @click="emit('done')">下一步</button>
  </div>
</template>

<style scoped>
.controls { display: flex; gap: 10px; align-items: center; }
.controls .btn { flex: 1; }
.controls .seg { flex: none; width: 120px; }
.q { font-size: 20px; font-weight: 600; line-height: 1.4; }
.verdict { font-weight: 600; }
.verdict.ok { color: var(--good-text); }
.verdict.no { color: var(--danger-text); }
.line { display: flex; flex-direction: column; gap: 2px; line-height: 1.5; }
.line + .line { border-top: 1px solid var(--sep); padding-top: 10px; }
.zh { color: var(--text3); font-size: 14px; }
.small { width: 32px; height: 32px; vertical-align: middle; background: none; }
</style>
