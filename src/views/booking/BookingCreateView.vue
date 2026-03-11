<script setup lang="ts">
import { reactive, ref } from 'vue'
import { createBooking } from '@/api/booking'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { BookingCreatePayload } from '@/types/booking'

const isLoading = ref(false)
const errorMessage = ref('')
const successBookingId = ref('')

const form = reactive<BookingCreatePayload>({
  nama: '',
  alamat: '',
  kota: '',
  no_hp: '',
  tgl_treatment: '',
  jam_treatment: '',
  perawatan_pilihan: '',
  aromatherapy_oil: 'JASMINE',
  kondisi_khusus: '',
  tahu_dari: '',
})

async function submitBooking() {
  errorMessage.value = ''
  successBookingId.value = ''
  isLoading.value = true

  try {
    const { data } = await createBooking(form)
    successBookingId.value = data.data.booking_id
  } catch (error: any) {
    const apiError = error?.response?.data
    if (typeof apiError === 'object') {
      const firstField = Object.keys(apiError)[0]
      const firstMessage = firstField ? apiError[firstField]?.[0] : undefined
      errorMessage.value = firstMessage ?? 'Gagal membuat booking.'
    } else {
      errorMessage.value = 'Gagal membuat booking.'
    }
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl p-6 space-y-5">
    <div>
      <Typography variant="h4">Form Booking Customer</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Isi data berikut untuk membuat booking baru.
      </Typography>
    </div>

    <form class="grid grid-cols-1 gap-4 rounded-lg border bg-white p-5" @submit.prevent="submitBooking">
      <div class="grid gap-1">
        <Typography variant="label">No. HP</Typography>
        <Input v-model="form.no_hp" placeholder="081234567890" required />
      </div>

      <div class="grid gap-1">
        <Typography variant="label">Nama</Typography>
        <Input v-model="form.nama" required />
      </div>

      <div class="grid gap-1">
        <Typography variant="label">Alamat</Typography>
        <Input v-model="form.alamat" required />
      </div>

      <div class="grid gap-1">
        <Typography variant="label">Kota</Typography>
        <Input v-model="form.kota" required />
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div class="grid gap-1">
          <Typography variant="label">Tanggal Treatment</Typography>
          <Input v-model="form.tgl_treatment" type="date" required />
        </div>
        <div class="grid gap-1">
          <Typography variant="label">Jam Treatment</Typography>
          <Input v-model="form.jam_treatment" type="time" required />
        </div>
      </div>

      <div class="grid gap-1">
        <Typography variant="label">Perawatan Pilihan</Typography>
        <Input v-model="form.perawatan_pilihan" required />
      </div>

      <div class="grid gap-1">
        <Typography variant="label">Aromatherapy Oil Pilihan</Typography>
        <select
          v-model="form.aromatherapy_oil"
          class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
        >
          <option value="JASMINE">Jasmine</option>
          <option value="LAVENDER">Lavender</option>
          <option value="ROSE">Rose</option>
          <option value="SANDALWOOD">Sandalwood</option>
        </select>
      </div>

      <div class="grid gap-1">
        <Typography variant="label">Hamil / Pasca Lahiran / Haid / Kondisi Medis</Typography>
        <Input v-model="form.kondisi_khusus" />
      </div>

      <div class="grid gap-1">
        <Typography variant="label">Tahu Sènaira dari</Typography>
        <Input v-model="form.tahu_dari" />
      </div>

      <p v-if="errorMessage" class="text-sm text-red-600">{{ errorMessage }}</p>
      <p v-if="successBookingId" class="text-sm text-green-700">
        Booking berhasil dibuat. ID Booking: <strong>{{ successBookingId }}</strong>
      </p>

      <Button type="submit" :disabled="isLoading">
        {{ isLoading ? 'Menyimpan...' : 'Buat Booking' }}
      </Button>
    </form>
  </div>
</template>
