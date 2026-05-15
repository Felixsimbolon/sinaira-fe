<script setup lang="ts">
import { useRouter } from 'vue-router'
import type { PromoImpactItem } from '@/types/loyalty'

const props = defineProps<{
  data: PromoImpactItem[]
  loading: boolean
}>()

const router = useRouter()

function formatPeriod(item: PromoImpactItem): string {
  const s = new Date(item.periode.startDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  const e = new Date(item.periode.endDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  return `${s} – ${e}`
}

function liftClass(lift: number | null): string {
  if (lift === null) return 'lift-null'
  return lift >= 0 ? 'lift-pos' : 'lift-neg'
}

function liftLabel(lift: number | null): string {
  if (lift === null) return '—'
  return (lift >= 0 ? '+' : '') + lift.toFixed(1) + '%'
}

function openPromo(item: PromoImpactItem) {
  router.push({ name: 'admin-promos-detail', params: { id: item.promoId } })
}
</script>

<template>
  <div class="pe-wrap">
    <!-- Loading -->
    <div v-if="loading" class="pe-skeleton">
      <div v-for="i in 4" :key="i" class="pe-skel-row" />
    </div>

    <!-- Table -->
    <div v-else-if="data.length" class="pe-table-wrap">
      <table class="pe-table">
        <thead>
          <tr>
            <th>Promo Title</th>
            <th>Periode</th>
            <th class="num-col">Baseline Rate</th>
            <th class="num-col">During-Promo Rate</th>
            <th class="num-col">Lift %</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in data"
            :key="item.promoId"
            class="pe-row"
            @click="openPromo(item)"
            title="Klik untuk buka detail promo"
          >
            <td class="pe-title">
              <span class="pe-title-text">{{ item.title }}</span>
              <span class="pe-ext-icon">↗</span>
            </td>
            <td class="pe-periode">{{ formatPeriod(item) }}</td>
            <td class="num-col pe-rate">{{ item.baselineRepeatRate.toFixed(1) }}%</td>
            <td class="num-col pe-rate">{{ item.duringPromoRepeatRate.toFixed(1) }}%</td>
            <td class="num-col">
              <span class="lift-badge" :class="liftClass(item.lift)">
                {{ liftLabel(item.lift) }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="pe-empty">Tidak ada data promo untuk periode ini.</div>
  </div>
</template>

<style scoped>
.pe-wrap { }

/* Skeleton */
.pe-skeleton { display: flex; flex-direction: column; gap: 8px; }
.pe-skel-row {
  height: 44px; border-radius: 8px;
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%; animation: shimmer 1.4s infinite;
}
@keyframes shimmer { to { background-position: -200% 0; } }

/* Table */
.pe-table-wrap { border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden; }
.pe-table { width: 100%; border-collapse: collapse; }

.pe-table thead th {
  background: #f9fafb; font-size: 11px; font-weight: 600; color: #6b7280;
  text-transform: uppercase; letter-spacing: .04em;
  padding: 10px 16px; text-align: left; border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
}
.num-col { text-align: right; }

.pe-row {
  border-bottom: 1px solid #f3f4f6; cursor: pointer;
  transition: background .12s;
}
.pe-row:last-child { border-bottom: none; }
.pe-row:hover { background: #f0fdf4; }
.pe-row td { padding: 11px 16px; vertical-align: middle; }

.pe-title { }
.pe-title-text { font-size: 13px; font-weight: 600; color: #111827; }
.pe-ext-icon {
  display: inline-block; margin-left: 6px; font-size: 11px; color: #9ca3af;
  opacity: 0; transition: opacity .15s;
}
.pe-row:hover .pe-ext-icon { opacity: 1; color: #16a34a; }
.pe-periode { font-size: 12px; color: #6b7280; white-space: nowrap; }
.pe-rate { font-size: 13px; color: #374151; font-weight: 500; }

/* Lift badge */
.lift-badge {
  display: inline-block; padding: 3px 10px; border-radius: 99px;
  font-size: 12px; font-weight: 700;
}
.lift-pos { background: #dcfce7; color: #15803d; }
.lift-neg { background: #fee2e2; color: #b91c1c; }
.lift-null { background: #f1f5f9; color: #9ca3af; }

.pe-empty { text-align: center; padding: 40px; color: #9ca3af; font-size: 14px; }
</style>
