<script setup lang="ts">
import Icon from './Icon.vue'
import { progressOf, scenarios } from './store'

const emit = defineEmits<{ pick: [id: string] }>()
</script>

<template>
  <header class="page-title">
    <h1>情境</h1>
    <p class="muted">挑一個想多練的情境：先學還沒學的字（最多 5 個），再練聽力和跟讀。</p>
  </header>

  <section class="card list">
    <button v-for="s in scenarios" :key="s.id" class="item" @click="emit('pick', s.id)">
      <span class="text">
        <span class="title">{{ s.title }}</span>
        <span class="meta">{{ s.level }} · 已學 {{ progressOf(s) }}/{{ s.words.length }}</span>
      </span>
      <span v-if="progressOf(s) === s.words.length" class="done" aria-label="已學完"><Icon name="check" :size="18" /></span>
      <span class="bar" aria-hidden="true"><span :style="{ width: `${(100 * progressOf(s)) / s.words.length}%` }" /></span>
      <Icon name="chevron" :size="18" />
    </button>
  </section>
</template>

<style scoped>
.list { padding: 4px 20px; gap: 0; }
.item { display: flex; align-items: center; gap: 12px; min-height: 60px; border: 0; background: none; padding: 8px 0; text-align: left; color: var(--text3); }
.item + .item { border-top: 1px solid var(--sep); }
.text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.title { color: var(--text); font-size: 16px; }
.meta { font-size: 13px; }
.done { color: var(--good-text); display: flex; }
.bar { width: 48px; height: 4px; border-radius: 2px; background: var(--sep); overflow: hidden; flex: none; }
.bar span { display: block; height: 100%; background: var(--accent); }
</style>
