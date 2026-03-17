<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableEmpty,
} from '@/components/ui/table'
import { getAdminBookings } from '@/api/booking'
import type { BookingListItem } from '@/types/booking'

const router = useRouter()
const isLoading = ref(false)
const errorMessage = ref('')
const bookings = ref<BookingListItem[]>([])

const filters = reactive({
  search: '',
  status: '',
  kota: '',
  tgl_treatment: '',
  ordering: '-tgl_treatment',
})

async function fetchBookings() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await getAdminBookings({
      search: filters.search || undefined,
      status: filters.status || undefined,
      kota: filters.kota || undefined,
      tgl_treatment: filters.tgl_treatment || undefined,
      ordering: filters.ordering || undefined,
    })
    bookings.value = data.results
  } catch (error: any) {
    if (error?.response?.status === 403) {
      errorMessage.value = 'Tidak memiliki akses.'
    } else {
      errorMessage.value = 'Gagal memuat data booking.'
    }
  } finally {
    isLoading.value = false
  }
}

function goToDetail(bookingId: string) {
  router.push(`/admin/bookings/${bookingId}`)
}

onMounted(fetchBookings)
</script>

<template>
  <div class="p-8 space-y-6">
    <div>
      <Typography variant="h4">Daftar Booking</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Menampilkan semua booking untuk admin, supervisor, dan owner.
      </Typography>
    </div>

    <div class="rounded-lg border bg-white p-4 grid grid-cols-1 gap-3 md:grid-cols-6">
      <Input v-model="filters.search" placeholder="Cari nama / no hp / ID" class="md:col-span-2" />
      <select
        v-model="filters.status"
        class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
      >
        <option value="">Semua Status</option>
        <option value="PENDING">Pending</option>
        <option value="CONFIRMED">Confirmed</option>
        <option value="PAID">Paid</option>
        <option value="ASSIGNED">Assigned</option>
        <option value="CHECKED_IN">Checked In</option>
        <option value="CHECKED_OUT">Checked Out</option>
        <option value="CANCELLED">Cancelled</option>
        <option value="COMPLETED">Completed</option>
      </select>
      <select
        v-model="filters.kota"
        class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
      >
        <option value="">Semua Kota</option>
        <option value="Serang">Serang</option>
        <option value="Cilegon">Cilegon</option>
        <option value="Batam">Batam</option>
      </select>
      <Input v-model="filters.tgl_treatment" type="date" />
      <Button @click="fetchBookings">Terapkan</Button>
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat data booking...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else class="rounded-lg border bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID Booking</TableHead>
            <TableHead>Nama Customer</TableHead>
            <TableHead>Jadwal</TableHead>
            <TableHead>Layanan</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Aksi</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <template v-if="bookings.length">
            <TableRow v-for="booking in bookings" :key="booking.booking_id">
              <TableCell>{{ booking.booking_id }}</TableCell>
              <TableCell>{{ booking.nama }}</TableCell>
              <TableCell>{{ booking.jadwal }}</TableCell>
              <TableCell>{{ booking.perawatan_pilihan }}</TableCell>
              <TableCell>{{ booking.status }}</TableCell>
              <TableCell>
                <Button size="sm" variant="outline" @click="goToDetail(booking.booking_id)">Detail</Button>
              </TableCell>
            </TableRow>
          </template>
          <TableEmpty v-else :colspan="6">Belum ada data booking.</TableEmpty>
        </TableBody>
      </Table>
    </div>
  </div>
</template>
