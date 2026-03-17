<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { Therapist } from '@/types/therapist'
import { getTherapistById } from '@/api/therapists'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'

const route = useRoute()
const router = useRouter()

const therapist = ref<Therapist | null>(null)
const isLoading = ref(true)
const errorMessage = ref('')

const id = Number(route.params.id)

onMounted(async () => {
  try {
    const { data } = await getTherapistById(id)
    therapist.value = data
  } catch {
    errorMessage.value = 'Gagal memuat detail terapis.'
  } finally {
    isLoading.value = false
  }
})

function goBack() {
  router.push({ name: 'admin-therapists' })
}

function goEdit() {
  router.push({ name: 'admin-therapists-edit', params: { id } })
}
</script>

<template>
  <div class="p-8 max-w-3xl space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <Typography variant="h4">Detail Terapis</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Informasi lengkap terapis.
        </Typography>
      </div>
      <div class="flex gap-2">
        <Button variant="outline" @click="goBack">Kembali</Button>
        <Button variant="default" @click="goEdit">Edit</Button>
      </div>
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">
        Memuat data terapis...
      </Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">
        {{ errorMessage }}
      </Typography>
    </div>

    <div v-else-if="therapist" class="bg-white border rounded-lg p-6 space-y-4">
      <div>
        <Typography variant="label" color="text-grey-500">Nama Lengkap</Typography>
        <Typography variant="b2">{{ therapist.name }}</Typography>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Typography variant="label" color="text-grey-500">Username</Typography>
          <Typography variant="b2">{{ therapist.username || '—' }}</Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Email</Typography>
          <Typography variant="b2">{{ therapist.email }}</Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Nomor Lisensi</Typography>
          <Typography variant="b2">
            {{ therapist.license_number || '—' }}
          </Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Spesialisasi</Typography>
          <Typography variant="b2">{{ therapist.specialization || '—' }}</Typography>
        </div>
        <div class="md:col-span-2">
          <Typography variant="label" color="text-grey-500">Alamat</Typography>
          <Typography variant="b2">{{ therapist.address || '—' }}</Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Tahun Pengalaman</Typography>
          <Typography variant="b2">{{ therapist.years_experience ?? '—' }}</Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Tarif Konsultasi (Rp)</Typography>
          <Typography variant="b2">
            {{ therapist.consultation_rate != null ? therapist.consultation_rate.toLocaleString('id-ID') : '—' }}
          </Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Status</Typography>
          <Typography variant="b2">{{ therapist.is_active ? 'Aktif' : 'Nonaktif' }}</Typography>
        </div>
      </div>

      <div v-if="therapist.bio" class="pt-2">
        <Typography variant="label" color="text-grey-500">Bio Singkat</Typography>
        <Typography variant="b2" class="mt-1 whitespace-pre-wrap">{{ therapist.bio }}</Typography>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
        <div>
          <Typography variant="label" color="text-grey-500">Dibuat</Typography>
          <Typography variant="b2">{{ therapist.created_at || '—' }}</Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Diperbarui</Typography>
          <Typography variant="b2">{{ therapist.updated_at || '—' }}</Typography>
        </div>
      </div>
    </div>
  </div>
</template>

