<script setup lang="ts">
import { computed } from 'vue'
import { calendar, streakInfo, today } from './srs'
import { state } from './store'

const WEEKS = 16
const cells = computed(() => calendar(state.log, today(), WEEKS))
const recent = computed(() => cells.value.filter((c) => c?.done).length)
const total = computed(() => Object.keys(state.log).length)
const frozen = computed(() => new Set(streakInfo(state.log, today()).frozen))
const label = (c: { date: string; done: boolean }) => `${c.date} ${c.done ? '有練習' : frozen.value.has(c.date) ? '用了補救卡' : '沒練習'}`
</script>

<template>
  <section class="card">
    <div class="head">
      <span class="card-title">最近 {{ WEEKS }} 週</span>
      <span class="card-title">練了 {{ recent }} 天 · 累計 {{ total }} 天</span>
    </div>
    <div class="grid" role="list" :aria-label="`最近 ${WEEKS} 週的練習紀錄`">
      <span
        v-for="(c, n) in cells"
        :key="n"
        role="listitem"
        :class="['cell', { done: c?.done, frozen: c && frozen.has(c.date), today: c?.date === today(), future: !c }]"
        :title="c ? label(c) : undefined"
        :aria-label="c ? label(c) : undefined"
        :aria-hidden="!c || undefined"
      />
    </div>
    <p v-if="frozen.size" class="note">斜線格 = 用了補救卡</p>
  </section>
</template>

<style scoped>
.head { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.grid { display: grid; grid-template-rows: repeat(7, 1fr); grid-auto-flow: column; gap: 3px; aspect-ratio: 16 / 7; max-width: 100%; }
.cell { border-radius: 3px; background: var(--heat-empty); }
.cell.done { background: var(--heat-done); }
/* 補救卡：同色系淺色加斜線，不只靠顏色區分 */
.cell.frozen { background: repeating-linear-gradient(135deg, var(--heat-frozen) 0 2px, var(--heat-empty) 2px 4px); }
.cell.today { outline: 2px solid var(--text); outline-offset: 1px; }
.cell.future { background: transparent; }
.note { font-size: 13px; color: var(--text3); }
</style>
