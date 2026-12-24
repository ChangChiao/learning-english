<script setup lang="ts">
import { progressOf, scenarios } from './store'

const emit = defineEmits<{ back: []; pick: [id: string] }>()
</script>

<template>
  <p><button class="link" @click="emit('back')">← 回首頁</button></p>
  <h1>情境列表</h1>
  <p class="muted">挑一個想多練的情境：先學還沒學的字（最多 5 個），再練聽力和跟讀。</p>

  <ul class="list">
    <li v-for="s in scenarios" :key="s.id">
      <button @click="emit('pick', s.id)">
        <span class="title">{{ s.title }}</span>
        <span class="meta">{{ s.level }} · 已學 {{ progressOf(s) }}/{{ s.words.length }}{{ progressOf(s) === s.words.length ? ' ✓' : '' }}</span>
      </button>
    </li>
  </ul>
</template>

<style scoped>
h1 { margin: 0; }
.list { list-style: none; padding: 0; margin: 8px 0 0; display: flex; flex-direction: column; gap: 8px; }
.list button { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 8px; text-align: left; }
.meta { color: #777; font-size: 0.9rem; white-space: nowrap; }
</style>
