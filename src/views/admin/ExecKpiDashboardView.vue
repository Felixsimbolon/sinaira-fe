<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import GlobalDateFilter from '@/components/dashboard/GlobalDateFilter.vue'
import KpiCard from '@/components/dashboard/kpi/KpiCard.vue'
import CustomerMixCard from '@/components/dashboard/kpi/CustomerMixCard.vue'
import RevenueChart from '@/components/dashboard/kpi/RevenueChart.vue'
import { getKpiSummary, getKpiSeries } from '@/api/kpi'
import { computeDelta, formatIDR } from '@/types/kpi'
import type { KpiSummaryResponse, KpiSeriesResponse } from '@/types/kpi'

// ── Filter state ──────────────────────────────────────────────────────────
interface FilterPayload {
  datePreset: string
  startDate: string
  endDate: string
  comparisonMode: string
}

const filter = ref<FilterPayload | null>(null)
const compareWith = ref<'previous_period' | 'previous_year' | null>(null)
const showComparison = ref(false)
const metricKey = ref<'revenue' | 'count'>('revenue')
const groupBy = ref<'day' | 'week' | 'month'>('day')

// ── Data state ────────────────────────────────────────────────────────────
const summary = ref<KpiSummaryResponse | null>(null)
const series  = ref<KpiSeriesResponse | null>(null)

const loading = reactive({ summary: false, series: false })
const errors  = reactive({ summary: '', series: '' })

// ── Fetch helpers ─────────────────────────────────────────────────────────
async function fetchSummary(f: FilterPayload) {
  loading.summary = true
  errors.summary = ''
  try {
    const res = await getKpiSummary({
      startDate: f.startDate,
      endDate: f.endDate,
      compareWith: compareWith.value ?? undefined,
    })
    summary.value = res.data
  } catch {
    errors.summary = 'Gagal memuat KPI summary.'
  } finally {
    loading.summary = false
  }
}

async function fetchSeries(f: FilterPayload) {
  loading.series = true
  errors.series = ''
  try {
    const res = await getKpiSeries({
      startDate: f.startDate,
      endDate: f.endDate,
      groupBy: groupBy.value,
      compareWith: compareWith.value ?? undefined,
    })
    series.value = res.data
  } catch {
    errors.series = 'Gagal memuat data chart.'
  } finally {
    loading.series = false
  }
}

function fetchAll(f: FilterPayload) {
  fetchSummary(f)
  fetchSeries(f)
}

// ── Filter change handler ─────────────────────────────────────────────────
function onFilterChange(payload: FilterPayload) {
  filter.value = payload
  fetchAll(payload)
}

function onCompareChange() {
  if (filter.value) fetchAll(filter.value)
}

function onGroupByChange() {
  if (filter.value) fetchSeries(filter.value)
}

// ── Computed KPI values ───────────────────────────────────────────────────
const cur  = computed(() => summary.value?.current ?? null)
const comp = computed(() => summary.value?.comparison ?? null)

const compPeriodLabel = computed(() => {
  if (!comp.value) return undefined
  const fmt = (s: string) => new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  return `${fmt(comp.value.period.startDate)} – ${fmt(comp.value.period.endDate)}`
})

// Revenue
const revenueDelta = computed(() =>
  cur.value && comp.value ? computeDelta(cur.value.totalRevenue, comp.value.totalRevenue) : null
)
// Total bookings
const bookingDelta = computed(() =>
  cur.value && comp.value ? computeDelta(cur.value.totalBookings, comp.value.totalBookings) : null
)
// Cancellation rate (inverted)
const cancelDelta = computed(() =>
  cur.value && comp.value ? computeDelta(cur.value.cancellationRate, comp.value.cancellationRate) : null
)
// No-show rate (inverted)
const noShowDelta = computed(() =>
  cur.value && comp.value ? computeDelta(cur.value.noShowRate, comp.value.noShowRate) : null
)
// ABV
const abvDelta = computed(() => {
  if (!cur.value || !comp.value) return null
  if (cur.value.averageBookingValue === null || comp.value.averageBookingValue === null) return null
  return computeDelta(cur.value.averageBookingValue, comp.value.averageBookingValue)
})

// ── Init with last-30-days ────────────────────────────────────────────────
function padDate(n: number) { return String(n).padStart(2, '0') }
function dateStr(d: Date) {
  return `${d.getFullYear()}-${padDate(d.getMonth()+1)}-${padDate(d.getDate())}`
}

onMounted(() => {
  const today = new Date()
  const start = new Date(Date.now() - 29 * 86400000)
  const defaultFilter: FilterPayload = {
    datePreset: 'last_30_days',
    startDate: dateStr(start),
    endDate: dateStr(today),
    comparisonMode: 'none',
  }
  filter.value = defaultFilter
  fetchAll(defaultFilter)
})
</script>

<template>
  <div class="ed-page">
    <!-- ── Page header ──────────────────────────────────────────────── -->
    <div class="ed-header">
      <div>
        <h1 class="ed-title">Executive KPI Dashboard</h1>
        <p class="ed-subtitle">Performa bisnis ringkas dengan perbandingan periode.</p>
      </div>
      <div class="ed-badge">Dashboard 2</div>
    </div>

    <!-- ── Global date filter ───────────────────────────────────────── -->
    <GlobalDateFilter @change="onFilterChange" />

    <!-- ── Comparison + view controls ──────────────────────────────── -->
    <div class="ed-controls">
      <!-- Compare to -->
      <div class="ed-ctrl-group">
        <label class="ed-ctrl-label">Compare to</label>
        <div class="ed-seg">
          <button
            class="ed-seg-btn"
            :class="compareWith === null ? 'active' : ''"
            @click="compareWith = null; showComparison = false; onCompareChange()"
          >None</button>
          <button
            class="ed-seg-btn"
            :class="compareWith === 'previous_period' ? 'active' : ''"
            @click="compareWith = 'previous_period'; showComparison = true; onCompareChange()"
          >Previous Period</button>
          <button
            class="ed-seg-btn"
            :class="compareWith === 'previous_year' ? 'active' : ''"
            @click="compareWith = 'previous_year'; showComparison = true; onCompareChange()"
          >Previous Year</button>
        </div>
      </div>

      <!-- Chart metric -->
      <div class="ed-ctrl-group">
        <label class="ed-ctrl-label">Metric</label>
        <div class="ed-seg">
          <button class="ed-seg-btn" :class="metricKey === 'revenue' ? 'active' : ''"
            @click="metricKey = 'revenue'">Revenue</button>
          <button class="ed-seg-btn" :class="metricKey === 'count' ? 'active' : ''"
            @click="metricKey = 'count'">Bookings</button>
        </div>
      </div>

      <!-- Group by -->
      <div class="ed-ctrl-group">
        <label class="ed-ctrl-label">Group by</label>
        <div class="ed-seg">
          <button class="ed-seg-btn" :class="groupBy === 'day' ? 'active' : ''"
            @click="groupBy = 'day'; onGroupByChange()">Day</button>
          <button class="ed-seg-btn" :class="groupBy === 'week' ? 'active' : ''"
            @click="groupBy = 'week'; onGroupByChange()">Week</button>
          <button class="ed-seg-btn" :class="groupBy === 'month' ? 'active' : ''"
            @click="groupBy = 'month'; onGroupByChange()">Month</button>
        </div>
      </div>

      <!-- Show comparison toggle -->
      <div v-if="compareWith" class="ed-ctrl-group">
        <label class="ed-ctrl-label">Show comparison</label>
        <button
          class="ed-toggle"
          :class="showComparison ? 'on' : ''"
          @click="showComparison = !showComparison"
        >
          <span class="ed-toggle-knob" />
        </button>
      </div>
    </div>

    <!-- ── Error banners ────────────────────────────────────────────── -->
    <p v-if="errors.summary" class="ed-error">{{ errors.summary }}</p>

    <!-- ── KPI Cards grid ───────────────────────────────────────────── -->
    <section class="ed-cards">
      <!-- 1. Total Revenue -->
      <KpiCard
        label="Total Revenue"
        :value="cur ? formatIDR(cur.totalRevenue) : '—'"
        icon="💰" accent-color="#f0fdf4"
        :delta="revenueDelta"
        :comp-period-label="compPeriodLabel"
        :comp-value="comp ? formatIDR(comp.totalRevenue) : undefined"
        :loading="loading.summary"
      />

      <!-- 2. Total Bookings -->
      <KpiCard
        label="Total Bookings"
        :value="cur ? String(cur.totalBookings) : '—'"
        :subtitle="cur ? `${cur.completedBookings} selesai · ${cur.cancelledBookings} batal` : ''"
        icon="📅" accent-color="#eff6ff"
        :delta="bookingDelta"
        :comp-period-label="compPeriodLabel"
        :comp-value="comp ? String(comp.totalBookings) : undefined"
        :loading="loading.summary"
      />

      <!-- 3. Cancellation Rate (inverted) -->
      <KpiCard
        label="Cancellation Rate"
        :value="cur ? `${cur.cancellationRate}%` : '—'"
        icon="❌" accent-color="#fff7ed"
        :delta="cancelDelta"
        :invert-color="true"
        :comp-period-label="compPeriodLabel"
        :comp-value="comp ? `${comp.cancellationRate}%` : undefined"
        :loading="loading.summary"
      />

      <!-- 4. No-Show Rate (inverted) -->
      <KpiCard
        label="No-Show Rate"
        :value="cur ? `${cur.noShowRate}%` : '—'"
        icon="🚫" accent-color="#fff1f2"
        :delta="noShowDelta"
        :invert-color="true"
        :comp-period-label="compPeriodLabel"
        :comp-value="comp ? `${comp.noShowRate}%` : undefined"
        :loading="loading.summary"
      />

      <!-- 5. Average Booking Value -->
      <KpiCard
        label="Avg Booking Value"
        :value="cur ? (cur.averageBookingValue !== null ? formatIDR(cur.averageBookingValue) : 'Rp -') : '—'"
        :subtitle="cur && cur.averageBookingValue === null ? 'Belum ada booking selesai' : ''"
        icon="💳" accent-color="#faf5ff"
        :delta="abvDelta"
        :comp-period-label="compPeriodLabel"
        :comp-value="comp ? (comp.averageBookingValue !== null ? formatIDR(comp.averageBookingValue) : 'Rp -') : undefined"
        :loading="loading.summary"
      />

      <!-- 6. Customer Mix -->
      <CustomerMixCard
        :new-count="cur?.customerMix?.new ?? 0"
        :returning-count="cur?.customerMix?.returning ?? 0"
        :loading="loading.summary"
      />
    </section>

    <!-- ── Chart section ────────────────────────────────────────────── -->
    <section class="ed-section">
      <div class="ed-section-header">
        <span class="ed-sec-icon">📈</span>
        <h2 class="ed-section-title">
          {{ metricKey === 'revenue' ? 'Revenue Trend' : 'Booking Count Trend' }}
        </h2>
        <span class="ed-sec-badge">Total View</span>
      </div>
      <p v-if="errors.series" class="ed-error">{{ errors.series }}</p>
      <div class="ed-card">
        <RevenueChart
          :series="metricKey === 'revenue' ? (series?.revenueSeries ?? []) : (series?.bookingCountSeries ?? [])"
          :comp-series="showComparison
            ? (metricKey === 'revenue'
                ? (series?.comparisonSeries?.revenueSeries ?? [])
                : (series?.comparisonSeries?.bookingCountSeries ?? []))
            : undefined"
          :comp-period="series?.comparisonSeries?.period"
          :main-period="series?.period"
          :promo-annotations="series?.promoAnnotations"
          :metric-key="metricKey"
          :group-by="groupBy"
          :show-comparison="showComparison"
          :loading="loading.series"
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

.ed-page {
  font-family: 'Inter', sans-serif;
  padding: 32px 28px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 1280px;
  margin: 0 auto;
}

/* Header */
.ed-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.ed-title  { font-size: 26px; font-weight: 800; color: #111827; margin: 0 0 4px; letter-spacing: -.02em; }
.ed-subtitle { font-size: 14px; color: #6b7280; margin: 0; }
.ed-badge {
  background: linear-gradient(135deg, #6366f1, #4f46e5);
  color: #fff; font-size: 11px; font-weight: 700;
  padding: 5px 14px; border-radius: 99px;
  letter-spacing: .05em; text-transform: uppercase;
  white-space: nowrap; box-shadow: 0 2px 8px rgba(99,102,241,.3);
}

/* Controls row */
.ed-controls {
  display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-end;
  background: #fff; border: 1px solid #e5e7eb; border-radius: 14px;
  padding: 16px 20px;
}
.ed-ctrl-group { display: flex; flex-direction: column; gap: 6px; }
.ed-ctrl-label { font-size: 11px; font-weight: 600; color: #6b7280; text-transform: uppercase; letter-spacing: .04em; }
.ed-seg { display: flex; border-radius: 8px; border: 1px solid #e5e7eb; overflow: hidden; }
.ed-seg-btn {
  padding: 6px 14px; font-size: 12px; font-weight: 500; color: #6b7280;
  background: #fff; border: none; cursor: pointer; transition: background .12s, color .12s;
}
.ed-seg-btn:hover { background: #f9fafb; }
.ed-seg-btn.active { background: #111827; color: #fff; }

/* Toggle */
.ed-toggle {
  position: relative; width: 44px; height: 24px; border-radius: 99px;
  background: #e5e7eb; border: none; cursor: pointer; transition: background .2s; padding: 0;
}
.ed-toggle.on { background: #22c55e; }
.ed-toggle-knob {
  position: absolute; top: 3px; left: 3px;
  width: 18px; height: 18px; border-radius: 50%; background: #fff;
  transition: left .2s; box-shadow: 0 1px 3px rgba(0,0,0,.2);
}
.ed-toggle.on .ed-toggle-knob { left: 23px; }

/* KPI grid */
.ed-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}

/* Chart section */
.ed-section { display: flex; flex-direction: column; gap: 14px; }
.ed-section-header { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ed-sec-icon { font-size: 22px; }
.ed-section-title { font-size: 18px; font-weight: 700; color: #1f2937; margin: 0; }
.ed-sec-badge {
  font-size: 10px; font-weight: 600; color: #6b7280;
  background: #f3f4f6; border-radius: 99px; padding: 3px 10px;
  text-transform: uppercase; letter-spacing: .05em;
}
.ed-card {
  background: #fff; border: 1px solid #e5e7eb; border-radius: 16px;
  padding: 24px; box-shadow: 0 1px 4px rgba(0,0,0,.05);
}

.ed-error {
  font-size: 13px; color: #b91c1c; background: #fee2e2;
  border: 1px solid #fca5a5; border-radius: 8px; padding: 10px 16px; margin: 0;
}
</style>
