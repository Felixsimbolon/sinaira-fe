<script setup lang="ts">
import { computed, ref } from 'vue'
import type { KpiDelta } from '@/types/kpi'

const props = defineProps<{
  label: string
  value: string
  subtitle?: string
  delta: KpiDelta | null
  invertColor?: boolean          // true for CancellationRate, NoShowRate
  compPeriodLabel?: string       // e.g. "01 Jan – 31 Jan 2026"
  compValue?: string             // formatted comparison value
  loading?: boolean
  icon?: string
  accentColor?: string           // CSS color for icon bg
}>()

// ── Delta color logic ─────────────────────────────────────────────────────
const deltaClass = computed(() => {
  if (!props.delta) return 'delta-zero'
  const isPositive = props.delta.absolute > 0
  const isNeutral  = props.delta.absolute === 0
  if (isNeutral) return 'delta-zero'
  // Invert logic for bad metrics
  if (props.invertColor) return isPositive ? 'delta-neg' : 'delta-pos'
  return isPositive ? 'delta-pos' : 'delta-neg'
})

const deltaArrow = computed(() => {
  if (!props.delta || props.delta.absolute === 0) return '●'
  return props.delta.absolute > 0 ? '▲' : '▼'
})

const deltaText = computed(() => {
  if (!props.delta) return 'N/A'
  if (props.delta.percent === null) return `${props.delta.absolute > 0 ? '+' : ''}${props.delta.absolute.toFixed(0)}`
  const sign = props.delta.percent >= 0 ? '+' : ''
  return `${sign}${props.delta.percent.toFixed(1)}%`
})

// ── Tooltip ───────────────────────────────────────────────────────────────
const tooltipVisible = ref(false)
</script>

<template>
  <div class="kpi-card" :class="{ 'kpi-loading': loading }">
    <!-- Skeleton -->
    <template v-if="loading">
      <div class="kpi-skel-icon" />
      <div class="kpi-skel-label" />
      <div class="kpi-skel-value" />
      <div class="kpi-skel-delta" />
    </template>

    <template v-else>
      <!-- Icon -->
      <div class="kpi-icon-wrap" :style="{ background: accentColor || '#f0fdf4' }">
        <span class="kpi-icon">{{ icon || '📊' }}</span>
      </div>

      <!-- Label -->
      <p class="kpi-label">{{ label }}</p>

      <!-- Main value -->
      <p class="kpi-value">{{ value }}</p>
      <p v-if="subtitle" class="kpi-subtitle">{{ subtitle }}</p>

      <!-- Delta -->
      <div
        v-if="delta !== null || compPeriodLabel"
        class="kpi-delta-wrap"
        @mouseenter="tooltipVisible = true"
        @mouseleave="tooltipVisible = false"
      >
        <span class="kpi-delta" :class="deltaClass">
          {{ deltaArrow }} {{ deltaText }}
        </span>

        <!-- Tooltip -->
        <div v-if="tooltipVisible && compPeriodLabel" class="kpi-delta-tooltip">
          <p class="kdt-period">{{ compPeriodLabel }}</p>
          <p class="kdt-val">{{ compValue ?? '—' }}</p>
        </div>
      </div>

      <div v-else class="kpi-delta-wrap">
        <span class="kpi-delta delta-zero">● N/A</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.kpi-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  box-shadow: 0 1px 4px rgba(0,0,0,.04);
  transition: box-shadow .2s, transform .15s;
  position: relative;
  overflow: visible;
}
.kpi-card:hover { box-shadow: 0 6px 20px rgba(0,0,0,.08); transform: translateY(-1px); }

/* Icon */
.kpi-icon-wrap {
  width: 40px; height: 40px; border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
  margin-bottom: 4px;
}
.kpi-icon { font-size: 20px; line-height: 1; }

/* Text */
.kpi-label {
  font-size: 11px; font-weight: 600; color: #6b7280;
  text-transform: uppercase; letter-spacing: .05em; margin: 0;
}
.kpi-value { font-size: 28px; font-weight: 800; color: #111827; margin: 0; line-height: 1.1; }
.kpi-subtitle { font-size: 11px; color: #9ca3af; margin: 0; }

/* Delta */
.kpi-delta-wrap { position: relative; display: inline-block; }
.kpi-delta {
  font-size: 12px; font-weight: 700; cursor: default;
  display: inline-flex; align-items: center; gap: 3px;
}
.delta-pos  { color: #16a34a; }
.delta-neg  { color: #dc2626; }
.delta-zero { color: #9ca3af; }

.kpi-delta-tooltip {
  position: absolute; bottom: calc(100% + 6px); left: 0;
  background: #1e293b; color: #f1f5f9; border-radius: 8px;
  padding: 8px 12px; font-size: 11px; white-space: nowrap; z-index: 50;
  box-shadow: 0 4px 16px rgba(0,0,0,.25);
  pointer-events: none;
}
.kdt-period { color: #94a3b8; margin: 0 0 3px; font-size: 10px; }
.kdt-val { font-weight: 700; color: #fff; margin: 0; font-size: 12px; }

/* Skeleton */
.kpi-loading { pointer-events: none; }
.kpi-skel-icon, .kpi-skel-label, .kpi-skel-value, .kpi-skel-delta {
  border-radius: 6px;
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}
.kpi-skel-icon  { width: 40px; height: 40px; border-radius: 10px; margin-bottom: 4px; }
.kpi-skel-label { width: 70%; height: 12px; }
.kpi-skel-value { width: 55%; height: 32px; }
.kpi-skel-delta { width: 45%; height: 14px; }
@keyframes shimmer { to { background-position: -200% 0; } }
</style>
