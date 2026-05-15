<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import GlobalDateFilter from '@/components/dashboard/GlobalDateFilter.vue'
import CohortHeatmap from '@/components/dashboard/loyalty/CohortHeatmap.vue'
import AtRiskSection from '@/components/dashboard/loyalty/AtRiskSection.vue'
import PromoEffectivenessTable from '@/components/dashboard/loyalty/PromoEffectivenessTable.vue'
import RepeatBookingRateCard from '@/components/dashboard/loyalty/RepeatBookingRateCard.vue'

import {
  getCohortRetention,
  getAtRiskCustomers,
  getPromoImpact,
  getRepeatBookingRate,
} from '@/api/loyalty'
import type {
  CohortRetentionResponse,
  AtRiskResponse,
  PromoImpactItem,
  RepeatRateKPI,
} from '@/types/loyalty'

// ── Filter state ──────────────────────────────────────────────────────────
interface FilterPayload {
  datePreset: string
  startDate: string
  endDate: string
  comparisonMode: string
}

const filter = ref<FilterPayload | null>(null)

// ── Data state ────────────────────────────────────────────────────────────
const cohortData = ref<CohortRetentionResponse | null>(null)
const atRiskData  = ref<AtRiskResponse | null>(null)
const promoData   = ref<PromoImpactItem[]>([])
const repeatData  = ref<RepeatRateKPI | null>(null)

const loading = reactive({
  cohort: false,
  atRisk: false,
  promo: false,
  repeat: false,
})

const errors = reactive({
  cohort: '',
  atRisk: '',
  promo: '',
  repeat: '',
})

// ── Data fetchers ─────────────────────────────────────────────────────────
async function fetchAll(f: FilterPayload) {
  fetchCohort(f.endDate)
  fetchAtRisk()
  fetchPromo(f.startDate, f.endDate)
  fetchRepeat(f.startDate, f.endDate)
}

async function fetchCohort(endDate: string) {
  loading.cohort = true
  errors.cohort = ''
  try {
    const res = await getCohortRetention({ endDate, monthsBack: 6 })
    cohortData.value = res.data
  } catch {
    errors.cohort = 'Gagal memuat data cohort.'
  } finally {
    loading.cohort = false
  }
}

async function fetchAtRisk() {
  loading.atRisk = true
  errors.atRisk = ''
  try {
    const res = await getAtRiskCustomers()
    atRiskData.value = res.data
  } catch {
    errors.atRisk = 'Gagal memuat data at-risk customers.'
  } finally {
    loading.atRisk = false
  }
}

async function fetchPromo(startDate: string, endDate: string) {
  loading.promo = true
  errors.promo = ''
  try {
    const res = await getPromoImpact({ startDate, endDate })
    promoData.value = res.data
  } catch {
    errors.promo = 'Gagal memuat data promo effectiveness.'
  } finally {
    loading.promo = false
  }
}

async function fetchRepeat(startDate: string, endDate: string) {
  loading.repeat = true
  errors.repeat = ''
  try {
    const res = await getRepeatBookingRate({ startDate, endDate })
    repeatData.value = res.data
  } catch {
    errors.repeat = 'Gagal memuat repeat booking rate.'
  } finally {
    loading.repeat = false
  }
}

// ── On filter change ──────────────────────────────────────────────────────
function onFilterChange(payload: FilterPayload) {
  filter.value = payload
  fetchAll(payload)
}

// ── Today's date for default endDate ─────────────────────────────────────
function todayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
function thirtyDaysAgoStr(): string {
  const d = new Date(Date.now() - 29 * 86400000)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

onMounted(() => {
  const today = todayStr()
  const start = thirtyDaysAgoStr()
  const defaultFilter: FilterPayload = {
    datePreset: 'last_30_days',
    startDate: start,
    endDate: today,
    comparisonMode: 'none',
  }
  filter.value = defaultFilter
  fetchAll(defaultFilter)
})
</script>

<template>
  <div class="ld-page">
    <!-- ── Page header ─────────────────────────────────────────────────── -->
    <div class="ld-header">
      <div>
        <h1 class="ld-title">Membership &amp; Loyalty</h1>
        <p class="ld-subtitle">Visualisasi retensi pelanggan, risiko churn, dan efektivitas promo.</p>
      </div>
      <div class="ld-badge">Dashboard 1</div>
    </div>

    <!-- ── Global Date Filter ─────────────────────────────────────────── -->
    <GlobalDateFilter @change="onFilterChange" />

    <!-- ── Row: Repeat Booking Rate KPI ──────────────────────────────── -->
    <section class="ld-section">
      <div class="ld-section-header">
        <span class="ld-section-icon">🔄</span>
        <h2 class="ld-section-title">Repeat Booking Rate</h2>
      </div>
      <p v-if="errors.repeat" class="ld-error">{{ errors.repeat }}</p>
      <RepeatBookingRateCard :data="repeatData" :loading="loading.repeat" />
    </section>

    <!-- ── Row: Cohort Retention Heatmap ──────────────────────────────── -->
    <section class="ld-section">
      <div class="ld-section-header">
        <span class="ld-section-icon">📈</span>
        <h2 class="ld-section-title">Cohort Retention Matrix</h2>
        <p class="ld-section-desc">Distribusi loyalitas pelanggan per cohort bulan pertama.</p>
      </div>
      <p v-if="errors.cohort" class="ld-error">{{ errors.cohort }}</p>
      <div class="ld-card">
        <CohortHeatmap :data="cohortData" :loading="loading.cohort" />
      </div>
    </section>

    <!-- ── Row: At-Risk Customers ──────────────────────────────────────── -->
    <section class="ld-section">
      <div class="ld-section-header">
        <span class="ld-section-icon">⚠️</span>
        <h2 class="ld-section-title">At-Risk Customers</h2>
        <p class="ld-section-desc">Pelanggan dengan pola kunjungan yang mulai menurun.</p>
      </div>
      <p v-if="errors.atRisk" class="ld-error">{{ errors.atRisk }}</p>
      <div class="ld-card">
        <AtRiskSection :data="atRiskData" :loading="loading.atRisk" />
      </div>
    </section>

    <!-- ── Row: Promo Effectiveness ───────────────────────────────────── -->
    <section class="ld-section">
      <div class="ld-section-header">
        <span class="ld-section-icon">🎁</span>
        <h2 class="ld-section-title">Promo Effectiveness</h2>
        <p class="ld-section-desc">Dampak promo terhadap repeat booking rate. Klik baris untuk detail promo.</p>
      </div>
      <p v-if="errors.promo" class="ld-error">{{ errors.promo }}</p>
      <div class="ld-card">
        <PromoEffectivenessTable :data="promoData" :loading="loading.promo" />
      </div>
    </section>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

.ld-page {
  font-family: 'Inter', sans-serif;
  padding: 32px 28px;
  display: flex;
  flex-direction: column;
  gap: 28px;
  max-width: 1280px;
  margin: 0 auto;
}

/* Page header */
.ld-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}
.ld-title {
  font-size: 26px;
  font-weight: 800;
  color: #111827;
  margin: 0 0 4px;
  letter-spacing: -0.02em;
}
.ld-subtitle {
  font-size: 14px;
  color: #6b7280;
  margin: 0;
}
.ld-badge {
  background: linear-gradient(135deg, #22c55e, #16a34a);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  padding: 5px 14px;
  border-radius: 99px;
  letter-spacing: .05em;
  text-transform: uppercase;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(34,197,94,.3);
}

/* Sections */
.ld-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.ld-section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.ld-section-icon { font-size: 22px; line-height: 1; }
.ld-section-title {
  font-size: 18px;
  font-weight: 700;
  color: #1f2937;
  margin: 0;
}
.ld-section-desc {
  font-size: 13px;
  color: #9ca3af;
  margin: 0;
}

/* Card container */
.ld-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 1px 4px rgba(0,0,0,.05);
}

/* Error */
.ld-error {
  font-size: 13px;
  color: #b91c1c;
  background: #fee2e2;
  border: 1px solid #fca5a5;
  border-radius: 8px;
  padding: 10px 16px;
  margin: 0;
}
</style>
