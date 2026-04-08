<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { createSupplyRequest, getActiveInventoryItems } from '@/api/supplyRequests'
import { extractApiErrorMessage } from '@/lib/apiError'
import type { InventoryItemOption } from '@/types/supplyRequest'

const router = useRouter()

const isLoadingItems = ref(false)
const isSubmitting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const inventoryItems = ref<InventoryItemOption[]>([])

const form = reactive({
  item_id: '',
  quantity: '1',
  reason: '',
})

const fieldErrors = reactive({
  item_id: '',
  quantity: '',
  reason: '',
})

function resetFieldErrors() {
  fieldErrors.item_id = ''
  fieldErrors.quantity = ''
  fieldErrors.reason = ''
}

function validateForm(): boolean {
  resetFieldErrors()
  let isValid = true

  if (!form.item_id) {
    fieldErrors.item_id = 'Item inventori wajib dipilih.'
    isValid = false
  }

  if (!form.quantity) {
    fieldErrors.quantity = 'Quantity wajib diisi.'
    isValid = false
  } else {
    const qty = Number(form.quantity)
    if (Number.isNaN(qty) || qty <= 0) {
      fieldErrors.quantity = 'Quantity harus lebih dari 0.'
      isValid = false
    }
  }

  if (!form.reason.trim()) {
    fieldErrors.reason = 'Reason wajib diisi.'
    isValid = false
  }

  return isValid
}

async function loadInventoryItems() {
  isLoadingItems.value = true
  errorMessage.value = ''

  try {
    const { data } = await getActiveInventoryItems()
    inventoryItems.value = data
  } catch (error: any) {
    errorMessage.value = extractApiErrorMessage(error, 'Gagal memuat item inventori aktif.')
  } finally {
    isLoadingItems.value = false
  }
}

async function submitForm() {
  errorMessage.value = ''
  successMessage.value = ''

  if (!validateForm()) {
    errorMessage.value = 'Mohon periksa kembali field yang belum valid.'
    return
  }

  isSubmitting.value = true

  try {
    await createSupplyRequest({
      item_id: Number(form.item_id),
      quantity: Number(form.quantity),
      reason: form.reason.trim(),
    })

    successMessage.value = 'Permintaan alat berhasil dibuat.'

    setTimeout(() => {
      router.push('/admin/my-supply-requests')
    }, 900)
  } catch (error: any) {
    errorMessage.value = extractApiErrorMessage(error, 'Gagal mengirim supply request.')
  } finally {
    isSubmitting.value = false
  }
}

onMounted(loadInventoryItems)
</script>

<template>
  <div class="space-y-6 p-8">
    <div class="flex items-center justify-between">
      <div>
        <Typography variant="h4">Buat Supply Request</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Ajukan kebutuhan alat agar dapat diproses supervisor.
        </Typography>
      </div>
      <Button variant="outline" @click="router.push('/admin/my-supply-requests')">Kembali</Button>
    </div>

    <div v-if="isLoadingItems" class="rounded-lg border bg-white px-4 py-8 text-center">
      <Typography variant="b3" color="text-grey-500">Memuat item inventori...</Typography>
    </div>

    <form v-else class="space-y-5 rounded-lg border bg-white p-6" @submit.prevent="submitForm">
      <div class="space-y-2">
        <Typography variant="label">Item Inventori <span class="text-red-500">*</span></Typography>
        <select
          v-model="form.item_id"
          class="h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
        >
          <option value="">Pilih item inventori aktif</option>
          <option v-for="item in inventoryItems" :key="item.id" :value="String(item.id)">
            {{ item.name }}
          </option>
        </select>
        <Typography v-if="fieldErrors.item_id" variant="c1" color="text-red-500">{{ fieldErrors.item_id }}</Typography>
      </div>

      <div class="space-y-2">
        <Typography variant="label">Quantity <span class="text-red-500">*</span></Typography>
        <Input v-model="form.quantity" type="number" min="1" step="1" placeholder="Masukkan jumlah alat" />
        <Typography v-if="fieldErrors.quantity" variant="c1" color="text-red-500">{{ fieldErrors.quantity }}</Typography>
      </div>

      <div class="space-y-2">
        <Typography variant="label">Reason <span class="text-red-500">*</span></Typography>
        <Textarea v-model="form.reason" :rows="4" placeholder="Tulis alasan permintaan alat" />
        <Typography v-if="fieldErrors.reason" variant="c1" color="text-red-500">{{ fieldErrors.reason }}</Typography>
      </div>

      <div v-if="successMessage" class="rounded-lg border border-green-200 bg-green-50 px-4 py-3">
        <Typography variant="b3" color="text-green-700">{{ successMessage }}</Typography>
      </div>

      <div v-if="errorMessage" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
        <Typography variant="b3" color="text-red-700">{{ errorMessage }}</Typography>
      </div>

      <div class="flex justify-end">
        <Button type="submit" :disabled="isSubmitting">
          {{ isSubmitting ? 'Mengirim...' : 'Submit' }}
        </Button>
      </div>
    </form>
  </div>
</template>
