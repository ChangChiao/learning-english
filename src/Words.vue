<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from './Icon.vue'
import { removeWord, saveWord, speak, state } from './store'

const empty = { term: '', meaning: '', example: '' }
const form = ref({ ...empty })
const editing = ref<string | null>(null)

const list = computed(() =>
  Object.entries(state.words!)
    .filter(([, w]) => !w.deleted)
    .sort((a, b) => b[1].at - a[1].at),
)

function submit() {
  const f = form.value
  saveWord({ term: f.term.trim(), meaning: f.meaning.trim(), example: f.example.trim() }, editing.value ?? undefined)
  cancel()
}

function edit(id: string) {
  const { term, meaning, example } = state.words![id]
  form.value = { term, meaning, example }
  editing.value = id
}

function cancel() {
  form.value = { ...empty }
  editing.value = null
}

function remove(id: string, term: string) {
  if (confirm(`刪除「${term}」？複習進度也會一起移除。`)) removeWord(id)
}
</script>

<template>
  <header class="page-title">
    <h1>我的單字</h1>
    <p class="muted">看到不會的字就加進來，明天開始會出現在複習裡。</p>
  </header>

  <form class="card" @submit.prevent="submit">
    <p class="card-title">{{ editing ? '編輯單字' : '新增單字' }}</p>
    <input v-model="form.term" class="field" aria-label="英文" placeholder="英文，例如 deadline" required autocapitalize="none" />
    <input v-model="form.meaning" class="field" aria-label="中文意思" placeholder="中文意思" required />
    <input v-model="form.example" class="field" aria-label="例句（可不填）" placeholder="例句（可不填）" autocapitalize="sentences" />
    <button class="btn btn-primary">{{ editing ? '儲存修改' : '新增' }}</button>
    <button v-if="editing" type="button" class="btn btn-secondary" @click="cancel">取消</button>
  </form>

  <section class="card">
    <p class="card-title">已加入 {{ list.length }} 個</p>
    <p v-if="!list.length" class="muted">還沒有自己的單字。</p>
    <div v-for="[id, w] in list" :key="id" class="word">
      <button class="icon-btn" :aria-label="`播放 ${w.term}`" @click="speak(w.term)"><Icon name="speaker" :size="20" /></button>
      <div class="text">
        <strong>{{ w.term }}</strong>
        <span class="mean">{{ w.meaning }}</span>
        <span v-if="w.example" class="ex">{{ w.example }}</span>
      </div>
      <div class="ops">
        <button class="text-btn" @click="edit(id)">編輯</button>
        <button class="text-btn danger" @click="remove(id, w.term)">刪除</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.word { display: flex; align-items: flex-start; gap: 12px; }
.word + .word { border-top: 1px solid var(--sep); padding-top: 12px; }
.text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; padding-top: 2px; overflow-wrap: anywhere; }
.text strong { font-size: 17px; }
.mean { color: var(--text2); }
.ex { color: var(--text3); font-size: 14px; }
.ops { display: flex; flex-direction: column; }
.ops .text-btn { min-height: 36px; padding: 6px 4px; }
</style>
