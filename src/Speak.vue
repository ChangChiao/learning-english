<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import Icon from './Icon.vue'
import { matchWords } from './match'
import { speak } from './store'

const props = defineProps<{ lines: string[] }>()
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
  <div class="session-body">
    <p class="muted">第 {{ k + 1 }} 句，共 {{ lines.length }} 句 · 聽完跟著念</p>
    <section class="card">
      <p class="line">
        <template v-if="result">
          <span v-for="(w, n) in result.words" :key="n" :class="w.ok ? 'ok' : 'miss'">{{ w.word }} </span>
        </template>
        <template v-else>{{ line }}</template>
      </p>
      <button class="btn btn-secondary" @click="speak(line, 0.8)"><Icon name="speaker" :size="18" /> 再聽一次</button>
    </section>

    <template v-if="SR">
      <button class="mic" :class="{ on: listening }" :disabled="listening" :aria-label="listening ? '聆聽中' : '開始錄音'" @click="record">
        <Icon name="mic" :size="32" />
      </button>
      <p class="mic-label">{{ listening ? '聆聽中…' : result ? '按一下再念一次' : '按一下開始念' }}</p>
      <section v-if="result" class="card score">
        <p><span class="num">{{ result.score }}</span> 分 · {{ result.score >= 80 ? '很棒！' : '再試試看' }}</p>
        <p class="muted">聽到：「{{ heard }}」</p>
      </section>
    </template>
    <p v-else class="muted">這個瀏覽器不支援語音辨識（請用 Chrome 或 Safari），可以先跳過，或聽完自己念一次。</p>
    <p v-if="error" class="error">{{ error }}</p>
  </div>

  <div class="actions">
    <button class="btn" :class="result || !SR ? 'btn-primary' : 'btn-plain'" @click="next">{{ k + 1 < lines.length ? '下一句' : '完成' }}</button>
  </div>
</template>

<style scoped>
.line { font-size: 24px; font-weight: 600; line-height: 1.45; }
.ok { color: var(--good-text); }
.miss { color: var(--danger-text); text-decoration: underline wavy; text-underline-offset: 4px; }
.mic { align-self: center; width: 80px; height: 80px; border-radius: 40px; border: 0; background: var(--accent); color: #fff; display: flex; align-items: center; justify-content: center; margin-top: 8px; }
.mic.on { background: var(--danger); }
.mic-label { text-align: center; color: var(--text3); font-size: 14px; }
.score { gap: 4px; }
.num { font-size: 32px; font-weight: 700; }
</style>
