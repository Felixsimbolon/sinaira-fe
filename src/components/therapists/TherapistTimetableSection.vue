<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/stores/auth'
import { extractApiErrorMessage } from '@/lib/apiError'
import {
  createTherapistDateOverride,
  createTherapistWeeklySchedule,
  deleteTherapistDateOverride,
  deleteTherapistWeeklySchedule,
  getTherapistDateOverrides,
  getTherapistResolvedTimetable,
  getTherapistWeeklySchedule,
  updateTherapistDateOverride,
  updateTherapistWeeklySchedule,
} from '@/api/therapists'
import type {
  DateOverrideItem,
  ResolvedTimetableItem,
  WeeklyScheduleSlot,
} from '@/types/therapistTimetable'

const props = defineProps<{
  therapistId: number
}>()

type TimetableTab = 'weekly' | 'overrides' | 'resolved'

const DAYS = [
  { value: 0, label: 'Senin' },
  { value: 1, label: 'Selasa' },
  { value: 2, label: 'Rabu' },
  { value: 3, label: 'Kamis' },
  { value: 4, label: 'Jumat' },
  { value: 5, label: 'Sabtu' },
  { value: 6, label: 'Minggu' },
]

const authStore = useAuthStore()
const activeTab = ref<TimetableTab>('weekly')

const messageSuccess = ref('')
const messageError = ref('')

const canViewTimetable = computed(() => ['OWNER', 'SUPERVISOR', 'ADMIN'].includes(authStore.currentRole ?? ''))
const canEditTimetable = computed(() => ['SUPERVISOR', 'ADMIN'].includes(authStore.currentRole ?? ''))

const weeklySlots = ref<WeeklyScheduleSlot[]>([])
const isLoadingWeekly = ref(false)
const editingWeeklyId = ref<number | null>(null)
const isSavingWeekly = ref(false)
const isDeletingWeekly = ref<number | null>(null)
const weeklyForm = reactive({
  day_of_week: 0,
  start_time: '',
  end_time: '',
  is_active: true,
})

const today = new Date().toISOString().slice(0, 10)
const defaultEnd = new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

const overrides = ref<DateOverrideItem[]>([])
const isLoadingOverrides = ref(false)
const editingOverrideId = ref<number | null>(null)
const isSavingOverride = ref(false)
const isDeletingOverride = ref<number | null>(null)
const overrideFilter = reactive({
  start_date: today,
  end_date: defaultEnd,
})
const overrideForm = reactive({
  date: today,
  mode: 'available' as 'available' | 'off',
  start_time: '',
  end_time: '',
  note: '',
})

const resolvedRange = reactive({
  start_date: today,
  end_date: defaultEnd,
})
const resolvedItems = ref<ResolvedTimetableItem[]>([])
const isLoadingResolved = ref(false)

const groupedWeeklySlots = computed(() => {
  return DAYS.map((day) => ({
    ...day,
    slots: weeklySlots.value
      .filter((slot) => slot.day_of_week === day.value)
      .sort((a, b) => a.start_time.localeCompare(b.start_time)),
  }))
})

const validateDateRange = (startDate: string, endDate: string) => {
  if (!startDate || !endDate) return 'Tanggal awal dan akhir wajib diisi.'
  if (endDate < startDate) return 'Tanggal akhir tidak boleh lebih kecil dari tanggal awal.'
  return ''
}

const validateTimeRange = (startTime?: string, endTime?: string) => {
  if (!startTime || !endTime) return 'Jam mulai dan jam selesai wajib diisi.'
  if (startTime >= endTime) return 'Jam mulai harus lebih kecil dari jam selesai.'
  return ''
}

function clearMessages() {
  messageSuccess.value = ''
  messageError.value = ''
}

function toUnauthorizedMessage(status?: number) {
  if (status === 401) return 'Sesi login berakhir. Silakan login ulang.'
  if (status === 403) return 'Tidak memiliki akses untuk fitur timetable terapis.'
  return ''
}

async function loadWeekly() {
  if (!canViewTimetable.value) return
  isLoadingWeekly.value = true
  clearMessages()
  try {
    const { data } = await getTherapistWeeklySchedule(props.therapistId)
    weeklySlots.value = data.results
  } catch (error: any) {
    const status = error?.response?.status
    messageError.value = toUnauthorizedMessage(status) || extractApiErrorMessage(error, 'Gagal memuat weekly schedule.')
  } finally {
    isLoadingWeekly.value = false
  }
}

function resetWeeklyForm() {
  editingWeeklyId.value = null
  weeklyForm.day_of_week = 0
  weeklyForm.start_time = ''
  weeklyForm.end_time = ''
  weeklyForm.is_active = true
}

function startEditWeekly(slot: WeeklyScheduleSlot) {
  editingWeeklyId.value = slot.id
  weeklyForm.day_of_week = slot.day_of_week
  weeklyForm.start_time = slot.start_time.slice(0, 5)
  weeklyForm.end_time = slot.end_time.slice(0, 5)
  weeklyForm.is_active = slot.is_active
}

async function saveWeekly() {
  if (!canEditTimetable.value) return

  clearMessages()
  const timeError = validateTimeRange(weeklyForm.start_time, weeklyForm.end_time)
  if (timeError) {
    messageError.value = timeError
    return
  }

  isSavingWeekly.value = true
  try {
    if (editingWeeklyId.value) {
      const { data } = await updateTherapistWeeklySchedule(props.therapistId, editingWeeklyId.value, {
        day_of_week: weeklyForm.day_of_week,
        start_time: weeklyForm.start_time,
        end_time: weeklyForm.end_time,
        is_active: weeklyForm.is_active,
      })
      messageSuccess.value = data.message || 'Slot weekly berhasil diperbarui.'
    } else {
      const { data } = await createTherapistWeeklySchedule(props.therapistId, {
        day_of_week: weeklyForm.day_of_week,
        start_time: weeklyForm.start_time,
        end_time: weeklyForm.end_time,
        is_active: weeklyForm.is_active,
      })
      messageSuccess.value = data.message || 'Slot weekly berhasil ditambahkan.'
    }
    await loadWeekly()
    resetWeeklyForm()
  } catch (error: any) {
    const status = error?.response?.status
    messageError.value = toUnauthorizedMessage(status) || extractApiErrorMessage(error, 'Gagal menyimpan slot weekly.')
  } finally {
    isSavingWeekly.value = false
  }
}

async function removeWeekly(slotId: number) {
  if (!canEditTimetable.value) return
  clearMessages()
  isDeletingWeekly.value = slotId

  try {
    const { data } = await deleteTherapistWeeklySchedule(props.therapistId, slotId)
    messageSuccess.value = data.message || 'Slot weekly berhasil dihapus.'
    await loadWeekly()
  } catch (error: any) {
    const status = error?.response?.status
    messageError.value = toUnauthorizedMessage(status) || extractApiErrorMessage(error, 'Gagal menghapus slot weekly.')
  } finally {
    isDeletingWeekly.value = null
  }
}

async function loadOverrides() {
  if (!canViewTimetable.value) return
  clearMessages()

  const rangeError = validateDateRange(overrideFilter.start_date, overrideFilter.end_date)
  if (rangeError) {
    messageError.value = rangeError
    return
  }

  isLoadingOverrides.value = true
  try {
    const { data } = await getTherapistDateOverrides(props.therapistId, {
      start_date: overrideFilter.start_date,
      end_date: overrideFilter.end_date,
    })
    overrides.value = data.results
  } catch (error: any) {
    const status = error?.response?.status
    messageError.value = toUnauthorizedMessage(status) || extractApiErrorMessage(error, 'Gagal memuat date override.')
  } finally {
    isLoadingOverrides.value = false
  }
}

function resetOverrideForm() {
  editingOverrideId.value = null
  overrideForm.date = today
  overrideForm.mode = 'available'
  overrideForm.start_time = ''
  overrideForm.end_time = ''
  overrideForm.note = ''
}

function startEditOverride(item: DateOverrideItem) {
  editingOverrideId.value = item.id
  overrideForm.date = item.date
  overrideForm.mode = item.override_type === 'AVAILABLE' ? 'available' : 'off'
  overrideForm.start_time = item.start_time?.slice(0, 5) || ''
  overrideForm.end_time = item.end_time?.slice(0, 5) || ''
  overrideForm.note = item.note || ''
}

async function saveOverride() {
  if (!canEditTimetable.value) return
  clearMessages()

  if (!overrideForm.date) {
    messageError.value = 'Tanggal override wajib diisi.'
    return
  }

  if (overrideForm.mode === 'available') {
    const timeError = validateTimeRange(overrideForm.start_time, overrideForm.end_time)
    if (timeError) {
      messageError.value = timeError
      return
    }
  }

  isSavingOverride.value = true
  const payload =
    overrideForm.mode === 'available'
      ? {
          date: overrideForm.date,
          is_available: true,
          start_time: overrideForm.start_time,
          end_time: overrideForm.end_time,
          note: overrideForm.note || undefined,
        }
      : {
          date: overrideForm.date,
          is_available: false,
          note: overrideForm.note || undefined,
        }

  try {
    if (editingOverrideId.value) {
      const { data } = await updateTherapistDateOverride(props.therapistId, editingOverrideId.value, payload)
      messageSuccess.value = data.message || 'Date override berhasil diperbarui.'
    } else {
      const { data } = await createTherapistDateOverride(props.therapistId, payload)
      messageSuccess.value = data.message || 'Date override berhasil ditambahkan.'
    }
    await loadOverrides()
    resetOverrideForm()
  } catch (error: any) {
    const status = error?.response?.status
    messageError.value = toUnauthorizedMessage(status) || extractApiErrorMessage(error, 'Gagal menyimpan date override.')
  } finally {
    isSavingOverride.value = false
  }
}

async function removeOverride(overrideId: number) {
  if (!canEditTimetable.value) return
  clearMessages()
  isDeletingOverride.value = overrideId
  try {
    const { data } = await deleteTherapistDateOverride(props.therapistId, overrideId)
    messageSuccess.value = data.message || 'Date override berhasil dihapus.'
    await loadOverrides()
  } catch (error: any) {
    const status = error?.response?.status
    messageError.value = toUnauthorizedMessage(status) || extractApiErrorMessage(error, 'Gagal menghapus date override.')
  } finally {
    isDeletingOverride.value = null
  }
}

async function loadResolvedTimetable() {
  if (!canViewTimetable.value) return
  clearMessages()

  const rangeError = validateDateRange(resolvedRange.start_date, resolvedRange.end_date)
  if (rangeError) {
    messageError.value = rangeError
    return
  }

  isLoadingResolved.value = true
  try {
    const { data } = await getTherapistResolvedTimetable(props.therapistId, {
      start_date: resolvedRange.start_date,
      end_date: resolvedRange.end_date,
    })
    resolvedItems.value = data.data.results || []
  } catch (error: any) {
    const status = error?.response?.status
    messageError.value = toUnauthorizedMessage(status) || extractApiErrorMessage(error, 'Gagal memuat resolved timetable.')
  } finally {
    isLoadingResolved.value = false
  }
}

function toDayLabel(dayOfWeek: number) {
  return DAYS.find((d) => d.value === dayOfWeek)?.label || '-'
}

onMounted(async () => {
  if (!canViewTimetable.value) return
  await loadWeekly()
  await loadOverrides()
  await loadResolvedTimetable()
})
</script>

<template>
  <div v-if="canViewTimetable" class="bg-white border rounded-lg p-6 space-y-4">
    <Typography variant="h5">Timetable Therapist</Typography>

    <div v-if="messageSuccess" class="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
      {{ messageSuccess }}
    </div>

    <div v-if="messageError" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      {{ messageError }}
    </div>

    <div class="flex flex-wrap gap-2">
      <Button data-testid="tab-weekly" :variant="activeTab === 'weekly' ? 'default' : 'outline'" @click="activeTab = 'weekly'">Weekly Template</Button>
      <Button data-testid="tab-overrides" :variant="activeTab === 'overrides' ? 'default' : 'outline'" @click="activeTab = 'overrides'">Date Overrides</Button>
      <Button data-testid="tab-resolved" :variant="activeTab === 'resolved' ? 'default' : 'outline'" @click="activeTab = 'resolved'">Resolved Timetable</Button>
    </div>

    <div v-if="activeTab === 'weekly'" class="space-y-4">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-4" data-testid="weekly-form">
        <div class="grid gap-2">
          <Typography variant="label">Hari</Typography>
          <select v-model.number="weeklyForm.day_of_week" :disabled="!canEditTimetable || isSavingWeekly" class="h-10 rounded-md border border-input bg-transparent px-3 text-sm outline-none">
            <option v-for="day in DAYS" :key="day.value" :value="day.value">{{ day.label }}</option>
          </select>
        </div>
        <div class="grid gap-2">
          <Typography variant="label">Jam Mulai</Typography>
          <Input v-model="weeklyForm.start_time" data-testid="weekly-start-time" type="time" :disabled="!canEditTimetable || isSavingWeekly" />
        </div>
        <div class="grid gap-2">
          <Typography variant="label">Jam Selesai</Typography>
          <Input v-model="weeklyForm.end_time" data-testid="weekly-end-time" type="time" :disabled="!canEditTimetable || isSavingWeekly" />
        </div>
        <div class="flex items-end gap-2">
          <label class="inline-flex items-center gap-2 text-sm text-grey-700">
            <input v-model="weeklyForm.is_active" type="checkbox" :disabled="!canEditTimetable || isSavingWeekly">
            Aktif
          </label>
        </div>
      </div>

      <div class="flex gap-2">
        <Button :disabled="!canEditTimetable || isSavingWeekly" @click="saveWeekly" data-testid="weekly-save-btn">
          {{ isSavingWeekly ? 'Menyimpan...' : editingWeeklyId ? 'Update Slot' : 'Tambah Slot' }}
        </Button>
        <Button v-if="editingWeeklyId" variant="outline" :disabled="isSavingWeekly" @click="resetWeeklyForm">Batal Edit</Button>
      </div>

      <div v-if="isLoadingWeekly" class="text-sm text-grey-500">Memuat weekly schedule...</div>

      <div v-else class="space-y-3" data-testid="weekly-list">
        <div v-for="group in groupedWeeklySlots" :key="group.value" class="rounded-lg border border-grey-200 p-3">
          <Typography variant="s2">{{ group.label }}</Typography>
          <div v-if="!group.slots.length" class="mt-2 text-sm text-grey-500">Belum ada slot.</div>
          <div v-else class="mt-2 space-y-2">
            <div v-for="slot in group.slots" :key="slot.id" class="flex flex-wrap items-center justify-between gap-2 rounded-md bg-grey-50 px-3 py-2 text-sm">
              <div>
                {{ slot.start_time.slice(0, 5) }} - {{ slot.end_time.slice(0, 5) }}
                <span class="ml-2 rounded-full px-2 py-0.5 text-xs" :class="slot.is_active ? 'bg-green-100 text-green-700' : 'bg-grey-200 text-grey-600'">
                  {{ slot.is_active ? 'Aktif' : 'Nonaktif' }}
                </span>
              </div>
              <div class="flex gap-2">
                <Button size="sm" variant="outline" :disabled="!canEditTimetable" @click="startEditWeekly(slot)">Edit</Button>
                <Button
                  size="sm"
                  variant="outline"
                  :disabled="!canEditTimetable || isDeletingWeekly === slot.id"
                  @click="removeWeekly(slot.id)"
                >
                  {{ isDeletingWeekly === slot.id ? 'Menghapus...' : 'Hapus' }}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="activeTab === 'overrides'" class="space-y-4">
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
          <Button variant="outline" :disabled="isLoadingOverrides" @click="loadOverrides" data-testid="overrides-filter-btn">
            {{ isLoadingOverrides ? 'Memuat...' : 'Filter' }}
          </Button>
        </div>
      </div>

      <div class="rounded-lg border border-grey-200 p-4 space-y-3" data-testid="override-form">
        <Typography variant="s2">Tambah / Edit Override</Typography>
        <div class="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div class="grid gap-2">
            <Typography variant="label">Tanggal</Typography>
            <Input v-model="overrideForm.date" data-testid="override-date" type="date" :disabled="!canEditTimetable || isSavingOverride" />
          </div>
          <div class="grid gap-2">
            <Typography variant="label">Mode</Typography>
            <select data-testid="override-mode" v-model="overrideForm.mode" :disabled="!canEditTimetable || isSavingOverride" class="h-10 rounded-md border border-input bg-transparent px-3 text-sm outline-none">
              <option value="available">Available Slot</option>
              <option value="off">Off-day</option>
            </select>
          </div>
          <div class="grid gap-2">
            <Typography variant="label">Jam Mulai</Typography>
            <Input v-model="overrideForm.start_time" data-testid="override-start-time" type="time" :disabled="overrideForm.mode === 'off' || !canEditTimetable || isSavingOverride" />
          </div>
          <div class="grid gap-2">
            <Typography variant="label">Jam Selesai</Typography>
            <Input v-model="overrideForm.end_time" data-testid="override-end-time" type="time" :disabled="overrideForm.mode === 'off' || !canEditTimetable || isSavingOverride" />
          </div>
        </div>

        <div class="grid gap-2">
          <Typography variant="label">Catatan</Typography>
          <Input v-model="overrideForm.note" :disabled="!canEditTimetable || isSavingOverride" placeholder="Opsional" />
        </div>

        <div class="flex gap-2">
          <Button :disabled="!canEditTimetable || isSavingOverride" @click="saveOverride" data-testid="override-save-btn">
            {{ isSavingOverride ? 'Menyimpan...' : editingOverrideId ? 'Update Override' : 'Tambah Override' }}
          </Button>
          <Button v-if="editingOverrideId" variant="outline" :disabled="isSavingOverride" @click="resetOverrideForm">Batal Edit</Button>
        </div>
      </div>

      <div v-if="isLoadingOverrides" class="text-sm text-grey-500">Memuat date overrides...</div>

      <div v-else class="space-y-2">
        <div v-if="!overrides.length" class="text-sm text-grey-500">Belum ada override pada rentang tanggal ini.</div>
        <div v-for="item in overrides" :key="item.id" class="rounded-md border border-grey-200 px-3 py-2 text-sm" data-testid="override-item">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>{{ item.date }}</strong>
              <span class="ml-2 rounded-full px-2 py-0.5 text-xs" :class="item.override_type === 'AVAILABLE' ? 'bg-primary-100 text-primary-700' : 'bg-red-100 text-red-700'">
                {{ item.override_type === 'AVAILABLE' ? 'AVAILABLE' : 'OFF' }}
              </span>
              <span v-if="item.override_type === 'AVAILABLE'" class="ml-2">{{ item.start_time?.slice(0, 5) }} - {{ item.end_time?.slice(0, 5) }}</span>
            </div>
            <div class="flex gap-2">
              <Button size="sm" variant="outline" :disabled="!canEditTimetable" @click="startEditOverride(item)">Edit</Button>
              <Button
                size="sm"
                variant="outline"
                :disabled="!canEditTimetable || isDeletingOverride === item.id"
                @click="removeOverride(item.id)"
              >
                {{ isDeletingOverride === item.id ? 'Menghapus...' : 'Hapus' }}
              </Button>
            </div>
          </div>
          <div v-if="item.note" class="mt-1 text-grey-600">{{ item.note }}</div>
        </div>
      </div>
    </div>

    <div v-else class="space-y-4">
      <div class="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]">
        <div class="grid gap-2">
          <Typography variant="label">Start Date</Typography>
          <Input v-model="resolvedRange.start_date" data-testid="resolved-start-date" type="date" />
        </div>
        <div class="grid gap-2">
          <Typography variant="label">End Date</Typography>
          <Input v-model="resolvedRange.end_date" data-testid="resolved-end-date" type="date" />
        </div>
        <div class="flex items-end">
          <Button variant="outline" :disabled="isLoadingResolved" @click="loadResolvedTimetable" data-testid="resolved-load-btn">
            {{ isLoadingResolved ? 'Memuat...' : 'Tampilkan' }}
          </Button>
        </div>
      </div>

      <div v-if="isLoadingResolved" class="text-sm text-grey-500">Memuat resolved timetable...</div>

      <div v-else data-testid="resolved-list" class="space-y-2">
        <div v-if="!resolvedItems.length" class="text-sm text-grey-500">Belum ada data timetable pada rentang ini.</div>
        <div v-for="item in resolvedItems" :key="item.date" class="rounded-md border border-grey-200 px-3 py-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <Typography variant="s2">{{ item.date }}</Typography>
            <span class="rounded-full px-2 py-0.5 text-xs" :class="item.source === 'override' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'">
              {{ item.source }}
            </span>
          </div>
          <div v-if="item.off" class="mt-2 text-sm font-semibold text-red-600">OFF</div>
          <ul v-else class="mt-2 space-y-1 text-sm text-grey-700">
            <li v-for="slot in item.slots" :key="`${item.date}-${slot.start_time}-${slot.end_time}`">
              {{ slot.start_time.slice(0, 5) }} - {{ slot.end_time.slice(0, 5) }}
            </li>
          </ul>
        </div>
      </div>
    </div>

    <Typography v-if="!canEditTimetable" variant="c1" color="text-grey-500">
      Mode read-only: hanya staff (admin/supervisor) yang dapat mengubah timetable.
    </Typography>
  </div>
</template>
