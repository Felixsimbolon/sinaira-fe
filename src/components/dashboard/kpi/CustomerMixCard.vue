<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  newCount: number
  returningCount: number
  loading?: boolean
}>()

const total = computed(() => props.newCount + props.returningCount)
const newPct = computed(() => total.value ? Math.round((props.newCount / total.value) * 100) : 0)
const retPct = computed(() => 100 - newPct.value)

// ── SVG Donut ─────────────────────────────────────────────────────────────
const R = 36   // outer radius
const RI = 22  // inner radius (hole)
const CX = 44
const CY = 44

function polarToXY(angleDeg: number, r: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) }
}

function donutSegment(startDeg: number, endDeg: number): string {
  if (Math.abs(endDeg - startDeg) >= 360) endDeg = startDeg + 359.99
  const o1 = polarToXY(startDeg, R)
  const o2 = polarToXY(endDeg, R)
  const i1 = polarToXY(endDeg, RI)
  const i2 = polarToXY(startDeg, RI)
  const large = endDeg - startDeg > 180 ? 1 : 0
  return [
    `M ${o1.x} ${o1.y}`,
    `A ${R} ${R} 0 ${large} 1 ${o2.x} ${o2.y}`,
    `L ${i1.x} ${i1.y}`,
    `A ${RI} ${RI} 0 ${large} 0 ${i2.x} ${i2.y}`,
    'Z',
  ].join(' ')
}

const newDeg = computed(() => (props.newCount / (total.value || 1)) * 360)
const newPath = computed(() => donutSegment(0, newDeg.value))
const retPath = computed(() => donutSegment(newDeg.value, 360))
</script>

<template>
  <div class="cmx-card">
    <div v-if="loading" class="cmx-skel">
      <div class="cmx-skel-circle" />
      <div class="cmx-skel-legend" />
    </div>

    <template v-else>
      <p class="cmx-label">Customer Mix</p>

      <div class="cmx-body">
        <!-- Donut -->
        <div class="cmx-donut-wrap">
          <svg :width="CX * 2" :height="CY * 2" :viewBox="`0 0 ${CX * 2} ${CY * 2}`">
            <path v-if="total > 0" :d="newPath" fill="#22c55e" />
            <path v-if="total > 0" :d="retPath" fill="#6366f1" />
            <circle v-if="total === 0" :cx="CX" :cy="CY" :r="R" fill="#f1f5f9" />
            <!-- Center text -->
            <text :x="CX" :y="CY - 5" text-anchor="middle" class="cmx-center-num">
              {{ total }}
            </text>
            <text :x="CX" :y="CY + 12" text-anchor="middle" class="cmx-center-lbl">total</text>
          </svg>
        </div>

        <!-- Legend -->
        <div class="cmx-legend">
          <div class="cmx-leg-row">
            <span class="cmx-dot" style="background:#22c55e" />
            <div>
              <p class="cmx-leg-lbl">Baru</p>
              <p class="cmx-leg-num">{{ newCount }} <span class="cmx-leg-pct">({{ newPct }}%)</span></p>
            </div>
          </div>
          <div class="cmx-leg-row">
            <span class="cmx-dot" style="background:#6366f1" />
            <div>
              <p class="cmx-leg-lbl">Returning</p>
              <p class="cmx-leg-num">{{ returningCount }} <span class="cmx-leg-pct">({{ retPct }}%)</span></p>
            </div>
          </div>
          <p v-if="total === 0" class="cmx-empty">Belum ada data.</p>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.cmx-card {
  background: #fff; border: 1px solid #e5e7eb; border-radius: 16px;
  padding: 20px; box-shadow: 0 1px 4px rgba(0,0,0,.04);
  transition: box-shadow .2s, transform .15s;
}
.cmx-card:hover { box-shadow: 0 6px 20px rgba(0,0,0,.08); transform: translateY(-1px); }
.cmx-label {
  font-size: 11px; font-weight: 600; color: #6b7280;
  text-transform: uppercase; letter-spacing: .05em; margin: 0 0 14px;
}
.cmx-body { display: flex; align-items: center; gap: 16px; }
.cmx-donut-wrap { flex-shrink: 0; }

/* SVG text */
.cmx-center-num {
  font-size: 14px; font-weight: 700; fill: #111827;
  font-family: 'Inter', sans-serif;
}
.cmx-center-lbl {
  font-size: 9px; fill: #9ca3af;
  font-family: 'Inter', sans-serif;
}

/* Legend */
.cmx-legend { display: flex; flex-direction: column; gap: 10px; }
.cmx-leg-row { display: flex; align-items: center; gap: 8px; }
.cmx-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.cmx-leg-lbl { font-size: 11px; color: #6b7280; margin: 0; }
.cmx-leg-num { font-size: 15px; font-weight: 700; color: #111827; margin: 0; }
.cmx-leg-pct { font-size: 11px; font-weight: 400; color: #9ca3af; }
.cmx-empty { font-size: 12px; color: #9ca3af; margin: 0; }

/* Skeleton */
.cmx-skel { display: flex; align-items: center; gap: 16px; }
.cmx-skel-circle {
  width: 88px; height: 88px; border-radius: 50%;
  background: linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%);
  background-size: 200% 100%; animation: shimmer 1.4s infinite; flex-shrink: 0;
}
.cmx-skel-legend {
  flex: 1; height: 60px; border-radius: 8px;
  background: linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%);
  background-size: 200% 100%; animation: shimmer 1.4s infinite;
}
@keyframes shimmer { to { background-position: -200% 0; } }
</style>
