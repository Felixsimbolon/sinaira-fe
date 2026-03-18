<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { DateOverrideItem, DateOverridePayload } from '@/types/therapistTimetable'
import { validateTimetableSlotTime } from '@/lib/timetable'

const props = withDefaults(
  defineProps<{
    editing?: DateOverrideItem | null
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
  submit: [payload: DateOverridePayload]
  cancel: []
}>()

const form = reactive<DateOverridePayload>({
  date: new Date().toISOString().slice(0, 10),
  override_type: 'AVAILABLE',
  start_time: '',
  end_time: '',
  is_active: true,
  note: '',
})

const formError = ref('')

watch(
  () => props.editing,
  (value) => {
    formError.value = ''
    if (!value) {
      form.date = new Date().toISOString().slice(0, 10)
      form.override_type = 'AVAILABLE'
      form.start_time = ''
      form.end_time = ''
      form.is_active = true
      form.note = ''
      return
    }

    form.date = value.date
    form.override_type = value.override_type
    form.start_time = value.start_time?.slice(0, 5) || ''
    form.end_time = value.end_time?.slice(0, 5) || ''
    form.is_active = value.is_active
    form.note = value.note || ''
  },
  { immediate: true },
)

function handleSubmit() {
  formError.value = ''

  const timeError = validateTimetableSlotTime(form.start_time, form.end_time, '07:00', '20:00')
  if (timeError) {
    formError.value = timeError
    return
  }

  emit('submit', {
    date: form.date,
    override_type: form.override_type,
    start_time: form.start_time,
    end_time: form.end_time,
    is_active: form.is_active,
    note: form.note || undefined,
  })
}
</script>

<template>
  <div class="rounded-lg border border-grey-200 p-4 space-y-3" data-testid="override-form">
    <Typography variant="s2">{{ editing ? 'Edit Date Override' : 'Tambah Date Override' }}</Typography>

    <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
      <div class="grid gap-2">
        <Typography variant="label">Tanggal</Typography>
        <Input v-model="form.date" type="date" :disabled="!canEdit || isSaving" data-testid="override-date" />
      </div>

      <div class="grid gap-2">
        <Typography variant="label">Tipe Override</Typography>
        <select v-model="form.override_type" :disabled="!canEdit || isSaving" class="h-10 rounded-md border border-input bg-transparent px-3 text-sm outline-none" data-testid="override-type">
          <option value="AVAILABLE">AVAILABLE</option>
          <option value="UNAVAILABLE">UNAVAILABLE</option>
        </select>
      </div>

      <div class="flex items-end">
        <label class="inline-flex items-center gap-2 text-sm text-grey-700">
          <input v-model="form.is_active" type="checkbox" :disabled="!canEdit || isSaving">
          Aktif
        </label>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div class="grid gap-2">
        <Typography variant="label">Jam Mulai</Typography>
        <Input v-model="form.start_time" type="time" step="1800" :disabled="!canEdit || isSaving" data-testid="override-start-time" />
      </div>
      <div class="grid gap-2">
        <Typography variant="label">Jam Selesai</Typography>
        <Input v-model="form.end_time" type="time" step="1800" :disabled="!canEdit || isSaving" data-testid="override-end-time" />
      </div>
    </div>

    <Typography v-if="formError" variant="c1" color="text-red-500">
      {{ formError }}
    </Typography>

    <div class="grid gap-2">
      <Typography variant="label">Catatan</Typography>
      <Input v-model="form.note" :disabled="!canEdit || isSaving" placeholder="Opsional" />
    </div>

    <div class="flex gap-2">
      <Button :disabled="!canEdit || isSaving" @click="handleSubmit" data-testid="override-save-btn">
        {{ isSaving ? 'Menyimpan...' : editing ? 'Update Override' : 'Tambah Override' }}
      </Button>
      <Button v-if="editing" variant="outline" :disabled="isSaving" @click="emit('cancel')">Batal</Button>
    </div>
  </div>
</template>
