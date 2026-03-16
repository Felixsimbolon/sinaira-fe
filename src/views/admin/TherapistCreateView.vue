<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import type { AxiosError } from 'axios'

import { createTherapist } from '@/api/therapists'
import { createAccount } from '@/api/accounts'
import Typography from '@/components/common/Typography.vue'
import TherapistForm from '@/components/therapists/TherapistForm.vue'

const router = useRouter()

const isLoading = ref(false)
const serverErrors = ref<Record<string, string[]>>({})

function toOptionalNumber(value: number | string) {
  if (value === '' || value === null || value === undefined) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

async function handleSubmit(data: {
  name: string
  username: string
  email: string
  password: string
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
  isLoading.value = true
  serverErrors.value = {}

  try {
    // 1. Buat akun login dengan role THERAPIST
    await createAccount({
      name: data.name,
      username: data.username,
      email: data.email,
      password: data.password,
      role: 'THERAPIST',
    })

    // 2. Buat profil therapist di backend dengan semua field form
    await createTherapist({
      username: data.username,
      name: data.name,
      email: data.email,
      kelurahan: data.kelurahan || undefined,
      kecamatan: data.kecamatan || undefined,
      kota: data.kota || undefined,
      latitude: toOptionalNumber(data.latitude),
      longitude: toOptionalNumber(data.longitude),
      license_number: data.license_number || undefined,
      specialization: data.specialization || undefined,
      years_experience: data.years_experience,
      consultation_rate: data.consultation_rate,
      is_active: data.is_active,
      bio: data.bio || undefined,
    })
    router.push('/admin/therapists')
  } catch (err) {
    const axiosErr = err as AxiosError<Record<string, string[]>>
    if (axiosErr.response?.data) {
      serverErrors.value = axiosErr.response.data
    }
  } finally {
    isLoading.value = false
  }
}

function handleCancel() {
  router.back()
}
</script>

<template>
  <div class="p-8 max-w-4xl">
    <div class="mb-6">
      <Typography variant="h4">Tambah Terapis</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Daftarkan terapis baru ke sistem.
      </Typography>
    </div>

    <div class="bg-white border rounded-lg p-6">
      <TherapistForm
        :is-loading="isLoading"
        :server-errors="serverErrors"
        @submit="handleSubmit"
        @cancel="handleCancel"
      />
    </div>
  </div>
</template>

