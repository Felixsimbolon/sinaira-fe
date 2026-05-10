<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const props = withDefaults(
  defineProps<{
    open: boolean
    itemName: string
    initialValue: number | null
    isFetching: boolean
    isSaving: boolean
    fetchError?: string
    serverErrors?: Record<string, string[]>
  }>(),
  {
    fetchError: '',
    serverErrors: () => ({}),
  },
)

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [value: number]
}>()

const thresholdInput = ref('')

const normalizedInput = computed(() => String(thresholdInput.value ?? '').trim())

watch(
  () => [props.open, props.initialValue],
  ([isOpen]) => {
    if (!isOpen) return
    thresholdInput.value =
      typeof props.initialValue === 'number' && Number.isFinite(props.initialValue)
        ? String(props.initialValue)
        : ''
  },
  { immediate: true },
)

const localValidationError = computed(() => {
  const raw = normalizedInput.value
  if (!raw) return 'Threshold wajib diisi.'
  if (!/^\d+$/.test(raw)) return 'Threshold harus bilangan bulat.'
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < 1) return 'Threshold minimal 1 hari.'
  return ''
})

const fieldError = computed(() => {
  const apiFieldErrors = props.serverErrors?.assignment_inactive_after_days
  if (Array.isArray(apiFieldErrors) && apiFieldErrors.length > 0) return apiFieldErrors[0]
  return localValidationError.value
})

const isSubmitDisabled = computed(() => {
  return !!localValidationError.value || props.isFetching || props.isSaving
})

function handleSubmit() {
  if (isSubmitDisabled.value) return
  emit('submit', Number(normalizedInput.value))
}
</script>

<template>
  <Dialog :open="open" @update:open="(v) => emit('update:open', v)">
    <DialogContent class="max-w-lg">
      <DialogHeader>
        <DialogTitle>Edit Threshold Inactive Assignment</DialogTitle>
        <DialogDescription>
          Atur threshold inactive assignment untuk item
          <span class="font-semibold text-grey-800">{{ itemName }}</span>.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-3">
        <div
          v-if="fetchError"
          class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {{ fetchError }}
        </div>

        <div class="space-y-1.5">
          <label for="threshold-inactive-days" class="text-sm font-medium text-grey-700">
            Threshold Inactive Assignment (hari)
          </label>
          <Input
            id="threshold-inactive-days"
            v-model="thresholdInput"
            type="number"
            min="1"
            step="1"
            inputmode="numeric"
            :disabled="isFetching || isSaving"
            placeholder="Contoh: 30"
            data-testid="threshold-input"
          />
          <p class="text-xs text-grey-500">
            Masa aktif assignment dihitung dari threshold item dikali quantity yang di-assign.
          </p>
          <p class="text-xs text-grey-500">
            Jika threshold 30 dan quantity 3, masa aktif efektif menjadi 90 hari.
          </p>
          <p v-if="fieldError" class="text-xs text-red-600" data-testid="threshold-field-error">
            {{ fieldError }}
          </p>
          <p v-if="isFetching" class="text-xs text-grey-500" data-testid="threshold-fetching">
            Memuat threshold saat ini...
          </p>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="isSaving"
          @click="emit('update:open', false)"
        >
          Batal
        </Button>
        <Button
          type="button"
          :disabled="isSubmitDisabled"
          data-testid="threshold-save"
          @click="handleSubmit"
        >
          {{ isSaving ? 'Menyimpan...' : 'Simpan' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
