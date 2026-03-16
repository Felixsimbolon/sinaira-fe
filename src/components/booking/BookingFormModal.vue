<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Typography from '@/components/common/Typography.vue'
import { adminCreateBooking, geocodeBookingAddress, parseWhatsappMessage } from '@/api/booking'
import { extractApiErrorMessage } from '@/lib/apiError'
import type { BookingCreatePayload } from '@/types/booking'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'created'): void
}>()

// ── Indonesian month mapping ───────────────────────────────────────
const MONTH_MAP: Record<string, string> = {
  januari: '01', februari: '02', maret: '03', april: '04',
  mei: '05', juni: '06', juli: '07', agustus: '08',
  september: '09', oktober: '10', november: '11', desember: '12',
}

function normalizeLatLng(value: number | string | undefined) {
  if (value === '' || value === undefined) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

function parseIndonesianDate(raw: string): string {
  const parts = raw.trim().split(/\s+/)
  if (parts.length < 3) return ''
  const day = parts[0]!.padStart(2, '0')
  const month = MONTH_MAP[parts[1]!.toLowerCase()]
  const year = parts[2]
  if (!month || !year) return ''
  return `${year}-${month}-${day}`
}

// ── State ──────────────────────────────────────────────────────────
const whatsappMessage = ref('')
const isParsing = ref(false)
const parseError = ref('')
const isSubmitting = ref(false)
const isGeocoding = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const form = reactive<BookingCreatePayload>({
  nama: '',
  alamat: '',
  kelurahan: '',
  kecamatan: '',
  kota: '',
  latitude: '',
  longitude: '',
  no_hp: '',
  tgl_treatment: '',
  jam_treatment: '',
  perawatan_pilihan: '',
  aromatherapy_oil: 'JASMINE',
  kondisi_khusus: '',
  tahu_dari: '',
  notes: '',
  voucher_code: '',
})

const isFormDirty = computed(() =>
  form.nama !== '' ||
  form.alamat !== '' ||
  form.kelurahan !== '' ||
  form.kecamatan !== '' ||
  form.kota !== '' ||
  String(form.latitude ?? '') !== '' ||
  String(form.longitude ?? '') !== '' ||
  form.no_hp !== '' ||
  form.tgl_treatment !== '' ||
  form.jam_treatment !== '' ||
  form.perawatan_pilihan !== '' ||
  form.kondisi_khusus !== '' ||
  form.tahu_dari !== '' ||
  form.notes !== '' ||
  form.voucher_code !== '',
)

function resetState() {
  whatsappMessage.value = ''
  isParsing.value = false
  parseError.value = ''
  isSubmitting.value = false
  errorMessage.value = ''
  successMessage.value = ''
  Object.assign(form, {
    nama: '',
    alamat: '',
    kelurahan: '',
    kecamatan: '',
    kota: '',
    latitude: '',
    longitude: '',
    no_hp: '',
    tgl_treatment: '',
    jam_treatment: '',
    perawatan_pilihan: '',
    aromatherapy_oil: 'JASMINE',
    kondisi_khusus: '',
    tahu_dari: '',
    notes: '',
    voucher_code: '',
  })
}

async function handleGeocode() {
  errorMessage.value = ''

  if (!form.alamat.trim() || !form.kota.trim()) {
    errorMessage.value = 'Alamat dan kota wajib diisi sebelum cari koordinat.'
    return
  }

  isGeocoding.value = true
  try {
    const { data } = await geocodeBookingAddress({
      alamat: form.alamat,
      kelurahan: form.kelurahan,
      kecamatan: form.kecamatan,
      kota: form.kota,
    })
    form.latitude = data.data.latitude
    form.longitude = data.data.longitude
  } catch (error: any) {
    errorMessage.value = extractApiErrorMessage(error, 'Gagal mencari koordinat alamat.')
  } finally {
    isGeocoding.value = false
  }
}

function handleOpenChange(value: boolean) {
  if (!value && isFormDirty.value) {
    const confirmed = window.confirm('Form memiliki data yang belum disimpan. Yakin ingin menutup?')
    if (!confirmed) return
  }
  if (!value) resetState()
  emit('update:open', value)
}

// ── Parse WhatsApp ─────────────────────────────────────────────────
async function handleParse() {
  parseError.value = ''

  if (!whatsappMessage.value.trim()) {
    parseError.value = 'Teks WhatsApp tidak boleh kosong.'
    return
  }

  isParsing.value = true

  try {
    const { data } = await parseWhatsappMessage(whatsappMessage.value)

    if (data.nama) form.nama = data.nama
    if (data.alamat) form.alamat = data.alamat
    if (data.kota) form.kota = data.kota
    if (data.no_hp) form.no_hp = data.no_hp
    if (data.perawatan_pilihan) form.perawatan_pilihan = data.perawatan_pilihan
    if (data.kondisi_khusus) form.kondisi_khusus = data.kondisi_khusus
    if (data.tahu_dari) form.tahu_dari = data.tahu_dari

    // Parse Indonesian date
    if (data.tgl_treatment) {
      const parsed = parseIndonesianDate(data.tgl_treatment)
      form.tgl_treatment = parsed || data.tgl_treatment
    }

    // Convert "10.00" → "10:00"
    if (data.jam_treatment) {
      form.jam_treatment = data.jam_treatment.replace('.', ':')
    }

    // Map aromatherapy oil enum
    if (data.aromatherapy_oil) {
      const upper = data.aromatherapy_oil.toUpperCase()
      if (['JASMINE', 'LAVENDER', 'ROSE', 'SANDALWOOD'].includes(upper)) {
        form.aromatherapy_oil = upper as BookingCreatePayload['aromatherapy_oil']
      }
    }

    whatsappMessage.value = ''
  } catch (error: any) {
    console.error('Parse WhatsApp error:', error)
    const msg = error?.response?.data?.error
    parseError.value = typeof msg === 'string' ? msg : 'Gagal melakukan parse pesan WhatsApp.'
  } finally {
    isParsing.value = false
  }
}

// ── Validation helpers ─────────────────────────────────────────────
function isValidTimeFormat(value: string) {
  if (!/^\d{2}:\d{2}$/.test(value)) return false
  const parts = value.split(':').map(Number)
  const h = parts[0] ?? -1
  const m = parts[1] ?? -1
  return h >= 0 && h <= 23 && m >= 0 && m <= 59
}

function validate(): string | null {
  if (!form.nama.trim()) return 'Nama wajib diisi.'
  if (!form.alamat.trim()) return 'Alamat wajib diisi.'
  if (!form.kota.trim()) return 'Kota wajib diisi.'
  if (!form.no_hp.trim()) return 'No. HP wajib diisi.'
  if (!/^\+?\d{10,15}$/.test(form.no_hp.replace(/\s/g, '')))
    return 'No. HP harus berisi 10–15 digit angka.'
  if (!form.tgl_treatment) return 'Tanggal treatment wajib diisi.'
  if (!form.jam_treatment) return 'Jam treatment wajib diisi.'
  if (!isValidTimeFormat(form.jam_treatment))
    return 'Jam treatment harus format HH:MM (contoh 14:30).'
  if (!form.perawatan_pilihan.trim()) return 'Perawatan pilihan wajib diisi.'
  return null
}

// ── Submit ─────────────────────────────────────────────────────────
async function handleSubmit() {
  errorMessage.value = ''
  successMessage.value = ''

  const validationError = validate()
  if (validationError) {
    errorMessage.value = validationError
    return
  }

  isSubmitting.value = true

  try {
    await adminCreateBooking({
      ...form,
      latitude: normalizeLatLng(form.latitude),
      longitude: normalizeLatLng(form.longitude),
    })
    successMessage.value = 'Booking berhasil dibuat!'
    emit('created')
    setTimeout(() => {
      resetState()
      emit('update:open', false)
    }, 800)
  } catch (error: any) {
    errorMessage.value = extractApiErrorMessage(error, 'Gagal membuat booking.')
  } finally {
    isSubmitting.value = false
  }
}

// Reset state when dialog closes externally
watch(() => props.open, (val) => {
  if (!val) resetState()
})
</script>

<template>
  <Dialog :open="open" @update:open="handleOpenChange">
    <DialogContent class="max-w-2xl">
      <DialogHeader>
        <DialogTitle>Add Booking</DialogTitle>
        <DialogDescription>Buat booking baru melalui form atau parse dari pesan WhatsApp.</DialogDescription>
      </DialogHeader>

      <div class="space-y-6 overflow-y-auto px-6 py-4">
        <!-- Parse WhatsApp section -->
        <div class="space-y-3 rounded-lg border border-grey-200 bg-grey-50 p-4">
          <Typography variant="s2">Parse from WhatsApp</Typography>
          <textarea
            v-model="whatsappMessage"
            rows="4"
            placeholder="Paste pesan WhatsApp pelanggan di sini..."
            class="w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:ring-1 focus:ring-ring"
          />
          <div v-if="parseError" class="text-sm text-red-600">{{ parseError }}</div>
          <div class="flex justify-end">
            <Button type="button" size="sm" :disabled="isParsing" @click="handleParse">
              {{ isParsing ? 'Parsing...' : 'Parse Chat' }}
            </Button>
          </div>
        </div>

        <!-- Booking form fields -->
        <div class="grid grid-cols-1 gap-4">
          <div class="grid gap-4 md:grid-cols-2">
            <div class="grid gap-2">
              <Typography variant="label">Nama <span class="text-red-500">*</span></Typography>
              <Input v-model="form.nama" required class="h-11" />
            </div>

            <div class="grid gap-2">
              <Typography variant="label">Kota <span class="text-red-500">*</span></Typography>
              <Input v-model="form.kota" required class="h-11" />
            </div>
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Alamat <span class="text-red-500">*</span></Typography>
            <Input v-model="form.alamat" required class="h-11" />
          </div>

          <div class="grid gap-4 md:grid-cols-2">
            <div class="grid gap-2">
              <Typography variant="label">Kelurahan</Typography>
              <Input v-model="form.kelurahan" class="h-11" />
            </div>
            <div class="grid gap-2">
              <Typography variant="label">Kecamatan</Typography>
              <Input v-model="form.kecamatan" class="h-11" />
            </div>
          </div>

          <div class="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
            <div class="grid gap-2">
              <Typography variant="label">Latitude</Typography>
              <Input v-model="form.latitude" type="number" step="any" class="h-11" />
            </div>
            <div class="grid gap-2">
              <Typography variant="label">Longitude</Typography>
              <Input v-model="form.longitude" type="number" step="any" class="h-11" />
            </div>
            <div class="flex items-end">
              <Button type="button" variant="outline" :disabled="isGeocoding" @click="handleGeocode">
                {{ isGeocoding ? 'Mencari...' : 'Cari Koordinat' }}
              </Button>
            </div>
          </div>

          <div class="grid gap-2">
            <Typography variant="label">No. HP <span class="text-red-500">*</span></Typography>
            <Input v-model="form.no_hp" placeholder="+628123456789" required class="h-11" />
          </div>

          <div class="grid gap-4 md:grid-cols-2">
            <div class="grid gap-2">
              <Typography variant="label">Tgl Treatment <span class="text-red-500">*</span></Typography>
              <Input v-model="form.tgl_treatment" type="date" required class="h-11" />
            </div>
            <div class="grid gap-2">
              <Typography variant="label">Jam Treatment <span class="text-red-500">*</span></Typography>
              <Input
                v-model="form.jam_treatment"
                type="text"
                inputmode="numeric"
                placeholder="HH:MM (contoh 14:30)"
                required
                class="h-11"
              />
            </div>
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Perawatan Pilihan <span class="text-red-500">*</span></Typography>
            <Input v-model="form.perawatan_pilihan" required class="h-11" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Aromatherapy Oil <span class="text-red-500">*</span></Typography>
            <select
              v-model="form.aromatherapy_oil"
              class="h-11 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
              required
            >
              <option value="JASMINE">Jasmine</option>
              <option value="LAVENDER">Lavender</option>
              <option value="ROSE">Rose</option>
              <option value="SANDALWOOD">Sandalwood</option>
            </select>
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Kondisi Khusus</Typography>
            <Input v-model="form.kondisi_khusus" class="h-11" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Tahu Dari</Typography>
            <Input v-model="form.tahu_dari" class="h-11" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Notes</Typography>
            <Input v-model="form.notes" placeholder="Catatan tambahan" class="h-11" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Voucher Code</Typography>
            <Input v-model="form.voucher_code" class="h-11" />
          </div>
        </div>

        <!-- Messages -->
        <div v-if="errorMessage" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {{ errorMessage }}
        </div>
        <div v-if="successMessage" class="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {{ successMessage }}
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" @click="handleOpenChange(false)">Cancel</Button>
        <Button type="button" :disabled="isSubmitting" @click="handleSubmit">
          {{ isSubmitting ? 'Menyimpan...' : 'Submit Booking' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
