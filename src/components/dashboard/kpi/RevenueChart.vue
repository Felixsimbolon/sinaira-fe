<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import type { SeriesPoint, PromoAnnotation } from '@/types/kpi'

const props = defineProps<{
  series: SeriesPoint[]
  compSeries?: SeriesPoint[]
  compPeriod?: { startDate: string; endDate: string }
  mainPeriod?: { startDate: string; endDate: string }
  promoAnnotations?: PromoAnnotation[]
  metricKey: 'revenue' | 'count'
  groupBy?: string
  loading?: boolean
  showComparison?: boolean
}>()

// ── Layout constants ──────────────────────────────────────────────────────
const PAD_L = 72, PAD_R = 24, PAD_T = 16, PAD_B = 48
const svgRef = ref<SVGSVGElement | null>(null)
const svgW = ref(700)
const svgH = 280

function updateWidth() {
  if (svgRef.value) svgW.value = svgRef.value.clientWidth || 700
}
let ro: ResizeObserver | null = null
onMounted(() => {
  updateWidth()
  ro = new ResizeObserver(updateWidth)
  if (svgRef.value) ro.observe(svgRef.value)
})
onUnmounted(() => ro?.disconnect())

// ── Plot area ─────────────────────────────────────────────────────────────
const plotW = computed(() => svgW.value - PAD_L - PAD_R)
const plotH = computed(() => svgH - PAD_T - PAD_B)

// ── Derive values ─────────────────────────────────────────────────────────
function getValue(p: SeriesPoint): number {
  return props.metricKey === 'revenue' ? (p.revenue ?? 0) : (p.count ?? 0)
}

const mainValues  = computed(() => props.series.map(getValue))
const compValues  = computed(() => (props.compSeries ?? []).map(getValue))

const allValues = computed(() => [
  ...mainValues.value,
  ...(props.showComparison ? compValues.value : []),
])

const minVal = computed(() => Math.min(0, ...allValues.value))
const maxVal = computed(() => Math.max(1, ...allValues.value))

function toX(i: number, len: number): number {
  if (len <= 1) return PAD_L + plotW.value / 2
  return PAD_L + (i / (len - 1)) * plotW.value
}
function toY(v: number): number {
  return PAD_T + plotH.value - ((v - minVal.value) / (maxVal.value - minVal.value)) * plotH.value
}

// ── SVG paths ─────────────────────────────────────────────────────────────
function buildPath(values: number[], len: number): string {
  return values
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i, len)} ${toY(v)}`)
    .join(' ')
}

const mainPath = computed(() => buildPath(mainValues.value, mainValues.value.length))
const compPath = computed(() => buildPath(compValues.value, compValues.value.length))

function buildFill(values: number[], len: number): string {
  if (!values.length) return ''
  const path = buildPath(values, len)
  const lastX = toX(len - 1, len)
  return `${path} L ${lastX} ${PAD_T + plotH.value} L ${PAD_L} ${PAD_T + plotH.value} Z`
}

// ── Y-axis labels ─────────────────────────────────────────────────────────
const yLabels = computed(() => {
  const steps = 5
  return Array.from({ length: steps + 1 }, (_, i) => {
    const v = minVal.value + ((maxVal.value - minVal.value) * i) / steps
    return { y: toY(v), label: formatYLabel(v) }
  })
})

function formatYLabel(v: number): string {
  if (props.metricKey === 'revenue') {
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`
    if (v >= 1_000)     return `${(v / 1_000).toFixed(0)}K`
    return v.toFixed(0)
  }
  return v.toFixed(0)
}

// ── X-axis labels (sampled) ───────────────────────────────────────────────
const xLabels = computed(() => {
  const n = props.series.length
  if (!n) return []
  const step = Math.max(1, Math.ceil(n / 7))
  return props.series
    .map((p, i) => ({ i, label: formatXLabel(p.periode), x: toX(i, n) }))
    .filter((_, i) => i % step === 0 || i === n - 1)
})

function formatXLabel(iso: string): string {
  const d = new Date(iso)
  if (props.groupBy === 'month') return d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

// ── Period labels ─────────────────────────────────────────────────────────
function periodLabel(p?: { startDate: string; endDate: string }): string {
  if (!p) return ''
  const fmt = (s: string) => new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  return `${fmt(p.startDate)} – ${fmt(p.endDate)}`
}

// ── Tooltip ───────────────────────────────────────────────────────────────
const tooltip = ref<{
  visible: boolean; x: number; y: number
  idx: number; mainVal: number; compVal?: number
} | null>(null)

function onMouseMove(e: MouseEvent) {
  if (!svgRef.value || !props.series.length) return
  const rect = svgRef.value.getBoundingClientRect()
  const mx = e.clientX - rect.left
  const n = props.series.length
  // Find closest index
  let best = 0, bestDist = Infinity
  for (let i = 0; i < n; i++) {
    const dist = Math.abs(toX(i, n) - mx)
    if (dist < bestDist) { bestDist = dist; best = i }
  }
  const x = toX(best, n)
  const y = toY(mainValues.value[best])
  tooltip.value = {
    visible: true, x, y, idx: best,
    mainVal: mainValues.value[best],
    compVal: props.showComparison ? compValues.value[best] : undefined,
  }
}
function onMouseLeave() { tooltip.value = null }

// ── Format tooltip value ──────────────────────────────────────────────────
function fmtVal(v: number): string {
  if (props.metricKey === 'revenue') return `Rp ${v.toLocaleString('id-ID')}`
  return `${v} booking`
}
</script>

<template>
  <div class="rc-wrap">
    <!-- Loading -->
    <div v-if="loading" class="rc-skel" />

    <template v-else>
      <!-- Legend -->
      <div class="rc-legend">
        <span class="rc-leg-item main">
          <span class="rc-leg-line solid" />
          {{ mainPeriod ? periodLabel(mainPeriod) : 'Periode Aktif' }}
        </span>
        <span v-if="showComparison && compPeriod" class="rc-leg-item comp">
          <span class="rc-leg-line dashed" />
          {{ periodLabel(compPeriod) }}
        </span>
      </div>

      <!-- SVG chart -->
      <svg
        ref="svgRef"
        class="rc-svg"
        :height="svgH"
        @mousemove="onMouseMove"
        @mouseleave="onMouseLeave"
      >
        <defs>
          <linearGradient id="mainGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#22c55e" stop-opacity="0.18"/>
            <stop offset="100%" stop-color="#22c55e" stop-opacity="0"/>
          </linearGradient>
        </defs>

        <!-- Y grid lines -->
        <g class="rc-grid">
          <line
            v-for="lbl in yLabels" :key="lbl.y"
            :x1="PAD_L" :y1="lbl.y" :x2="svgW - PAD_R" :y2="lbl.y"
            stroke="#f3f4f6" stroke-width="1"
          />
        </g>

        <!-- Y axis labels -->
        <g class="rc-y-labels">
          <text
            v-for="lbl in yLabels" :key="lbl.y"
            :x="PAD_L - 8" :y="lbl.y + 4"
            text-anchor="end" class="rc-axis-lbl"
          >{{ lbl.label }}</text>
        </g>

        <!-- Promo annotations -->
        <g v-if="promoAnnotations">
          <line
            v-for="promo in promoAnnotations" :key="promo.promoId"
            :x1="PAD_L" :y1="PAD_T"
            :x2="PAD_L" :y2="PAD_T + plotH"
            stroke="#f59e0b" stroke-width="1" stroke-dasharray="4 3" opacity="0.7"
          />
        </g>

        <!-- Fill area -->
        <path v-if="mainValues.length" :d="buildFill(mainValues, mainValues.length)"
          fill="url(#mainGrad)" />

        <!-- Comparison line (dashed) -->
        <path
          v-if="showComparison && compPath"
          :d="compPath"
          fill="none" stroke="#6366f1" stroke-width="1.5"
          stroke-dasharray="6 4" stroke-linecap="round" stroke-linejoin="round"
          opacity="0.7"
        />

        <!-- Main line (solid) -->
        <path v-if="mainPath" :d="mainPath"
          fill="none" stroke="#22c55e" stroke-width="2.5"
          stroke-linecap="round" stroke-linejoin="round" />

        <!-- Hover crosshair -->
        <g v-if="tooltip?.visible">
          <line
            :x1="tooltip.x" :y1="PAD_T"
            :x2="tooltip.x" :y2="PAD_T + plotH"
            stroke="#9ca3af" stroke-width="1" stroke-dasharray="4 3"
          />
          <circle :cx="tooltip.x" :cy="tooltip.y" r="5"
            fill="#22c55e" stroke="#fff" stroke-width="2" />
        </g>

        <!-- X axis labels -->
        <g class="rc-x-labels">
          <text
            v-for="xl in xLabels" :key="xl.i"
            :x="xl.x" :y="PAD_T + plotH + 20"
            text-anchor="middle" class="rc-axis-lbl"
          >{{ xl.label }}</text>
        </g>

        <!-- Invisible hover rect -->
        <rect
          :x="PAD_L" :y="PAD_T"
          :width="plotW" :height="plotH"
          fill="transparent"
        />
      </svg>

      <!-- Tooltip popup -->
      <Teleport to="body">
        <div
          v-if="tooltip?.visible"
          class="rc-tooltip"
          :style="{
            left: (svgRef?.getBoundingClientRect().left ?? 0) + tooltip.x + 'px',
            top:  (svgRef?.getBoundingClientRect().top  ?? 0) + tooltip.y - 12 + 'px',
          }"
        >
          <p class="rc-tt-date">{{ formatXLabel(series[tooltip.idx]?.periode ?? '') }}</p>
          <div class="rc-tt-row">
            <span class="rc-tt-dot solid-dot" />
            <span>{{ fmtVal(tooltip.mainVal) }}</span>
          </div>
          <div v-if="tooltip.compVal !== undefined" class="rc-tt-row">
            <span class="rc-tt-dot dash-dot" />
            <span>{{ fmtVal(tooltip.compVal) }}</span>
          </div>
          <div v-if="tooltip.compVal !== undefined" class="rc-tt-delta">
            Δ {{ fmtVal(tooltip.mainVal - tooltip.compVal) }}
          </div>
        </div>
      </Teleport>

      <!-- Empty -->
      <div v-if="!series.length" class="rc-empty">Tidak ada data untuk periode ini.</div>
    </template>
  </div>
</template>

<style scoped>
.rc-wrap { position: relative; }

.rc-skel {
  height: 280px; border-radius: 12px;
  background: linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%);
  background-size: 200% 100%; animation: shimmer 1.4s infinite;
}
@keyframes shimmer { to { background-position: -200% 0; } }

/* Legend */
.rc-legend { display: flex; gap: 20px; margin-bottom: 10px; flex-wrap: wrap; }
.rc-leg-item { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #374151; }
.rc-leg-line {
  display: inline-block; width: 28px; height: 2.5px; border-radius: 99px;
}
.solid  { background: #22c55e; }
.dashed {
  background: repeating-linear-gradient(
    to right, #6366f1 0px, #6366f1 6px, transparent 6px, transparent 10px
  );
  height: 2px;
}
.rc-leg-item.comp { color: #6366f1; }

/* SVG */
.rc-svg { display: block; width: 100%; overflow: visible; }
.rc-axis-lbl { font-size: 11px; fill: #9ca3af; font-family: 'Inter', sans-serif; }

/* Tooltip */
.rc-tooltip {
  position: fixed; transform: translate(-50%, -100%);
  background: #1e293b; color: #f1f5f9; border-radius: 10px;
  padding: 10px 14px; font-size: 12px; pointer-events: none;
  z-index: 9999; white-space: nowrap; box-shadow: 0 8px 24px rgba(0,0,0,.3);
}
.rc-tt-date { font-weight: 700; color: #94a3b8; margin: 0 0 5px; font-size: 11px; }
.rc-tt-row { display: flex; align-items: center; gap: 7px; margin: 3px 0; }
.rc-tt-dot { width: 8px; height: 8px; border-radius: 50%; }
.solid-dot { background: #22c55e; }
.dash-dot  { background: #6366f1; }
.rc-tt-delta { font-weight: 700; color: #fbbf24; margin-top: 5px; font-size: 11px; }

.rc-empty { text-align: center; padding: 60px 0; color: #9ca3af; font-size: 14px; }
</style>
