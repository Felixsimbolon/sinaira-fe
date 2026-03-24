<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { isValidPhoneDigits } from '@/lib/validators'

const props = defineProps<{
  mode?: 'create' | 'edit'
  isLoading?: boolean
  serverErrors?: Record<string, string[]>
  initial?: Partial<{
    name: string
    username: string
    email: string
    no_hp: string
    alamat: string
    address: string
    kelurahan: string
    kecamatan: string
    kota: string
    latitude: number | string
    longitude: number | string
    license_number: string
    specialization: string
    years_experience: number
    consultation_rate: number
    is_active: boolean
    bio: string
  }>
}>()

const emit = defineEmits<{
  submit: [data: {
    // account fields
    name: string
    username: string
    email: string
    password: string
    no_hp: string
    alamat: string
    kelurahan: string
    kecamatan: string
    kota: string
    latitude: number | string
    longitude: number | string
    // therapist profile fields
    license_number: string
    specialization: string
    years_experience: number
    consultation_rate: number
    is_active: boolean
    bio: string
  }]
  cancel: []
}>()

const form = ref({
  // account fields
  name: '',
  username: '',
  email: '',
  password: '',
  no_hp: '',
  alamat: '',
  kelurahan: '',
  kecamatan: '',
  kota: '',
  latitude: '',
  longitude: '',
  // therapist fields
  license_number: '',
  specialization: '',
  years_experience: '' as unknown as number | '',
  consultation_rate: '' as unknown as number | '',
  is_active: true,
  bio: '',
})

const touched = ref({
  name: false,
  username: false,
  email: false,
  password: false,
  no_hp: false,
  license_number: false,
  alamat: false,
  specialization: false,
  years_experience: false,
  consultation_rate: false,
})

// Prefill form when initial prop changes (edit mode)
watch(
  () => props.initial,
  (val) => {
    if (!val) return
    const mappedAlamat = val.alamat ?? val.address ?? form.value.alamat
    form.value = {
      ...form.value,
      ...val,
      alamat: mappedAlamat,
      latitude: val.latitude != null ? String(val.latitude) : form.value.latitude,
      longitude: val.longitude != null ? String(val.longitude) : form.value.longitude,
      years_experience: (val.years_experience ?? form.value.years_experience) as number | '',
      consultation_rate: (val.consultation_rate ?? form.value.consultation_rate) as number | '',
      is_active: val.is_active ?? form.value.is_active,
    }
  },
  { immediate: true },
)

const validationErrors = computed(() => {
  const errors: Record<string, string> = {}

  if (touched.value.name && !form.value.name.trim()) {
    errors.name = 'Nama lengkap wajib diisi.'
  }
  if (touched.value.username && props.mode !== 'edit' && !form.value.username.trim()) {
    errors.username = 'Username wajib diisi.'
  }
  if (touched.value.email && !form.value.email.trim()) {
    errors.email = 'Email wajib diisi.'
  }
  if (touched.value.no_hp) {
    const cleanPhone = form.value.no_hp.trim()
    if (!cleanPhone) {
      errors.no_hp = 'No. HP wajib diisi.'
    } else if (!isValidPhoneDigits(cleanPhone)) {
      errors.no_hp = 'No. HP harus angka 10-15 digit.'
    }
  }
  if (touched.value.password && props.mode !== 'edit' && !form.value.password) {
    errors.password = 'Password wajib diisi.'
  }
  if (props.mode !== 'edit') {
    if (touched.value.specialization && !form.value.specialization.trim()) {
      errors.specialization = 'Spesialisasi wajib dipilih.'
    }
    if (touched.value.years_experience && !form.value.years_experience) {
      errors.years_experience = 'Tahun pengalaman wajib diisi.'
    }
    if (touched.value.consultation_rate && !form.value.consultation_rate) {
      errors.consultation_rate = 'Tarif konsultasi wajib diisi.'
    }
  }

  return errors
})

const isFormValid = computed(() => {
  const f = form.value
  const hasAccountFields =
    f.name.trim() &&
    (props.mode === 'edit' || f.username.trim()) &&
    f.email.trim() &&
    isValidPhoneDigits(f.no_hp) &&
    (props.mode === 'edit' || !!f.password)

  if (props.mode === 'edit') {
    return hasAccountFields
  }

  const hasTherapistFields =
    f.specialization.trim() &&
    !!f.years_experience &&
    !!f.consultation_rate

  return hasAccountFields && hasTherapistFields
})

function serverError(field: string): string | undefined {
  const errs = props.serverErrors?.[field]
  if (!errs?.length) return ''
  return errs[0]
}

function fieldError(field: keyof typeof validationErrors.value): string | undefined {
  return validationErrors.value[field] || serverError(field)
}

function markTouched(field: keyof typeof touched.value) {
  touched.value[field] = true
}

function touchAll() {
  touched.value = {
    name: true,
    username: props.mode !== 'edit',
    email: true,
    password: props.mode !== 'edit',
    no_hp: true,
    license_number: true,
    alamat: true,
    specialization: true,
    years_experience: true,
    consultation_rate: true,
  }
}

function handleSubmit() {
  touchAll()
  if (!isFormValid.value) return

  emit('submit', {
    name: form.value.name.trim(),
    username: form.value.username.trim(),
    email: form.value.email.trim(),
    password: form.value.password,
    no_hp: form.value.no_hp.trim(),
    alamat: form.value.alamat.trim(),
    kelurahan: form.value.kelurahan.trim(),
    kecamatan: form.value.kecamatan.trim(),
    kota: form.value.kota.trim(),
    latitude: form.value.latitude,
    longitude: form.value.longitude,
    license_number: form.value.license_number.trim(),
    specialization: form.value.specialization.trim(),
    years_experience: Number(form.value.years_experience),
    consultation_rate: Number(form.value.consultation_rate),
    is_active: form.value.is_active,
    bio: form.value.bio.trim(),
  })
}
</script>

<template>
  <form class="space-y-6" @submit.prevent="handleSubmit">
    <!-- Account fields -->
    <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
      <!-- Nama Lengkap -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="name">
          Nama Lengkap <span class="text-red-500">*</span>
        </Typography>
        <Input
          id="name"
          v-model="form.name"
          placeholder="contoh: Dr. Jane Smith"
          :disabled="isLoading"
          @blur="markTouched('name')"
        />
        <Typography v-if="fieldError('name')" variant="c1" color="text-red-500">
          {{ fieldError('name') }}
        </Typography>
      </div>

      <!-- Username -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="username">
          Username <span v-if="mode !== 'edit'" class="text-red-500">*</span>
        </Typography>
        <Input
          id="username"
          v-model="form.username"
          placeholder="Masukkan username untuk login"
          :disabled="isLoading || mode === 'edit'"
          @blur="markTouched('username')"
        />
        <Typography v-if="fieldError('username')" variant="c1" color="text-red-500">
          {{ fieldError('username') }}
        </Typography>
      </div>

      <!-- Email -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="email">
          Email <span class="text-red-500">*</span>
        </Typography>
        <Input
          id="email"
          v-model="form.email"
          type="email"
          placeholder="contoh: therapist@example.com"
          :disabled="isLoading"
          @blur="markTouched('email')"
        />
        <Typography v-if="fieldError('email')" variant="c1" color="text-red-500">
          {{ fieldError('email') }}
        </Typography>
      </div>

      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="no_hp">
          No. HP <span class="text-red-500">*</span>
        </Typography>
        <Input
          id="no_hp"
          v-model="form.no_hp"
          placeholder="contoh: 081234567890"
          :disabled="isLoading"
          @blur="markTouched('no_hp')"
        />
        <Typography v-if="fieldError('no_hp')" variant="c1" color="text-red-500">
          {{ fieldError('no_hp') }}
        </Typography>
      </div>

      <!-- Password (hanya create) -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="password">
          Password
          <span v-if="mode !== 'edit'" class="text-red-500">*</span>
          <span v-else class="text-xs text-grey-400">(ubah password lewat manajemen akun)</span>
        </Typography>
        <Input
          id="password"
          v-model="form.password"
          type="password"
          placeholder="Masukkan password untuk login"
          :disabled="isLoading"
          @blur="markTouched('password')"
        />
        <Typography v-if="fieldError('password')" variant="c1" color="text-red-500">
          {{ fieldError('password') }}
        </Typography>
      </div>
    </div>

    <!-- Main form grid: therapist-specific fields -->
    <div class="grid grid-cols-1 gap-6 md:grid-cols-2 mt-2">

      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="kota">
          Kota
        </Typography>
        <Input
          id="kota"
          v-model="form.kota"
          placeholder="contoh: Jakarta Selatan"
          :disabled="isLoading"
        />
      </div>

      <div class="flex flex-col gap-1.5 md:col-span-2">
        <Typography variant="label" as="label" for="alamat">
          Alamat
        </Typography>
        <textarea
          id="alamat"
          v-model="form.alamat"
          rows="4"
          class="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none"
          placeholder="Masukkan alamat lengkap terapis"
          :disabled="isLoading"
          @blur="markTouched('alamat')"
        />
      </div>

      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="kecamatan">
          Kecamatan
        </Typography>
        <Input
          id="kecamatan"
          v-model="form.kecamatan"
          placeholder="contoh: Kebayoran Baru"
          :disabled="isLoading"
        />
      </div>

      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="kelurahan">
          Kelurahan
        </Typography>
        <Input
          id="kelurahan"
          v-model="form.kelurahan"
          placeholder="contoh: Senayan"
          :disabled="isLoading"
        />
      </div>

      <div v-if="mode === 'edit'" class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="latitude">
          Latitude
        </Typography>
        <Input
          id="latitude"
          v-model="form.latitude"
          type="number"
          step="any"
          placeholder="contoh: -6.2"
          :disabled="isLoading"
        />
      </div>

      <div v-if="mode === 'edit'" class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="longitude">
          Longitude
        </Typography>
        <Input
          id="longitude"
          v-model="form.longitude"
          type="number"
          step="any"
          placeholder="contoh: 106.8"
          :disabled="isLoading"
        />
      </div>

      <!-- Spesialisasi -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="specialization">
          Spesialisasi <span class="text-red-500">*</span>
        </Typography>
        <Input
          id="specialization"
          v-model="form.specialization"
          placeholder="Pilih spesialisasi..."
          :disabled="isLoading"
          @blur="markTouched('specialization')"
        />
        <Typography v-if="fieldError('specialization')" variant="c1" color="text-red-500">
          {{ fieldError('specialization') }}
        </Typography>
      </div>

      <!-- Tahun Pengalaman -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="years_experience">
          Tahun Pengalaman <span class="text-red-500">*</span>
        </Typography>
        <Input
          id="years_experience"
          v-model.number="form.years_experience"
          type="number"
          min="0"
          placeholder="contoh: 10"
          :disabled="isLoading"
          @blur="markTouched('years_experience')"
        />
        <Typography v-if="fieldError('years_experience')" variant="c1" color="text-red-500">
          {{ fieldError('years_experience') }}
        </Typography>
      </div>

      <!-- Tarif Konsultasi -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="consultation_rate">
          Tarif Konsultasi (Rp) <span class="text-red-500">*</span>
        </Typography>
        <Input
          id="consultation_rate"
          v-model.number="form.consultation_rate"
          type="number"
          min="0"
          placeholder="contoh: 150000"
          :disabled="isLoading"
          @blur="markTouched('consultation_rate')"
        />
        <Typography v-if="fieldError('consultation_rate')" variant="c1" color="text-red-500">
          {{ fieldError('consultation_rate') }}
        </Typography>
      </div>

      <!-- Status toggle -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label">
          Status
        </Typography>
        <label class="inline-flex items-center gap-2">
          <input
            v-model="form.is_active"
            type="checkbox"
            class="h-4 w-4 rounded border-grey-300 text-primary-600 focus:ring-primary-500"
            :disabled="isLoading"
          >
          <span class="text-sm text-grey-700">Aktif</span>
        </label>
      </div>

      <!-- Nomor Lisensi -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="license_number">
          Nomor Lisensi
        </Typography>
        <Input
          id="license_number"
          v-model="form.license_number"
          placeholder="contoh: ABC123"
          :disabled="isLoading"
          @blur="markTouched('license_number')"
        />
        <Typography v-if="fieldError('license_number')" variant="c1" color="text-red-500">
          {{ fieldError('license_number') }}
        </Typography>
      </div>
    </div>

    <!-- Bio singkat -->
    <div class="flex flex-col gap-1.5">
      <Typography variant="label" as="label" for="bio">
        Bio Singkat
      </Typography>
      <textarea
        id="bio"
        v-model="form.bio"
        rows="4"
        class="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none"
        placeholder="Deskripsi singkat tentang latar belakang dan keahlian terapis..."
        :disabled="isLoading"
      />
    </div>

    <!-- Actions -->
    <div class="flex items-center gap-3 pt-2">
      <Button
        type="submit"
        :disabled="isLoading || !isFormValid"
      >
        {{ isLoading ? 'Menyimpan...' : 'Simpan Terapis' }}
      </Button>
      <Button
        type="button"
        variant="outline"
        :disabled="isLoading"
        @click="emit('cancel')"
      >
        Batal
      </Button>
    </div>
  </form>
</template>

