<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import type { AxiosError } from 'axios'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  getLayananKategoriList,
  createLayananKategori,
} from '@/api/layanan'
import type { LayananKategori, Layanan } from '@/types/layanan'

const props = defineProps<{
  mode?: 'create' | 'edit'
  isLoading?: boolean
  serverErrors?: Record<string, string[]>
  initial?: Partial<Omit<Layanan, 'kategori' | 'id' | 'created_at' | 'updated_at'>>
}>()

const emit = defineEmits<{
  submit: [data: {
    kategori_id: string
    nama: string
    durasi_menit: number
    deskripsi: string | null
    harga: number
    is_active: boolean
  }]
  cancel: []
}>()

// ── Form state ────────────────────────────────────────────────────
const form = ref({
  kategori_id: '',
  nama: '',
  durasi_menit: '' as number | '',
  deskripsi: '',
  harga: '' as number | '',
  is_active: true,
})

const touched = ref({
  kategori_id: false,
  nama: false,
  durasi_menit: false,
  harga: false,
})

// ── Kategori ──────────────────────────────────────────────────────
const kategoriList = ref<LayananKategori[]>([])
const newKategoriName = ref('')
const isAddingKategori = ref(false)
const isKategoriLoading = ref(false)
const kategoriError = ref('')

async function loadKategori() {
  try {
    const { data } = await getLayananKategoriList()
    kategoriList.value = data
  } catch {
    // silent
  }
}

onMounted(loadKategori)

async function handleAddKategori() {
  const name = newKategoriName.value.trim()
  if (!name) return

  isKategoriLoading.value = true
  kategoriError.value = ''
  try {
    const { data } = await createLayananKategori({ nama: name })
    kategoriList.value.push(data)
    form.value.kategori_id = data.id
    newKategoriName.value = ''
    isAddingKategori.value = false
  } catch (err) {
    const axiosErr = err as AxiosError<{ nama?: string[] }>
    kategoriError.value = axiosErr.response?.data?.nama?.[0] ?? 'Gagal menambahkan kategori.'
  } finally {
    isKategoriLoading.value = false
  }
}

// ── Prefill in edit mode ──────────────────────────────────────────
watch(
  () => props.initial,
  (val) => {
    if (!val) return
    form.value = {
      kategori_id: val.kategori_id ?? '',
      nama: val.nama ?? '',
      durasi_menit: val.durasi_menit ?? '',
      deskripsi: val.deskripsi ?? '',
      harga: val.harga ?? '',
      is_active: val.is_active ?? true,
    }
  },
  { immediate: true },
)

// ── Validation ────────────────────────────────────────────────────
const validationErrors = computed(() => {
  const errors: Record<string, string> = {}
  if (touched.value.kategori_id && !form.value.kategori_id)
    errors.kategori_id = 'Kategori wajib dipilih.'
  if (touched.value.nama && !form.value.nama.trim())
    errors.nama = 'Nama layanan wajib diisi.'
  if (touched.value.durasi_menit && (!form.value.durasi_menit || Number(form.value.durasi_menit) <= 0))
    errors.durasi_menit = 'Durasi harus lebih dari 0 menit.'
  if (touched.value.harga && (!form.value.harga || Number(form.value.harga) <= 0))
    errors.harga = 'Harga harus lebih dari 0.'
  return errors
})

function getError(field: string): string {
  return (
    validationErrors.value[field] ??
    (props.serverErrors?.[field]?.[0] ?? '')
  )
}

function touchAll() {
  touched.value = { kategori_id: true, nama: true, durasi_menit: true, harga: true }
}

function isValid(): boolean {
  return (
    !!form.value.kategori_id &&
    !!form.value.nama.trim() &&
    Number(form.value.durasi_menit) > 0 &&
    Number(form.value.harga) > 0
  )
}

function handleSubmit() {
  touchAll()
  if (!isValid()) return
  emit('submit', {
    kategori_id: form.value.kategori_id,
    nama: form.value.nama.trim(),
    durasi_menit: Number(form.value.durasi_menit),
    deskripsi: form.value.deskripsi.trim() || null,
    harga: Number(form.value.harga),
    is_active: form.value.is_active,
  })
}
</script>

<template>
  <form class="space-y-5" @submit.prevent="handleSubmit">
    <!-- Kategori -->
    <div class="space-y-1.5">
      <label class="text-sm font-medium">Kategori <span class="text-red-500">*</span></label>

      <div class="flex gap-2">
        <Select
          v-model="form.kategori_id"
          @update:model-value="touched.kategori_id = true"
        >
          <SelectTrigger class="flex-1">
            <SelectValue placeholder="Pilih kategori..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="k in kategoriList"
              :key="k.id"
              :value="k.id"
            >
              {{ k.nama }}
            </SelectItem>
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="outline"
          size="sm"
          class="shrink-0"
          @click="isAddingKategori = !isAddingKategori"
        >
          + Kategori Baru
        </Button>
      </div>

      <!-- Inline add kategori -->
      <div v-if="isAddingKategori" class="flex gap-2 pt-1">
        <Input
          v-model="newKategoriName"
          placeholder="Nama kategori baru..."
          class="flex-1"
          @keydown.enter.prevent="handleAddKategori"
        />
        <Button
          type="button"
          size="sm"
          :disabled="isKategoriLoading || !newKategoriName.trim()"
          @click="handleAddKategori"
        >
          Tambah
        </Button>
        <Button type="button" size="sm" variant="ghost" @click="isAddingKategori = false">
          Batal
        </Button>
      </div>
      <p v-if="kategoriError" class="text-xs text-red-500">{{ kategoriError }}</p>
      <p v-else-if="getError('kategori_id')" class="text-xs text-red-500">{{ getError('kategori_id') }}</p>
    </div>

    <!-- Nama -->
    <div class="space-y-1.5">
      <label class="text-sm font-medium">Nama Layanan <span class="text-red-500">*</span></label>
      <Input
        v-model="form.nama"
        placeholder="Contoh: Body Massage 60 minutes"
        @blur="touched.nama = true"
      />
      <p v-if="getError('nama')" class="text-xs text-red-500">{{ getError('nama') }}</p>
    </div>

    <!-- Durasi + Harga (2 kolom) -->
    <div class="grid grid-cols-2 gap-4">
      <div class="space-y-1.5">
        <label class="text-sm font-medium">Durasi (menit) <span class="text-red-500">*</span></label>
        <Input
          v-model.number="form.durasi_menit"
          type="number"
          min="1"
          placeholder="60"
          @blur="touched.durasi_menit = true"
        />
        <p v-if="getError('durasi_menit')" class="text-xs text-red-500">{{ getError('durasi_menit') }}</p>
      </div>

      <div class="space-y-1.5">
        <label class="text-sm font-medium">Harga (Rp) <span class="text-red-500">*</span></label>
        <Input
          v-model.number="form.harga"
          type="number"
          min="1"
          placeholder="135000"
          @blur="touched.harga = true"
        />
        <p v-if="getError('harga')" class="text-xs text-red-500">{{ getError('harga') }}</p>
      </div>
    </div>

    <!-- Deskripsi (opsional) -->
    <div class="space-y-1.5">
      <label class="text-sm font-medium">
        Deskripsi
        <span class="text-grey-400 font-normal text-xs ml-1">(opsional)</span>
      </label>
      <textarea
        v-model="form.deskripsi"
        rows="3"
        placeholder="Deskripsi singkat tentang layanan ini..."
        class="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
      />
    </div>

    <div class="rounded-lg border border-grey-200 bg-grey-50 p-3">
      <label class="inline-flex items-center gap-2 text-sm font-medium text-grey-700">
        <input
          v-model="form.is_active"
          type="checkbox"
          class="size-4 rounded border-grey-300"
        />
        Aktifkan layanan ini (muncul di dropdown form pesanan)
      </label>
    </div>

    <!-- Actions -->
    <div class="flex justify-end gap-2 pt-2">
      <Button type="button" variant="outline" @click="emit('cancel')">Batal</Button>
      <Button type="submit" :disabled="isLoading">
        {{ isLoading ? 'Menyimpan...' : (mode === 'edit' ? 'Simpan Perubahan' : 'Tambah Layanan') }}
      </Button>
    </div>
  </form>
</template>
