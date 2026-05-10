<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import Typography from '@/components/common/Typography.vue'
import { Input } from '@/components/ui/input'

const emit = defineEmits<{
  change: [payload: GlobalDateFilterPayload]
}>()

type PresetKey =
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'mtd'
  | 'qtd'
  | 'ytd'
  | 'last_month'
  | 'last_quarter'
  | 'custom'

type ComparisonMode = 'none'

interface GlobalDateFilterPayload {
  datePreset: PresetKey
  startDate: string
  endDate: string
  comparisonMode: ComparisonMode
}

const presets: Array<{ key: PresetKey; label: string; hint: string }> = [
  { key: 'today', label: 'Today', hint: 'Hari ini' },
  { key: 'yesterday', label: 'Yesterday', hint: 'Kemarin' },
  { key: 'last_7_days', label: 'Last 7 Days', hint: '7 hari terakhir' },
  { key: 'last_30_days', label: 'Last 30 Days', hint: '30 hari terakhir' },
  { key: 'mtd', label: 'Month-to-Date', hint: 'Bulan berjalan' },
  { key: 'qtd', label: 'Quarter-to-Date', hint: 'Kuartal berjalan' },
  { key: 'ytd', label: 'Year-to-Date', hint: 'Tahun berjalan' },
  { key: 'last_month', label: 'Last Month', hint: 'Bulan sebelumnya' },
  { key: 'last_quarter', label: 'Last Quarter', hint: 'Kuartal sebelumnya' },
  { key: 'custom', label: 'Custom Range', hint: 'Pilih manual' },
]

const selectedPreset = ref<PresetKey>('last_30_days')
const comparisonEnabled = ref(false)
const comparisonMode = ref<ComparisonMode>('none')

const range = reactive({
  startDate: '',
  endDate: '',
})

const isCustom = computed(() => selectedPreset.value === 'custom')

const rangeLabel = computed(() => {
  if (!range.startDate || !range.endDate) return 'Pilih rentang tanggal'
  return `${range.startDate} - ${range.endDate}`
})

function toDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function startOfQuarter(date: Date): Date {
  const quarterStartMonth = Math.floor(date.getMonth() / 3) * 3
  return new Date(date.getFullYear(), quarterStartMonth, 1)
}

function lastMonthRange(date: Date): { start: Date; end: Date } {
  const firstOfCurrent = new Date(date.getFullYear(), date.getMonth(), 1)
  const end = new Date(firstOfCurrent.getTime() - 86400000)
  const start = new Date(end.getFullYear(), end.getMonth(), 1)
  return { start, end }
}

function lastQuarterRange(date: Date): { start: Date; end: Date } {
  const currentQuarterStart = startOfQuarter(date)
  const end = new Date(currentQuarterStart.getTime() - 86400000)
  const start = startOfQuarter(end)
  return { start, end }
}

function resolvePresetRange(preset: PresetKey): { start: string; end: string } {
  const today = new Date()

  if (preset === 'today') {
    const value = toDateInputValue(today)
    return { start: value, end: value }
  }

  if (preset === 'yesterday') {
    const yesterday = new Date(today.getTime() - 86400000)
    const value = toDateInputValue(yesterday)
    return { start: value, end: value }
  }

  if (preset === 'last_7_days') {
    const start = new Date(today.getTime() - 6 * 86400000)
    return { start: toDateInputValue(start), end: toDateInputValue(today) }
  }

  if (preset === 'last_30_days') {
    const start = new Date(today.getTime() - 29 * 86400000)
    return { start: toDateInputValue(start), end: toDateInputValue(today) }
  }

  if (preset === 'mtd') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1)
    return { start: toDateInputValue(start), end: toDateInputValue(today) }
  }

  if (preset === 'qtd') {
    const start = startOfQuarter(today)
    return { start: toDateInputValue(start), end: toDateInputValue(today) }
  }

  if (preset === 'ytd') {
    const start = new Date(today.getFullYear(), 0, 1)
    return { start: toDateInputValue(start), end: toDateInputValue(today) }
  }

  if (preset === 'last_month') {
    const { start, end } = lastMonthRange(today)
    return { start: toDateInputValue(start), end: toDateInputValue(end) }
  }

  if (preset === 'last_quarter') {
    const { start, end } = lastQuarterRange(today)
    return { start: toDateInputValue(start), end: toDateInputValue(end) }
  }

  return { start: range.startDate || '', end: range.endDate || '' }
}

function emitChange() {
  if (!range.startDate || !range.endDate) return

  emit('change', {
    datePreset: selectedPreset.value,
    startDate: range.startDate,
    endDate: range.endDate,
    comparisonMode: comparisonEnabled.value ? comparisonMode.value : 'none',
  })
}

function applyPreset(preset: PresetKey) {
  selectedPreset.value = preset

  if (preset !== 'custom') {
    const { start, end } = resolvePresetRange(preset)
    range.startDate = start
    range.endDate = end
    emitChange()
  }
}

function toggleComparison() {
  comparisonEnabled.value = !comparisonEnabled.value
  if (!comparisonEnabled.value) {
    comparisonMode.value = 'none'
  }
  emitChange()
}

watch(
  () => [range.startDate, range.endDate],
  () => {
    if (isCustom.value && range.startDate && range.endDate) {
      emitChange()
    }
  },
)

onMounted(() => {
  applyPreset('last_30_days')
})
</script>

<template>
  <section class="relative overflow-hidden rounded-2xl border border-grey-200 bg-white/90 p-5 shadow-sm">
    <div class="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(203,253,228,0.7),_transparent_55%)]" />
    <div class="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-secondary-200/70 blur-2xl" />

    <div class="relative grid gap-6 lg:grid-cols-[220px,1fr]">
      <aside class="space-y-3 rounded-xl bg-white/80 p-3 shadow-[inset_0_0_0_1px_rgba(13,25,39,0.06)]">
        <Typography variant="label" color="text-grey-500">Preset</Typography>
        <div class="space-y-2">
          <button
            v-for="preset in presets"
            :key="preset.key"
            class="w-full rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors"
            :class="selectedPreset === preset.key
              ? 'border-primary-600 bg-primary-600 text-white shadow-sm'
              : 'border-grey-200 bg-white text-grey-700 hover:border-primary-300 hover:bg-primary-200/40'"
            @click="applyPreset(preset.key)"
          >
            <div class="flex items-center justify-between">
              <span>{{ preset.label }}</span>
              <span class="text-xs" :class="selectedPreset === preset.key ? 'text-white/80' : 'text-grey-400'">
                {{ preset.hint }}
              </span>
            </div>
          </button>
        </div>
      </aside>

      <div class="space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Typography variant="h4">Global Date Filter</Typography>
            <Typography variant="b3" color="text-grey-500" class="mt-1">
              Pilih preset untuk langsung menerapkan filter ke dashboard.
            </Typography>
          </div>

          <div class="flex items-center gap-3 rounded-full border border-grey-200 bg-white px-3 py-2 shadow-sm">
            <span class="text-sm font-medium text-grey-600">Compare to</span>
            <button
              class="relative h-6 w-11 rounded-full transition-colors"
              :class="comparisonEnabled ? 'bg-primary-600' : 'bg-grey-300'"
              type="button"
              @click="toggleComparison"
            >
              <span
                class="absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all"
                :class="comparisonEnabled ? 'left-6' : 'left-1'"
              />
            </button>
            <select
              v-model="comparisonMode"
              class="h-8 rounded-md border border-grey-200 bg-white px-2 text-xs text-grey-600 outline-none"
              :disabled="!comparisonEnabled"
            >
              <option value="none">No comparison</option>
            </select>
          </div>
        </div>

        <div class="grid gap-4 rounded-xl border border-grey-200 bg-white/80 p-4 shadow-sm md:grid-cols-2">
          <div class="space-y-2">
            <Typography variant="label" color="text-grey-500">Active range</Typography>
            <Typography variant="h5" class="text-grey-800" style="font-family: 'Space Grotesk', sans-serif;">
              {{ rangeLabel }}
            </Typography>
            <Typography variant="c1" color="text-grey-500">
              Filter langsung diterapkan saat preset dipilih.
            </Typography>
          </div>

          <div class="space-y-3">
            <Typography variant="label" color="text-grey-500">Custom range</Typography>
            <div class="grid gap-3 sm:grid-cols-2">
              <Input
                v-model="range.startDate"
                type="date"
                :disabled="!isCustom"
              />
              <Input
                v-model="range.endDate"
                type="date"
                :disabled="!isCustom"
              />
            </div>
            <Typography v-if="!isCustom" variant="c1" color="text-grey-400">
              Pilih preset Custom Range untuk membuka calendar.
            </Typography>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600&display=swap');
</style>
