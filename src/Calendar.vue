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
  <figure class="cal">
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
    <figcaption class="muted">最近 {{ WEEKS }} 週練了 {{ recent }} 天 · 累計 {{ total }} 天<span v-if="frozen.size" class="note">斜線格 = 用了補救卡</span></figcaption>
  </figure>
</template>

<style scoped>
.cal { margin: 24px 0 0; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.grid { display: grid; grid-template-rows: repeat(7, 13px); grid-auto-flow: column; grid-auto-columns: 13px; gap: 3px; }
.cell { border-radius: 3px; background: #e2e0da; }
.cell.done { background: #2f6fed; }
/* 補救卡：同色系的淺藍加斜線，不只靠顏色區分 */
.cell.frozen { background: repeating-linear-gradient(135deg, #a9c1f7 0 2px, #e2e0da 2px 4px); }
.cell.today { outline: 2px solid #222; outline-offset: 1px; }
.cell.future { background: transparent; }
figcaption { font-size: 0.9rem; text-align: center; }
.note { display: block; }
</style>
