<script setup lang="ts">
import { ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  INVENTORY_KATEGORI_OPTIONS,
  INVENTORY_LOKASI_OPTIONS,
} from '@/constants/inventoryChoices'
import type { InventoryPayload } from '@/types/inventory'

const props = defineProps<{
  mode: 'create' | 'edit'
  isLoading: boolean
  serverErrors?: Record<string, string[]>
  initial?: Partial<InventoryPayload> | null
}>()

const emit = defineEmits<{
  (e: 'submit', payload: InventoryPayload): void
  (e: 'cancel'): void
}>()

const namaBarang = ref('')
const kategori = ref('')
const lokasi = ref('')
const jumlahStok = ref('')
const thresholdMinimum = ref('')
const keterangan = ref('')
const clientError = ref('')

watch(
  () => props.initial,
  (v) => {
    if (!v) return
    namaBarang.value = v.nama_barang ?? ''
    kategori.value = v.kategori ?? ''
    lokasi.value = v.lokasi ?? ''
    jumlahStok.value = v.jumlah_stok != null ? String(v.jumlah_stok) : ''
    thresholdMinimum.value = v.threshold_minimum != null ? String(v.threshold_minimum) : ''
    keterangan.value = v.keterangan ?? ''
  },
  { immediate: true },
)

function fieldError(field: string): string {
  const errs = props.serverErrors?.[field]
  return errs?.[0] ?? ''
}

function validate(): InventoryPayload | null {
  clientError.value = ''
  if (!namaBarang.value.trim()) {
    clientError.value = 'Nama barang wajib diisi.'
    return null
  }
  if (!kategori.value) {
    clientError.value = 'Kategori wajib dipilih.'
    return null
  }
  if (!lokasi.value) {
    clientError.value = 'Lokasi wajib dipilih.'
    return null
  }
  const j = parseInt(String(jumlahStok.value), 10)
  const t = parseInt(String(thresholdMinimum.value), 10)
  if (Number.isNaN(j) || Number.isNaN(t)) {
    clientError.value = 'Jumlah stok dan threshold harus berupa angka.'
    return null
  }
  if (j < 0 || t < 0) {
    clientError.value = 'Jumlah stok dan threshold tidak boleh negatif.'
    return null
  }
  return {
    nama_barang: namaBarang.value.trim(),
    kategori: kategori.value,
    lokasi: lokasi.value,
    jumlah_stok: j,
    threshold_minimum: t,
    keterangan: keterangan.value.trim(),
  }
}

function onSubmit() {
  const payload = validate()
  if (!payload) return
  emit('submit', payload)
}
</script>

<template>
  <form class="space-y-4" @submit.prevent="onSubmit">
    <div v-if="clientError" class="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {{ clientError }}
    </div>

    <div class="space-y-2">
      <label class="text-sm font-medium text-grey-800">Nama Barang</label>
      <Input v-model="namaBarang" placeholder="Contoh: Massage Oil, Jepit Rambut" />
      <p v-if="fieldError('nama_barang')" class="text-xs text-red-600">{{ fieldError('nama_barang') }}</p>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-2">
        <label class="text-sm font-medium text-grey-800">Kategori</label>
        <select
          v-model="kategori"
          class="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
        >
          <option disabled value="">Pilih kategori</option>
          <option v-for="k in INVENTORY_KATEGORI_OPTIONS" :key="k" :value="k">
            {{ k }}
          </option>
        </select>
        <p v-if="fieldError('kategori')" class="text-xs text-red-600">{{ fieldError('kategori') }}</p>
      </div>
      <div class="space-y-2">
        <label class="text-sm font-medium text-grey-800">Lokasi</label>
        <select
          v-model="lokasi"
          class="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
        >
          <option disabled value="">Pilih lokasi</option>
          <option v-for="loc in INVENTORY_LOKASI_OPTIONS" :key="loc" :value="loc">
            {{ loc }}
          </option>
        </select>
        <p v-if="fieldError('lokasi')" class="text-xs text-red-600">{{ fieldError('lokasi') }}</p>
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-2">
        <label class="text-sm font-medium text-grey-800">Jumlah Stok</label>
        <Input v-model="jumlahStok" type="number" min="0" step="1" placeholder="0" />
        <p v-if="fieldError('jumlah_stok')" class="text-xs text-red-600">{{ fieldError('jumlah_stok') }}</p>
      </div>
      <div class="space-y-2">
        <label class="text-sm font-medium text-grey-800">Threshold Minimum</label>
        <Input v-model="thresholdMinimum" type="number" min="0" step="1" placeholder="0" />
        <p v-if="fieldError('threshold_minimum')" class="text-xs text-red-600">{{ fieldError('threshold_minimum') }}</p>
      </div>
    </div>

    <div class="space-y-2">
      <label class="text-sm font-medium text-grey-800">Keterangan <span class="font-normal text-grey-500">(opsional)</span></label>
      <textarea
        v-model="keterangan"
        rows="3"
        placeholder="Catatan tambahan..."
        class="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground"
      />
      <p v-if="fieldError('keterangan')" class="text-xs text-red-600">{{ fieldError('keterangan') }}</p>
    </div>

    <div class="flex justify-end gap-2 pt-2">
      <Button type="button" variant="outline" :disabled="isLoading" @click="emit('cancel')">Batal</Button>
      <Button type="submit" class="bg-primary-800 hover:bg-primary-900" :disabled="isLoading">
        {{ isLoading ? 'Menyimpan...' : mode === 'create' ? 'Simpan' : 'Perbarui' }}
      </Button>
    </div>
  </form>
</template>
