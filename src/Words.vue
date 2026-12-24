<script setup lang="ts">
import { computed, ref } from 'vue'
import { removeWord, saveWord, speak, state } from './store'

const emit = defineEmits<{ back: [] }>()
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
  <p><button class="link" @click="emit('back')">← 回首頁</button></p>
  <h1>我的單字</h1>
  <p class="muted">看到不會的字就加進來，明天開始會出現在複習裡。</p>

  <form class="word-form" @submit.prevent="submit">
    <input v-model="form.term" aria-label="英文" placeholder="英文，例如 deadline" required autocapitalize="none" />
    <input v-model="form.meaning" aria-label="中文意思" placeholder="中文意思" required />
    <input v-model="form.example" aria-label="例句（可不填）" placeholder="例句（可不填）" autocapitalize="sentences" />
    <div class="row">
      <button class="primary">{{ editing ? '儲存修改' : '新增' }}</button>
      <button v-if="editing" type="button" @click="cancel">取消</button>
    </div>
  </form>

  <p v-if="!list.length" class="muted">還沒有自己的單字。</p>
  <ul class="words">
    <li v-for="[id, w] in list" :key="id">
      <div>
        <strong>{{ w.term }}</strong>
        <button class="icon" :aria-label="`播放 ${w.term}`" @click="speak(w.term)">🔊</button>
        <span class="mean">{{ w.meaning }}</span>
        <span v-if="w.example" class="ex">{{ w.example }}</span>
      </div>
      <div class="ops">
        <button class="link" @click="edit(id)">編輯</button>
        <button class="link" @click="remove(id, w.term)">刪除</button>
      </div>
    </li>
  </ul>
</template>

<style scoped>
h1 { margin: 0; }
.word-form { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
.word-form input { font: inherit; padding: 12px; border: 1px solid #ccc; border-radius: 12px; }
.row { display: flex; gap: 8px; }
.row button { flex: 1; }
.words { list-style: none; padding: 0; margin: 16px 0 0; display: flex; flex-direction: column; gap: 12px; }
.words li { display: flex; justify-content: space-between; gap: 8px; background: #fff; border-radius: 12px; padding: 12px; }
.mean, .ex { display: block; }
.ex { color: #777; font-size: 0.9rem; }
.ops { display: flex; flex-direction: column; }
</style>
