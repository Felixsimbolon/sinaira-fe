<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { AxiosError } from 'axios'

import type { Therapist } from '@/types/therapist'
import { getTherapistById, updateTherapist } from '@/api/therapists'
import Typography from '@/components/common/Typography.vue'
import TherapistForm from '@/components/therapists/TherapistForm.vue'

const route = useRoute()
const router = useRouter()

const therapist = ref<Therapist | null>(null)
const isPageLoading = ref(true)
const isSubmitting = ref(false)
const errorMessage = ref('')
const serverErrors = ref<Record<string, string[]>>({})

function toOptionalNumber(value: number | string) {
  if (value === '' || value === null || value === undefined) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

const id = Number(route.params.id)

onMounted(async () => {
  try {
    const { data } = await getTherapistById(id)
    therapist.value = data
  } catch {
    errorMessage.value = 'Gagal memuat data terapis.'
  } finally {
    isPageLoading.value = false
  }
})

async function handleSubmit(payload: {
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
  license_number: string
  specialization: string
  years_experience: number
  consultation_rate: number
  is_active: boolean
  bio: string
}) {
  isSubmitting.value = true
  serverErrors.value = {}

  try {
    await updateTherapist(id, {
      name: payload.name,
      email: payload.email,
      no_hp: payload.no_hp,
      alamat: payload.alamat.trim(),
      kelurahan: payload.kelurahan,
      kecamatan: payload.kecamatan,
      kota: payload.kota,
      latitude: toOptionalNumber(payload.latitude),
      longitude: toOptionalNumber(payload.longitude),
      license_number: payload.license_number,
      specialization: payload.specialization,
      years_experience: payload.years_experience,
      consultation_rate: payload.consultation_rate,
      is_active: payload.is_active,
      bio: payload.bio,
    })
    router.push({ name: 'admin-therapists' })
  } catch (err) {
    const axiosErr = err as AxiosError<Record<string, string[]>>
    if (axiosErr.response?.data) {
      serverErrors.value = axiosErr.response.data
    } else {
      errorMessage.value = 'Gagal menyimpan perubahan.'
    }
  } finally {
    isSubmitting.value = false
  }
}

function handleCancel() {
  router.back()
}
</script>

<template>
  <div class="p-8 max-w-3xl space-y-6">
    <div>
      <Typography variant="h4">Edit Terapis</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Perbarui informasi terapis. Data login dikelola melalui halaman Akun.
      </Typography>
    </div>

    <div v-if="isPageLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">
        Memuat data terapis...
      </Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">
        {{ errorMessage }}
      </Typography>
    </div>

    <div v-else-if="therapist" class="bg-white border rounded-lg p-6">
      <TherapistForm
        mode="edit"
        :initial="{
          username: therapist.username ?? '',
          name: therapist.name,
          email: therapist.email,
          no_hp: therapist.no_hp ?? '',
          alamat: therapist.alamat ?? therapist.address ?? '',
          kelurahan: therapist.kelurahan ?? '',
          kecamatan: therapist.kecamatan ?? '',
          kota: therapist.kota ?? '',
          latitude: therapist.latitude ?? '',
          longitude: therapist.longitude ?? '',
          license_number: therapist.license_number ?? '',
          specialization: therapist.specialization ?? '',
          years_experience: therapist.years_experience ?? 0,
          consultation_rate: therapist.consultation_rate ?? 0,
          is_active: therapist.is_active ?? true,
          bio: therapist.bio ?? '',
        }"
        :is-loading="isSubmitting"
        :server-errors="serverErrors"
        @submit="handleSubmit"
        @cancel="handleCancel"
      />
    </div>
  </div>
</template>

