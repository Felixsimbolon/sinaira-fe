<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { getAdminBookingDetail } from '@/api/booking'
import type { BookingDetail } from '@/types/booking'

const route = useRoute()
const router = useRouter()

const isLoading = ref(false)
const errorMessage = ref('')
const booking = ref<BookingDetail | null>(null)

async function fetchDetail() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const bookingId = String(route.params.bookingId)
    const { data } = await getAdminBookingDetail(bookingId)
    booking.value = data
  } catch (error: any) {
    if (error?.response?.status === 404) {
      errorMessage.value = 'Booking tidak ditemukan.'
    } else if (error?.response?.status === 403) {
      errorMessage.value = 'Tidak memiliki akses.'
    } else {
      errorMessage.value = 'Gagal memuat detail booking.'
    }
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchDetail)
</script>

<template>
  <div class="p-8 space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <Typography variant="h4">Detail Booking</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Informasi lengkap booking customer.
        </Typography>
      </div>
      <Button variant="outline" @click="router.push('/admin/bookings')">Kembali</Button>
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat detail booking...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else-if="booking" class="rounded-lg border bg-white p-6 grid grid-cols-1 gap-4 md:grid-cols-2">
      <div><strong>ID Booking:</strong> {{ booking.booking_id }}</div>
      <div><strong>Status:</strong> {{ booking.status }}</div>
      <div><strong>Nama:</strong> {{ booking.nama }}</div>
      <div><strong>No. HP:</strong> {{ booking.no_hp }}</div>
      <div><strong>Kota:</strong> {{ booking.kota }}</div>
      <div><strong>Alamat:</strong> {{ booking.alamat }}</div>
      <div><strong>Tanggal:</strong> {{ booking.tgl_treatment }}</div>
      <div><strong>Jam:</strong> {{ booking.jam_treatment }}</div>
      <div><strong>Layanan:</strong> {{ booking.perawatan_pilihan }}</div>
      <div><strong>Aromatherapy:</strong> {{ booking.aromatherapy_oil }}</div>
      <div class="md:col-span-2"><strong>Kondisi Khusus:</strong> {{ booking.kondisi_khusus || '-' }}</div>
      <div><strong>Tahu dari:</strong> {{ booking.tahu_dari || '-' }}</div>
      <div>
        <strong>Therapist:</strong>
        {{ booking.therapist ? `${booking.therapist.name} (${booking.therapist.username})` : '-' }}
      </div>
      <div><strong>Voucher:</strong> {{ booking.voucher_code || '-' }}</div>
      <div class="md:col-span-2"><strong>Notes:</strong> {{ booking.notes || '-' }}</div>
    </div>
  </div>
</template>
