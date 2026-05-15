<script setup lang="ts">
import { computed, ref } from 'vue'
import type { AtRiskCustomer, AtRiskResponse, RiskLevel } from '@/types/loyalty'

const props = defineProps<{
  data: AtRiskResponse | null
  loading: boolean
}>()

// ── Risk sort: high > medium > low, then days desc ───────────────────────
const RISK_ORDER: Record<RiskLevel, number> = { high: 3, medium: 2, low: 1 }

const sorted = computed<AtRiskCustomer[]>(() => {
  if (!props.data) return []
  return [...props.data.results].sort((a, b) => {
    const ro = RISK_ORDER[b.riskLevel] - RISK_ORDER[a.riskLevel]
    if (ro !== 0) return ro
    return b.daysSinceLastBooking - a.daysSinceLastBooking
  })
})

// ── Risk breakdown by level ───────────────────────────────────────────────
const breakdown = computed(() => {
  if (!props.data) return { high: 0, medium: 0, low: 0 }
  return props.data.results.reduce(
    (acc, c) => { acc[c.riskLevel]++; return acc },
    { high: 0, medium: 0, low: 0 },
  )
})

// ── WhatsApp win-back link ────────────────────────────────────────────────
function waLink(customer: AtRiskCustomer): string {
  const name = encodeURIComponent(customer.name || 'Kamu')
  const text = encodeURIComponent(
    `Halo ${customer.name || 'kak'} 👋 Kami kangen nih! Sudah ${customer.daysSinceLastBooking} hari belum mampir ke Sinaira. Yuk balik lagi & nikmati promo spesial khusus untukmu 🌸 Hubungi kami untuk info lebih lanjut ya!`,
  )
  const phone = customer.phone.replace(/\D/g, '')
  const normalized = phone.startsWith('0') ? '62' + phone.slice(1) : phone
  return `https://wa.me/${normalized}?text=${text}`
}

// ── Helpers ───────────────────────────────────────────────────────────────
function riskClass(level: RiskLevel): string {
  return { high: 'badge-high', medium: 'badge-med', low: 'badge-low' }[level]
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>

<template>
  <div class="ar-wrap">
    <!-- KPI strip -->
    <div class="ar-kpi-strip" v-if="!loading && data">
      <div class="ar-kpi-total">
        <p class="ar-kpi-lbl">Total At-Risk</p>
        <p class="ar-kpi-num">{{ data.count }}</p>
      </div>
      <div class="ar-kpi-sep" />
      <div class="ar-kpi-badge high">
        <span class="ar-dot high-dot" />
        <div>
          <p class="ar-kpi-sublbl">High Risk</p>
          <p class="ar-kpi-subnum">{{ breakdown.high }}</p>
        </div>
      </div>
      <div class="ar-kpi-badge med">
        <span class="ar-dot med-dot" />
        <div>
          <p class="ar-kpi-sublbl">Medium Risk</p>
          <p class="ar-kpi-subnum">{{ breakdown.medium }}</p>
        </div>
      </div>
      <div class="ar-kpi-badge low">
        <span class="ar-dot low-dot" />
        <div>
          <p class="ar-kpi-sublbl">Low Risk</p>
          <p class="ar-kpi-subnum">{{ breakdown.low }}</p>
        </div>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="ar-loading">
      <div v-for="i in 5" :key="i" class="ar-skel-row" />
    </div>

    <!-- Table -->
    <div v-else-if="sorted.length" class="ar-table-wrap">
      <table class="ar-table">
        <thead>
          <tr>
            <th>Nama</th>
            <th>Kontak</th>
            <th>Last Visit</th>
            <th>Days Inactive</th>
            <th>Risk</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in sorted" :key="c.customerId" class="ar-row">
            <td class="ar-name">{{ c.name }}</td>
            <td class="ar-phone">{{ c.phone }}</td>
            <td class="ar-date">{{ formatDate(c.lastBookingDate) }}</td>
            <td class="ar-days">
              <span class="days-pill">{{ c.daysSinceLastBooking }}d</span>
            </td>
            <td>
              <span class="ar-badge" :class="riskClass(c.riskLevel)">
                {{ c.riskLevel.charAt(0).toUpperCase() + c.riskLevel.slice(1) }}
              </span>
            </td>
            <td>
              <a
                :href="waLink(c)"
                target="_blank"
                rel="noopener noreferrer"
                class="wa-btn"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.122.554 4.118 1.526 5.847L0 24l6.334-1.506A11.953 11.953 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.885 0-3.645-.523-5.143-1.433l-.368-.217-3.76.895.951-3.658-.24-.375A9.962 9.962 0 012 12C2 6.486 6.486 2 12 2s10 4.486 10 10-4.486 10-10 10z"/>
                </svg>
                Send Win-back
              </a>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="ar-empty">Tidak ada pelanggan at-risk saat ini. 🎉</div>
  </div>
</template>

<style scoped>
.ar-wrap { display: flex; flex-direction: column; gap: 16px; }

/* KPI strip */
.ar-kpi-strip {
  display: flex; flex-wrap: wrap; align-items: center; gap: 20px;
  background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 14px 20px;
}
.ar-kpi-total { }
.ar-kpi-lbl { font-size: 11px; color: #92400e; font-weight: 600;
  text-transform: uppercase; letter-spacing: .05em; margin: 0 0 2px; }
.ar-kpi-num { font-size: 28px; font-weight: 800; color: #ea580c; margin: 0; line-height: 1; }
.ar-kpi-sep { width: 1px; height: 40px; background: #fdba74; }
.ar-kpi-badge { display: flex; align-items: center; gap: 8px; }
.ar-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.high-dot { background: #ef4444; }
.med-dot  { background: #f97316; }
.low-dot  { background: #eab308; }
.ar-kpi-sublbl { font-size: 11px; color: #6b7280; font-weight: 500; margin: 0 0 1px; }
.ar-kpi-subnum { font-size: 18px; font-weight: 700; color: #374151; margin: 0; }

/* Skeleton rows */
.ar-loading { display: flex; flex-direction: column; gap: 6px; }
.ar-skel-row {
  height: 48px; border-radius: 8px;
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%; animation: shimmer 1.4s infinite;
}
@keyframes shimmer { to { background-position: -200% 0; } }

/* Table */
.ar-table-wrap {
  max-height: 380px; overflow-y: auto; border-radius: 12px;
  border: 1px solid #e5e7eb;
  scrollbar-width: thin; scrollbar-color: #e5e7eb transparent;
}
.ar-table { width: 100%; border-collapse: collapse; }
.ar-table thead th {
  position: sticky; top: 0; background: #f9fafb; z-index: 1;
  font-size: 11px; font-weight: 600; color: #6b7280;
  text-transform: uppercase; letter-spacing: .04em;
  padding: 10px 14px; text-align: left; border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
}
.ar-row { border-bottom: 1px solid #f3f4f6; transition: background .1s; }
.ar-row:hover { background: #fafafa; }
.ar-row td { padding: 10px 14px; vertical-align: middle; }
.ar-name { font-size: 13px; font-weight: 600; color: #111827; }
.ar-phone { font-size: 12px; color: #6b7280; font-family: monospace; }
.ar-date { font-size: 12px; color: #6b7280; white-space: nowrap; }
.ar-days { }
.days-pill {
  display: inline-block; padding: 2px 10px; border-radius: 99px;
  background: #f1f5f9; color: #374151; font-size: 12px; font-weight: 600;
}

/* Risk badge */
.ar-badge {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 3px 10px; border-radius: 99px; font-size: 11px; font-weight: 700;
}
.badge-high { background: #fee2e2; color: #b91c1c; }
.badge-med  { background: #ffedd5; color: #c2410c; }
.badge-low  { background: #fef9c3; color: #854d0e; }

/* WhatsApp button */
.wa-btn {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 5px 12px; border-radius: 8px; font-size: 11px; font-weight: 600;
  background: #22c55e; color: #fff; text-decoration: none;
  transition: background .15s, transform .1s;
  white-space: nowrap;
}
.wa-btn:hover { background: #16a34a; transform: translateY(-1px); }

.ar-empty { text-align: center; padding: 40px; color: #6b7280; font-size: 14px; }
</style>
