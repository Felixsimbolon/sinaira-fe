<script setup lang="ts">
import { computed, ref } from 'vue'
import type { CohortRetentionResponse } from '@/types/loyalty'

const props = defineProps<{
  data: CohortRetentionResponse | null
  loading: boolean
}>()

const tooltip = ref<{
  visible: boolean; x: number; y: number
  cohort: string; period: string; count: number; pct: number
} | null>(null)

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function pctToColor(pct: number | null): string {
  if (pct === null) return '#f1f5f9'
  if (pct === 0) return '#ffffff'
  const t = pct / 100
  const r = Math.round(255 + (20 - 255) * t)
  const g = Math.round(255 + (83 - 255) * t)
  const b = Math.round(255 + (45 - 255) * t)
  return `rgb(${r},${g},${b})`
}

function textColor(pct: number | null): string {
  if (pct === null) return '#94a3b8'
  return pct > 55 ? '#ffffff' : '#1e3a2f'
}

function cohortName(yyyymm: string): string {
  const [y, m] = yyyymm.split('-').map(Number)
  return `${MONTHS[m - 1]} ${y} cohort`
}

const insights = computed(() => {
  if (!props.data) return null
  const { cohortLabels, matrix } = props.data
  let bestLabel = '', bestAvg = -1
  const all3: number[] = []
  cohortLabels.forEach((lbl, ri) => {
    const row = matrix[ri]
    const vals = [row[1], row[2], row[3]].filter((v): v is number => v !== null)
    const avg = vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : 0
    all3.push(avg)
    if (avg > bestAvg) { bestAvg = avg; bestLabel = cohortName(lbl) }
  })
  const overall = all3.length ? all3.reduce((s, v) => s + v, 0) / all3.length : 0
  return { bestLabel, bestAvg: bestAvg.toFixed(1), overall: overall.toFixed(1) }
})

function onEnter(e: MouseEvent, ri: number, ci: number, pct: number | null) {
  if (pct === null || !props.data) return
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const size = props.data.cohortSizes[ri]
  tooltip.value = {
    visible: true,
    x: rect.left + rect.width / 2,
    y: rect.top - 8,
    cohort: cohortName(props.data.cohortLabels[ri]),
    period: props.data.periodLabels[ci],
    count: Math.round((pct / 100) * size),
    pct,
  }
}
function onLeave() { tooltip.value = null }
</script>

<template>
  <div class="ch-wrap">
    <div v-if="loading" class="ch-skeleton">
      <div v-for="i in 35" :key="i" class="ch-skel-cell" />
    </div>

    <template v-else-if="data && data.cohortLabels.length">
      <!-- Insight box -->
      <div v-if="insights" class="ch-insight">
        <div class="ch-ins-item">
          <span>🏆</span>
          <div>
            <p class="ch-ins-lbl">Best Cohort</p>
            <p class="ch-ins-val">{{ insights.bestLabel }}
              <span class="ch-ins-sub">avg {{ insights.bestAvg }}% (Month 1–3)</span>
            </p>
          </div>
        </div>
        <div class="ch-ins-div" />
        <div class="ch-ins-item">
          <span>📊</span>
          <div>
            <p class="ch-ins-lbl">Avg 3-Month Retention</p>
            <p class="ch-ins-val">{{ insights.overall }}%</p>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div class="ch-scroll">
        <table class="ch-table">
          <thead>
            <tr>
              <th class="ch-th-row">Cohort</th>
              <th class="ch-th-row ch-th-sz">Size</th>
              <th v-for="p in data.periodLabels" :key="p" class="ch-th-per">{{ p }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(lbl, ri) in data.cohortLabels" :key="lbl">
              <td class="ch-lbl">{{ cohortName(lbl) }}</td>
              <td class="ch-sz">{{ data.cohortSizes[ri] }} cust.</td>
              <td
                v-for="(pct, ci) in data.matrix[ri]"
                :key="ci"
                class="ch-cell"
                :style="{ backgroundColor: pctToColor(pct), color: textColor(pct) }"
                @mouseenter="(e) => onEnter(e, ri, ci, pct)"
                @mouseleave="onLeave"
              >
                <span v-if="pct !== null">{{ pct }}%</span>
                <span v-else class="ch-future">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Tooltip -->
      <Teleport to="body">
        <div v-if="tooltip?.visible" class="ch-tooltip"
          :style="{ left: tooltip.x + 'px', top: tooltip.y + 'px' }">
          <p class="ch-tt-title">{{ tooltip.cohort }}</p>
          <div class="ch-tt-row"><span>Period</span><span>{{ tooltip.period }}</span></div>
          <div class="ch-tt-row"><span>Active</span><span class="ch-tt-cnt">{{ tooltip.count }}</span></div>
          <div class="ch-tt-row"><span>Retention</span><span class="ch-tt-pct">{{ tooltip.pct }}%</span></div>
        </div>
      </Teleport>

      <!-- Legend -->
      <div class="ch-legend">
        <span class="ch-leg-lbl">0%</span>
        <div class="ch-leg-bar" />
        <span class="ch-leg-lbl">100%</span>
      </div>
    </template>

    <div v-else class="ch-empty">Tidak ada data cohort untuk periode ini.</div>
  </div>
</template>

<style scoped>
.ch-wrap { position: relative; }

.ch-skeleton { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.ch-skel-cell {
  height: 38px; border-radius: 6px;
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}
@keyframes shimmer { to { background-position: -200% 0; } }

.ch-insight {
  display: flex; flex-wrap: wrap; align-items: center; gap: 20px;
  background: linear-gradient(135deg, #f0fdf4, #dcfce7);
  border: 1px solid #bbf7d0; border-radius: 12px;
  padding: 14px 20px; margin-bottom: 16px;
}
.ch-ins-item { display: flex; align-items: center; gap: 10px; font-size: 20px; }
.ch-ins-lbl { font-size: 11px; color: #6b7280; font-weight: 500; margin: 0 0 2px;
  text-transform: uppercase; letter-spacing: .05em; }
.ch-ins-val { font-size: 15px; font-weight: 700; color: #14532d; margin: 0; }
.ch-ins-sub { font-size: 11px; font-weight: 400; color: #22c55e; }
.ch-ins-div { width: 1px; height: 34px; background: #86efac; }

.ch-scroll { overflow-x: auto; border-radius: 10px; }
.ch-table { border-collapse: separate; border-spacing: 3px; min-width: 560px; width: 100%; }

.ch-th-row { font-size: 11px; font-weight: 600; color: #6b7280; text-transform: uppercase;
  letter-spacing: .04em; padding: 5px 10px; text-align: left; white-space: nowrap; }
.ch-th-sz { color: #9ca3af; }
.ch-th-per { font-size: 11px; font-weight: 600; color: #6b7280; text-transform: uppercase;
  letter-spacing: .04em; padding: 5px 4px; text-align: center; white-space: nowrap; }

.ch-lbl { font-size: 12px; font-weight: 600; color: #374151; padding: 5px 10px; white-space: nowrap; }
.ch-sz { font-size: 11px; color: #9ca3af; padding: 5px 10px; white-space: nowrap; }
.ch-cell {
  width: 68px; min-width: 68px; height: 36px;
  border-radius: 6px; text-align: center; font-size: 12px; font-weight: 600;
  cursor: default; transition: transform .12s, box-shadow .12s;
  vertical-align: middle;
}
.ch-cell:hover { transform: scale(1.1); box-shadow: 0 4px 12px rgba(0,0,0,.15); position: relative; z-index: 2; }
.ch-future { font-size: 14px; color: #cbd5e1; }

.ch-tooltip {
  position: fixed; transform: translate(-50%, -100%);
  background: #0f172a; color: #f8fafc; border-radius: 10px;
  padding: 10px 14px; font-size: 12px; pointer-events: none;
  z-index: 9999; white-space: nowrap; box-shadow: 0 8px 24px rgba(0,0,0,.35);
}
.ch-tt-title { font-weight: 700; font-size: 13px; margin: 0 0 6px; color: #86efac; }
.ch-tt-row { display: flex; justify-content: space-between; gap: 18px; margin: 3px 0; color: #cbd5e1; }
.ch-tt-cnt { font-weight: 600; color: #fff; }
.ch-tt-pct { font-weight: 700; color: #4ade80; }

.ch-legend { display: flex; align-items: center; gap: 8px; margin-top: 10px; justify-content: flex-end; }
.ch-leg-lbl { font-size: 11px; color: #9ca3af; }
.ch-leg-bar {
  width: 110px; height: 10px; border-radius: 99px;
  background: linear-gradient(to right, #ffffff, #14532d);
  border: 1px solid #e5e7eb;
}

.ch-empty { padding: 40px; text-align: center; color: #9ca3af; font-size: 14px; }
</style>
