<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { WeeklyAvailabilityPayload, WeeklyScheduleSlot } from '@/types/therapistTimetable'
import { validateTimetableSlotTime } from '@/lib/timetable'

const props = withDefaults(
  defineProps<{
    editing?: WeeklyScheduleSlot | null
    isSaving?: boolean
    canEdit?: boolean
  }>(),
  {
    editing: null,
    isSaving: false,
    canEdit: false,
  },
)

const emit = defineEmits<{
  submit: [payload: WeeklyAvailabilityPayload]
  cancel: []
}>()

const form = reactive<WeeklyAvailabilityPayload>({
  day_of_week: 0,
  start_time: '',
  end_time: '',
  is_active: true,
})

const formError = ref('')

watch(
  () => props.editing,
  (value) => {
    formError.value = ''
    if (!value) {
      form.day_of_week = 0
      form.start_time = ''
      form.end_time = ''
      form.is_active = true
      return
    }

    form.day_of_week = value.day_of_week
    form.start_time = value.start_time.slice(0, 5)
    form.end_time = value.end_time.slice(0, 5)
    form.is_active = value.is_active
  },
  { immediate: true },
)

const dayOptions = [
  { value: 0, label: 'Senin' },
  { value: 1, label: 'Selasa' },
  { value: 2, label: 'Rabu' },
  { value: 3, label: 'Kamis' },
  { value: 4, label: 'Jumat' },
  { value: 5, label: 'Sabtu' },
  { value: 6, label: 'Minggu' },
]

function handleSubmit() {
  formError.value = ''

  const timeError = validateTimetableSlotTime(form.start_time, form.end_time, '07:00', '20:00')
  if (timeError) {
    formError.value = timeError
    return
  }

  emit('submit', {
    day_of_week: form.day_of_week,
    start_time: form.start_time,
    end_time: form.end_time,
    is_active: form.is_active,
  })
}
</script>

<template>
  <div class="rounded-lg border border-grey-200 p-4 space-y-3" data-testid="weekly-form">
    <Typography variant="s2">{{ editing ? 'Edit Weekly Availability' : 'Tambah Weekly Availability' }}</Typography>

    <div class="grid grid-cols-1 gap-3 md:grid-cols-4">
      <div class="grid gap-2">
        <Typography variant="label">Hari</Typography>
        <select v-model.number="form.day_of_week" :disabled="!canEdit || isSaving" class="h-10 rounded-md border border-input bg-transparent px-3 text-sm outline-none">
          <option v-for="day in dayOptions" :key="day.value" :value="day.value">{{ day.label }}</option>
        </select>
      </div>

      <div class="grid gap-2">
        <Typography variant="label">Jam Mulai</Typography>
        <Input v-model="form.start_time" type="time" step="1800" :disabled="!canEdit || isSaving" data-testid="weekly-start-time" />
      </div>

      <div class="grid gap-2">
        <Typography variant="label">Jam Selesai</Typography>
        <Input v-model="form.end_time" type="time" step="1800" :disabled="!canEdit || isSaving" data-testid="weekly-end-time" />
      </div>

      <div class="flex items-end">
        <label class="inline-flex items-center gap-2 text-sm text-grey-700">
          <input v-model="form.is_active" type="checkbox" :disabled="!canEdit || isSaving">
          Aktif
        </label>
      </div>
    </div>

    <Typography v-if="formError" variant="c1" color="text-red-500">
      {{ formError }}
    </Typography>

    <div class="flex gap-2">
      <Button :disabled="!canEdit || isSaving" @click="handleSubmit" data-testid="weekly-save-btn">
        {{ isSaving ? 'Menyimpan...' : editing ? 'Update Weekly' : 'Tambah Weekly' }}
      </Button>
      <Button v-if="editing" variant="outline" :disabled="isSaving" @click="emit('cancel')">Batal</Button>
    </div>
  </div>
</template>
