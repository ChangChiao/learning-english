<script setup lang="ts">
import { computed } from 'vue'
import { calendar, today } from './srs'
import { state } from './store'

const WEEKS = 16
const cells = computed(() => calendar(state.log, today(), WEEKS))
const recent = computed(() => cells.value.filter((c) => c?.done).length)
const total = computed(() => Object.keys(state.log).length)
</script>

<template>
  <figure class="cal">
    <div class="grid" role="list" :aria-label="`最近 ${WEEKS} 週的練習紀錄`">
      <span
        v-for="(c, n) in cells"
        :key="n"
        role="listitem"
        :class="['cell', { done: c?.done, today: c?.date === today(), future: !c }]"
        :title="c ? `${c.date} ${c.done ? '✓ 有練習' : '沒練習'}` : undefined"
        :aria-label="c ? `${c.date} ${c.done ? '有練習' : '沒練習'}` : undefined"
        :aria-hidden="!c || undefined"
      />
    </div>
    <figcaption class="muted">最近 {{ WEEKS }} 週練了 {{ recent }} 天 · 累計 {{ total }} 天</figcaption>
  </figure>
</template>

<style scoped>
.cal { margin: 24px 0 0; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.grid { display: grid; grid-template-rows: repeat(7, 13px); grid-auto-flow: column; grid-auto-columns: 13px; gap: 3px; }
.cell { border-radius: 3px; background: #e2e0da; }
.cell.done { background: #2f6fed; }
.cell.today { outline: 2px solid #222; outline-offset: 1px; }
.cell.future { background: transparent; }
figcaption { font-size: 0.9rem; }
</style>
