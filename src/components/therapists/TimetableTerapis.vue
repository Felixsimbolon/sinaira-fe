<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/stores/auth'
import { extractApiErrorMessage } from '@/lib/apiError'
import {
  createDateOverride,
  createWeeklyAvailability,
  deleteDateOverride,
  deleteWeeklyAvailability,
  getDateOverrides,
  getResolvedTimetable,
  getWeeklyAvailability,
  updateDateOverride,
  updateWeeklyAvailability,
} from '@/api/therapistTimetable'
import type {
  DateOverrideItem,
  DateOverridePayload,
  ResolvedTimetableData,
  WeeklyAvailabilityPayload,
  WeeklyScheduleSlot,
} from '@/types/therapistTimetable'
import { validateTimetableRange, validateTimetableSlotTime } from '@/lib/timetable'
import TimeGrid from './timetable/TimeGrid.vue'
import WeeklyForm from './timetable/WeeklyForm.vue'
import OverrideForm from './timetable/OverrideForm.vue'
import SlotBlock from './timetable/SlotBlock.vue'

const props = defineProps<{
  therapistId: number
}>()

type TabKey = 'resolved' | 'weekly' | 'override'

const authStore = useAuthStore()
const activeTab = ref<TabKey>('resolved')

const canView = computed(() => ['OWNER', 'SUPERVISOR', 'ADMIN'].includes(authStore.currentRole ?? ''))
const canEdit = computed(() => ['SUPERVISOR', 'ADMIN'].includes(authStore.currentRole ?? ''))

const successMessage = ref('')
const errorMessage = ref('')

const resolved = ref<ResolvedTimetableData | null>(null)
const isLoadingResolved = ref(false)
const resolvedFilter = reactive({
  start_date: new Date().toISOString().slice(0, 10),
  end_date: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
})

const weeklyList = ref<WeeklyScheduleSlot[]>([])
const isLoadingWeekly = ref(false)
const isSavingWeekly = ref(false)
const isDeletingWeeklyId = ref<number | null>(null)
const editingWeekly = ref<WeeklyScheduleSlot | null>(null)

const overrideList = ref<DateOverrideItem[]>([])
const isLoadingOverride = ref(false)
const isSavingOverride = ref(false)
const isDeletingOverrideId = ref<number | null>(null)
const editingOverride = ref<DateOverrideItem | null>(null)
const overrideFilter = reactive({
  start_date: resolvedFilter.start_date,
  end_date: resolvedFilter.end_date,
})

const groupedWeekly = computed(() => {
  const labels = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
  return labels.map((label, day) => ({
    day,
    label,
    items: weeklyList.value
      .filter((item) => item.day_of_week === day)
      .sort((a, b) => a.start_time.localeCompare(b.start_time)),
  }))
})

function clearMessages() {
  successMessage.value = ''
  errorMessage.value = ''
}

function normalizeError(error: any, fallback: string) {
  const status = error?.response?.status
  if (status === 401) return 'Sesi login berakhir. Silakan login ulang.'
  if (status === 403) return 'Tidak memiliki akses untuk fitur timetable terapis.'
  return extractApiErrorMessage(error, fallback)
}

async function loadResolved() {
  if (!canView.value) return
  clearMessages()
  const rangeError = validateTimetableRange(resolvedFilter.start_date, resolvedFilter.end_date)
  if (rangeError) {
    errorMessage.value = rangeError
    return
  }

  isLoadingResolved.value = true
  try {
    const { data } = await getResolvedTimetable(props.therapistId, {
      start_date: resolvedFilter.start_date,
      end_date: resolvedFilter.end_date,
    })
    resolved.value = data.data
  } catch (error: any) {
    errorMessage.value = normalizeError(error, 'Gagal memuat resolved timetable.')
  } finally {
    isLoadingResolved.value = false
  }
}

async function loadWeekly() {
  if (!canView.value) return
  isLoadingWeekly.value = true
  clearMessages()
  try {
    const { data } = await getWeeklyAvailability(props.therapistId)
    weeklyList.value = data.results
  } catch (error: any) {
    errorMessage.value = normalizeError(error, 'Gagal memuat weekly availability.')
  } finally {
    isLoadingWeekly.value = false
  }
}

async function loadOverride() {
  if (!canView.value) return
  clearMessages()
  const rangeError = validateTimetableRange(overrideFilter.start_date, overrideFilter.end_date)
  if (rangeError) {
    errorMessage.value = rangeError
    return
  }

  isLoadingOverride.value = true
  try {
    const { data } = await getDateOverrides(props.therapistId, {
      start_date: overrideFilter.start_date,
      end_date: overrideFilter.end_date,
    })
    overrideList.value = data.results
  } catch (error: any) {
    errorMessage.value = normalizeError(error, 'Gagal memuat date override.')
  } finally {
    isLoadingOverride.value = false
  }
}

async function refreshAllTimetable() {
  await Promise.all([loadResolved(), loadWeekly(), loadOverride()])
}

async function handleSaveWeekly(payload: WeeklyAvailabilityPayload) {
  if (!canEdit.value) return
  clearMessages()

  const timeError = validateTimetableSlotTime(payload.start_time, payload.end_time, '07:00', '20:00')
  if (timeError) {
    errorMessage.value = timeError
    return
  }

  isSavingWeekly.value = true
  try {
    if (editingWeekly.value) {
      const { data } = await updateWeeklyAvailability(props.therapistId, editingWeekly.value.id, payload)
      successMessage.value = data.message || 'Weekly availability berhasil diperbarui.'
    } else {
      const { data } = await createWeeklyAvailability(props.therapistId, payload)
      successMessage.value = data.message || 'Weekly availability berhasil ditambahkan.'
    }

    editingWeekly.value = null
    await refreshAllTimetable()
  } catch (error: any) {
    errorMessage.value = normalizeError(error, 'Gagal menyimpan weekly availability.')
  } finally {
    isSavingWeekly.value = false
  }
}

async function handleDeleteWeekly(slotId: number) {
  if (!canEdit.value) return
  clearMessages()
  isDeletingWeeklyId.value = slotId

  try {
    const { data } = await deleteWeeklyAvailability(props.therapistId, slotId)
    successMessage.value = data.message || 'Weekly availability berhasil dihapus.'
    if (editingWeekly.value?.id === slotId) editingWeekly.value = null
    await refreshAllTimetable()
  } catch (error: any) {
    errorMessage.value = normalizeError(error, 'Gagal menghapus weekly availability.')
  } finally {
    isDeletingWeeklyId.value = null
  }
}

async function handleSaveOverride(payload: DateOverridePayload) {
  if (!canEdit.value) return
  clearMessages()

  const timeError = validateTimetableSlotTime(payload.start_time, payload.end_time, '07:00', '20:00')
  if (timeError) {
    errorMessage.value = timeError
    return
  }

  isSavingOverride.value = true
  try {
    if (editingOverride.value) {
      const { data } = await updateDateOverride(props.therapistId, editingOverride.value.id, payload)
      successMessage.value = data.message || 'Date override berhasil diperbarui.'
    } else {
      const { data } = await createDateOverride(props.therapistId, payload)
      successMessage.value = data.message || 'Date override berhasil ditambahkan.'
    }

    editingOverride.value = null
    await refreshAllTimetable()
  } catch (error: any) {
    errorMessage.value = normalizeError(error, 'Gagal menyimpan date override.')
  } finally {
    isSavingOverride.value = false
  }
}

async function handleDeleteOverride(overrideId: number) {
  if (!canEdit.value) return
  clearMessages()
  isDeletingOverrideId.value = overrideId

  try {
    const { data } = await deleteDateOverride(props.therapistId, overrideId)
    successMessage.value = data.message || 'Date override berhasil dihapus.'
    if (editingOverride.value?.id === overrideId) editingOverride.value = null
    await refreshAllTimetable()
  } catch (error: any) {
    errorMessage.value = normalizeError(error, 'Gagal menghapus date override.')
  } finally {
    isDeletingOverrideId.value = null
  }
}

onMounted(async () => {
  await refreshAllTimetable()
})
</script>

<template>
  <div v-if="canView" class="bg-white border rounded-lg p-6 space-y-4">
    <div>
      <Typography variant="h5">Timetable Terapis</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Kalender ketersediaan final berdasarkan default, weekly, dan override.
      </Typography>
    </div>

    <div v-if="successMessage" class="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
      {{ successMessage }}
    </div>

    <div v-if="errorMessage" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      {{ errorMessage }}
    </div>

    <div class="flex flex-wrap gap-2">
      <Button :variant="activeTab === 'resolved' ? 'default' : 'outline'" @click="activeTab = 'resolved'">Resolved Timetable</Button>
      <Button :variant="activeTab === 'weekly' ? 'default' : 'outline'" @click="activeTab = 'weekly'">Weekly Availability</Button>
      <Button :variant="activeTab === 'override' ? 'default' : 'outline'" @click="activeTab = 'override'">Date Overrides</Button>
    </div>

    <div v-if="activeTab === 'resolved'" class="space-y-3">
      <div class="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]">
        <div class="grid gap-2">
          <Typography variant="label">Start Date</Typography>
          <Input v-model="resolvedFilter.start_date" type="date" data-testid="resolved-start-date" />
        </div>
        <div class="grid gap-2">
          <Typography variant="label">End Date</Typography>
          <Input v-model="resolvedFilter.end_date" type="date" data-testid="resolved-end-date" />
        </div>
        <div class="flex items-end">
          <Button variant="outline" :disabled="isLoadingResolved" @click="loadResolved" data-testid="resolved-load-btn">
            {{ isLoadingResolved ? 'Memuat...' : 'Muat Timetable' }}
          </Button>
        </div>
      </div>

      <div v-if="isLoadingResolved" class="text-sm text-grey-500">Memuat timetable...</div>
      <div v-else-if="!resolved?.results?.length" class="text-sm text-grey-500">Belum ada data timetable untuk rentang ini.</div>
      <TimeGrid v-else :data="resolved" />
    </div>

    <div v-else-if="activeTab === 'weekly'" class="space-y-4">
      <WeeklyForm
        :editing="editingWeekly"
        :is-saving="isSavingWeekly"
        :can-edit="canEdit"
        @submit="handleSaveWeekly"
        @cancel="editingWeekly = null"
      />

      <div v-if="isLoadingWeekly" class="text-sm text-grey-500">Memuat weekly availability...</div>
      <div v-else class="space-y-3" data-testid="weekly-list">
        <div v-for="group in groupedWeekly" :key="group.day" class="rounded-lg border border-grey-200 p-3">
          <Typography variant="s2">{{ group.label }}</Typography>
          <div v-if="!group.items.length" class="mt-2 text-sm text-grey-500">Belum ada slot.</div>
          <div v-else class="mt-2 space-y-2">
            <div v-for="slot in group.items" :key="slot.id" class="flex items-center justify-between gap-2 rounded-md bg-grey-50 px-3 py-2 text-sm">
              <div>
                {{ slot.start_time.slice(0, 5) }}-{{ slot.end_time.slice(0, 5) }}
                <SlotBlock :status="slot.is_active ? 'available' : 'unavailable'" source="weekly" class="ml-2">
                  {{ slot.is_active ? 'active' : 'inactive' }}
                </SlotBlock>
              </div>
              <div class="flex gap-2">
                <Button size="sm" variant="outline" :disabled="!canEdit" @click="editingWeekly = slot">Edit</Button>
                <Button
                  size="sm"
                  variant="outline"
                  :disabled="!canEdit || isDeletingWeeklyId === slot.id"
                  @click="handleDeleteWeekly(slot.id)"
                >
                  {{ isDeletingWeeklyId === slot.id ? 'Menghapus...' : 'Hapus' }}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="space-y-4">
      <div class="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]">
        <div class="grid gap-2">
          <Typography variant="label">Start Date</Typography>
          <Input v-model="overrideFilter.start_date" type="date" />
        </div>
        <div class="grid gap-2">
          <Typography variant="label">End Date</Typography>
          <Input v-model="overrideFilter.end_date" type="date" />
        </div>
        <div class="flex items-end">
          <Button variant="outline" :disabled="isLoadingOverride" @click="loadOverride">Filter</Button>
        </div>
      </div>

      <OverrideForm
        :editing="editingOverride"
        :is-saving="isSavingOverride"
        :can-edit="canEdit"
        @submit="handleSaveOverride"
        @cancel="editingOverride = null"
      />

      <div v-if="isLoadingOverride" class="text-sm text-grey-500">Memuat date overrides...</div>
      <div v-else class="space-y-2">
        <div v-if="!overrideList.length" class="text-sm text-grey-500">Belum ada override pada rentang ini.</div>

        <div v-for="item in overrideList" :key="item.id" class="rounded-md border border-grey-200 px-3 py-2 text-sm">
          <div class="flex items-center justify-between gap-2">
            <div>
              <strong>{{ item.date }}</strong>
              <SlotBlock
                class="ml-2"
                :status="item.override_type === 'UNAVAILABLE' ? 'unavailable' : 'available'"
                source="override"
              >
                {{ item.override_type }}
              </SlotBlock>
              <span class="ml-2">{{ item.start_time?.slice(0, 5) }}-{{ item.end_time?.slice(0, 5) }}</span>
            </div>

            <div class="flex gap-2">
              <Button size="sm" variant="outline" :disabled="!canEdit" @click="editingOverride = item">Edit</Button>
              <Button
                size="sm"
                variant="outline"
                :disabled="!canEdit || isDeletingOverrideId === item.id"
                @click="handleDeleteOverride(item.id)"
              >
                {{ isDeletingOverrideId === item.id ? 'Menghapus...' : 'Hapus' }}
              </Button>
            </div>
          </div>

          <div v-if="item.note" class="mt-1 text-grey-600">{{ item.note }}</div>
        </div>
      </div>
    </div>

    <Typography v-if="!canEdit" variant="c1" color="text-grey-500">
      Mode read-only: hanya staff (admin/supervisor) yang dapat mengubah timetable.
    </Typography>
  </div>
</template>
