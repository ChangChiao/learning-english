<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { matchWords } from './match'
import { speak } from './store'

const props = defineProps<{ title: string; lines: string[] }>()
const emit = defineEmits<{ done: [] }>()

// Chrome / Safari 有，Firefox 沒有
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
const k = ref(0)
const listening = ref(false)
const error = ref('')
const result = ref<ReturnType<typeof matchWords> | null>(null)
const heard = ref('')
const line = computed(() => props.lines[k.value])
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let rec: any

function record() {
  error.value = ''
  rec = new SR()
  rec.lang = 'en-US'
  rec.maxAlternatives = 5
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rec.onresult = (e: any) => {
    // 辨識可能給多個候選，取跟原句最接近的
    const alts: string[] = Array.from(e.results[0], (a: { transcript: string }) => a.transcript)
    const best = alts.map((h) => ({ h, r: matchWords(line.value, h) })).sort((a, b) => b.r.score - a.r.score)[0]
    heard.value = best.h
    result.value = best.r
  }
  rec.onerror = (e: { error: string }) => {
    error.value = e.error === 'not-allowed' ? '麥克風權限被拒，請到設定允許' : e.error === 'no-speech' ? '沒聽到聲音，再試一次' : `辨識失敗：${e.error}`
  }
  rec.onend = () => (listening.value = false)
  speechSynthesis.cancel()
  rec.start()
  listening.value = true
}

function next() {
  rec?.abort()
  result.value = null
  heard.value = ''
  error.value = ''
  if (++k.value >= props.lines.length) emit('done')
  else speak(line.value)
}

onUnmounted(() => rec?.abort())
speak(line.value)
</script>

<template>
  <p class="muted">口說跟讀 · {{ title }} · {{ k + 1 }}/{{ lines.length }}</p>

  <p class="line">
    <template v-if="result">
      <span v-for="(w, n) in result.words" :key="n" :class="w.ok ? 'ok' : 'miss'">{{ w.word }} </span>
    </template>
    <template v-else>{{ line }}</template>
    <button class="icon" aria-label="播放這句" @click="speak(line, 0.8)">🔊</button>
  </p>

  <template v-if="SR">
    <button class="mic" :class="{ on: listening }" :disabled="listening" @click="record">
      {{ listening ? '🎙️ 聆聽中…' : result ? '🎤 再念一次' : '🎤 按下後跟著念' }}
    </button>
    <p v-if="result" class="score">{{ result.score >= 80 ? '👍' : '💪' }} {{ result.score }} 分 <span class="muted">聽到：「{{ heard }}」</span></p>
  </template>
  <p v-else class="muted">這個瀏覽器不支援語音辨識（請用 Chrome 或 Safari），可以先跳過，或聽完自己念一次。</p>
  <p v-if="error" class="error">{{ error }}</p>

  <div class="actions">
    <button :class="{ primary: result || !SR }" @click="next">{{ k + 1 < lines.length ? '下一句' : '完成' }}</button>
  </div>
</template>

<style scoped>
.line { font-size: 1.5rem; line-height: 1.5; margin: 24px 0 0; }
.ok { color: #2e9d5b; }
.miss { color: #d9534f; text-decoration: underline wavy; }
.mic { margin-top: 16px; padding: 18px; font-size: 1.1rem; }
.mic.on { background: #fdecea; border-color: #d9534f; }
.score { margin: 0; font-size: 1.2rem; }
.score .muted { display: block; font-size: 0.9rem; }
</style>
