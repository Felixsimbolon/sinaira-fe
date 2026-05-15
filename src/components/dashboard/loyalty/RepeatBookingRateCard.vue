<script setup lang="ts">
import { computed } from 'vue'
import type { RepeatRateKPI, RepeatRateTrendPoint } from '@/types/loyalty'

const props = defineProps<{
  data: RepeatRateKPI | null
  loading: boolean
}>()

// ── Delta color logic: positive = good (green), negative = red ────────────
const deltaClass = computed(() => {
  if (!props.data) return ''
  return props.data.delta >= 0 ? 'delta-pos' : 'delta-neg'
})
const deltaIcon = computed(() => {
  if (!props.data) return ''
  return props.data.delta >= 0 ? '▲' : '▼'
})
const deltaLabel = computed(() => {
  if (!props.data) return ''
  const abs = Math.abs(props.data.delta).toFixed(1)
  return `${deltaIcon.value} ${abs}pp vs periode sebelumnya`
})

// ── Sparkline SVG ─────────────────────────────────────────────────────────
const SPARK_W = 200
const SPARK_H = 48

const sparkPath = computed(() => {
  const trend = props.data?.trend
  if (!trend || trend.length < 2) return ''
  const rates = trend.map(t => t.rate)
  const min = Math.min(...rates)
  const max = Math.max(...rates)
  const range = max - min || 1
  const pts = rates.map((r, i) => {
    const x = (i / (rates.length - 1)) * SPARK_W
    const y = SPARK_H - ((r - min) / range) * (SPARK_H - 6) - 3
    return `${x},${y}`
  })
  return 'M' + pts.join('L')
})

const sparkDots = computed<{ x: number; y: number; rate: number; month: string }[]>(() => {
  const trend = props.data?.trend
  if (!trend || trend.length < 2) return []
  const rates = trend.map(t => t.rate)
  const min = Math.min(...rates)
  const max = Math.max(...rates)
  const range = max - min || 1
  return trend.map((t, i) => ({
    x: (i / (rates.length - 1)) * SPARK_W,
    y: SPARK_H - ((t.rate - min) / range) * (SPARK_H - 6) - 3,
    rate: t.rate,
    month: t.month,
  }))
})

const sparkFill = computed(() => {
  if (!sparkPath.value) return ''
  return sparkPath.value + `L${SPARK_W},${SPARK_H} L0,${SPARK_H} Z`
})

function formatMonth(yyyymm: string): string {
  const [y, m] = yyyymm.split('-').map(Number)
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${MONTHS[m - 1]} ${String(y).slice(2)}`
}
</script>

<template>
  <div class="rbr-card">
    <!-- Loading skeleton -->
    <div v-if="loading" class="rbr-skel">
      <div class="rbr-skel-top" />
      <div class="rbr-skel-spark" />
    </div>

    <template v-else-if="data">
      <div class="rbr-header">
        <div>
          <p class="rbr-label">Repeat Booking Rate</p>
          <div class="rbr-value-row">
            <span class="rbr-value">{{ data.currentRate.toFixed(1) }}%</span>
            <span class="rbr-delta" :class="deltaClass">{{ deltaLabel }}</span>
          </div>
          <p class="rbr-prev">Periode sebelumnya: {{ data.previousRate.toFixed(1) }}%</p>
        </div>
        <div class="rbr-icon-wrap">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10S2 17.523 2 12z"/>
            <path d="M12 6v6l4 2"/>
          </svg>
        </div>
      </div>

      <!-- Sparkline -->
      <div class="rbr-spark-wrap">
        <p class="rbr-spark-title">6-Month Trend</p>
        <svg
          :width="SPARK_W"
          :height="SPARK_H"
          class="rbr-svg"
          :viewBox="`0 0 ${SPARK_W} ${SPARK_H}`"
          overflow="visible"
        >
          <defs>
            <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#22c55e" stop-opacity="0.25"/>
              <stop offset="100%" stop-color="#22c55e" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <!-- Fill area -->
          <path v-if="sparkFill" :d="sparkFill" fill="url(#sparkGrad)" />
          <!-- Line -->
          <path v-if="sparkPath" :d="sparkPath"
            fill="none" stroke="#22c55e" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round" />
          <!-- Dots -->
          <g v-for="dot in sparkDots" :key="dot.month">
            <circle :cx="dot.x" :cy="dot.y" r="3.5" fill="#22c55e" stroke="#fff" stroke-width="1.5" />
            <title>{{ formatMonth(dot.month) }}: {{ dot.rate.toFixed(1) }}%</title>
          </g>
        </svg>
        <!-- Month labels -->
        <div class="rbr-months">
          <span v-for="dot in sparkDots" :key="dot.month" class="rbr-month-lbl">
            {{ formatMonth(dot.month) }}
          </span>
        </div>
      </div>
    </template>

    <div v-else class="rbr-empty">Data tidak tersedia.</div>
  </div>
</template>

<style scoped>
.rbr-card {
  background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
  border: 1px solid #86efac; border-radius: 16px; padding: 20px 24px;
  display: flex; flex-direction: column; gap: 16px;
  box-shadow: 0 2px 12px rgba(34, 197, 94, .12);
}

/* Skeleton */
.rbr-skel { display: flex; flex-direction: column; gap: 12px; }
.rbr-skel-top {
  height: 64px; border-radius: 8px;
  background: linear-gradient(90deg, #bbf7d0 25%, #86efac 50%, #bbf7d0 75%);
  background-size: 200% 100%; animation: shimmer 1.4s infinite;
}
.rbr-skel-spark {
  height: 56px; border-radius: 8px;
  background: linear-gradient(90deg, #dcfce7 25%, #bbf7d0 50%, #dcfce7 75%);
  background-size: 200% 100%; animation: shimmer 1.4s infinite;
}
@keyframes shimmer { to { background-position: -200% 0; } }

/* Header */
.rbr-header { display: flex; justify-content: space-between; align-items: flex-start; }
.rbr-label {
  font-size: 12px; font-weight: 600; color: #15803d;
  text-transform: uppercase; letter-spacing: .05em; margin: 0 0 4px;
}
.rbr-value-row { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.rbr-value { font-size: 36px; font-weight: 800; color: #14532d; line-height: 1; }
.rbr-delta {
  font-size: 12px; font-weight: 700; padding: 3px 9px;
  border-radius: 99px; display: inline-flex; align-items: center; gap: 3px;
}
.delta-pos { background: #dcfce7; color: #15803d; }
.delta-neg { background: #fee2e2; color: #b91c1c; }
.rbr-prev { font-size: 12px; color: #6b7280; margin: 6px 0 0; }
.rbr-icon-wrap { color: #86efac; opacity: .7; }

/* Sparkline */
.rbr-spark-wrap { }
.rbr-spark-title { font-size: 11px; font-weight: 500; color: #15803d; margin: 0 0 6px;
  text-transform: uppercase; letter-spacing: .04em; }
.rbr-svg { display: block; width: 100%; height: auto; overflow: visible; }
.rbr-months {
  display: flex; justify-content: space-between; margin-top: 4px;
}
.rbr-month-lbl { font-size: 10px; color: #6b7280; font-weight: 500; }

.rbr-empty { text-align: center; padding: 24px; color: #9ca3af; font-size: 13px; }
</style>
