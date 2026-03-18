<script setup lang="ts">
import { computed } from 'vue'
import Typography from '@/components/common/Typography.vue'
import SlotBlock from './SlotBlock.vue'
import { buildTimeRows, getCellStyleForTime, normalizeTime, resolveTimeWindow } from '@/lib/timetable'
import type { ResolvedTimetableData } from '@/types/therapistTimetable'

const props = defineProps<{
  data: ResolvedTimetableData | null
}>()

const timeWindow = computed(() => resolveTimeWindow(props.data))
const rows = computed(() => buildTimeRows(timeWindow.value.grid_start, timeWindow.value.grid_end, 30))
const days = computed(() => props.data?.results ?? [])

function toDayLabel(date: string) {
  const dt = new Date(date)
  if (Number.isNaN(dt.getTime())) return date
  return dt.toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: '2-digit' })
}

function cellStyleClass(status: 'available' | 'unavailable', source: 'default' | 'weekly' | 'override') {
  if (status === 'unavailable') return 'bg-red-100/80 border-red-200'
  if (source === 'override') return 'bg-amber-100/80 border-amber-200'
  if (source === 'weekly') return 'bg-blue-100/80 border-blue-200'
  return 'bg-green-100/80 border-green-200'
}

function getClassForCell(item: NonNullable<typeof days.value>[number], time: string) {
  const style = getCellStyleForTime(item, time)
  if (!style) return 'border-transparent'
  return cellStyleClass(style.status, style.source)
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-center gap-2">
      <SlotBlock status="available" source="default">default</SlotBlock>
      <SlotBlock status="available" source="weekly">weekly</SlotBlock>
      <SlotBlock status="available" source="override">override</SlotBlock>
      <SlotBlock status="unavailable" source="override">unavailable</SlotBlock>
      <Typography variant="c1" color="text-grey-500">
        Grid {{ normalizeTime(timeWindow.grid_start) }}-{{ normalizeTime(timeWindow.grid_end) }}
      </Typography>
    </div>

    <div class="overflow-x-auto rounded-lg border border-grey-200" data-testid="resolved-grid">
      <table class="min-w-[900px] w-full border-collapse text-xs md:text-sm">
        <thead class="bg-grey-50">
          <tr>
            <th class="sticky left-0 z-10 min-w-[72px] border-b border-r border-grey-200 bg-grey-50 px-2 py-2 text-left">Waktu</th>
            <th v-for="day in days" :key="day.date" class="min-w-[120px] border-b border-grey-200 px-2 py-2 text-center">
              <div class="font-medium">{{ toDayLabel(day.date) }}</div>
              <div v-if="day.off" class="mt-1">
                <span class="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-medium text-red-700 md:text-xs">Hari Libur</span>
              </div>
            </th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="time in rows" :key="time" class="align-top">
            <td class="sticky left-0 z-10 border-r border-b border-grey-100 bg-white px-2 py-2 text-grey-600">{{ time }}</td>
            <td
              v-for="day in days"
              :key="`${day.date}-${time}`"
              class="h-7 border-b border-grey-100 px-1 py-0.5"
            >
              <div
                v-if="getCellStyleForTime(day, time)"
                class="h-full w-full rounded border"
                :class="getClassForCell(day, time)"
              />
              <div v-else class="h-full w-full rounded border border-transparent" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
