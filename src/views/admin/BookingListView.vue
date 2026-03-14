<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Badge } from '@/components/ui/badge'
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
import { generateAdminBookingReviewLink, getAdminBookings } from '@/api/booking'
import type { AdminBookingReviewLinkResponse } from '@/api/booking'
import type { BookingListItem } from '@/types/booking'

const router = useRouter()
const isLoading = ref(false)
const errorMessage = ref('')
const bookings = ref<BookingListItem[]>([])
const qrActionError = ref('')
const qrActionSuccess = ref('')
const loadingQrBookingId = ref<string | null>(null)
const selectedReviewLink = ref<AdminBookingReviewLinkResponse | null>(null)

const qrImageUrl = computed(() => {
  if (!selectedReviewLink.value?.review_url) return ''
  const data = encodeURIComponent(selectedReviewLink.value.review_url)
  return `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${data}`
})

const filters = reactive({
  search: '',
  status: '',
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

function normalizePhoneForWhatsapp(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('62')) return digits
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  return digits
}

function buildWhatsappMessage(payload: AdminBookingReviewLinkResponse) {
  return [
    `Halo Kak ${payload.customer_name},`,
    '',
    `Terima kasih sudah treatment bersama Sènaira.`,
    `Mohon bantu isi review untuk booking ${payload.booking_id} di link berikut:`,
    payload.review_url,
    '',
    'Terima kasih.',
  ].join('\n')
}

function openWhatsappWithReviewLink(payload: AdminBookingReviewLinkResponse) {
  const phone = normalizePhoneForWhatsapp(payload.customer_phone)
  const message = encodeURIComponent(buildWhatsappMessage(payload))
  window.open(`https://wa.me/${phone}?text=${message}`, '_blank')
}

async function openReviewQr(bookingId: string) {
  qrActionError.value = ''
  qrActionSuccess.value = ''
  loadingQrBookingId.value = bookingId

  try {
    const { data } = await generateAdminBookingReviewLink(bookingId)
    selectedReviewLink.value = data
    qrActionSuccess.value = 'QR review berhasil dibuat.'
  } catch (error: any) {
    if (error?.response?.status === 400) {
      qrActionError.value = error?.response?.data?.error ?? 'Booking belum siap untuk review.'
    } else if (error?.response?.status === 403) {
      qrActionError.value = 'Tidak memiliki akses untuk membuat QR review.'
    } else {
      qrActionError.value = 'Gagal membuat QR review.'
    }
  } finally {
    loadingQrBookingId.value = null
  }
}

async function copyReviewLink() {
  if (!selectedReviewLink.value?.review_url) return
  try {
    await navigator.clipboard.writeText(selectedReviewLink.value.review_url)
    qrActionSuccess.value = 'Link review berhasil disalin.'
  } catch {
    qrActionError.value = 'Gagal menyalin link review.'
  }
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

    <div class="rounded-lg border bg-white p-4 grid grid-cols-1 gap-3 md:grid-cols-5">
      <Input v-model="filters.search" placeholder="Cari nama / no hp / ID" class="md:col-span-2" />
      <select
        v-model="filters.status"
        class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
      >
        <option value="">Semua Status</option>
        <option value="PENDING">Pending</option>
        <option value="CONFIRMED">Confirmed</option>
        <option value="CANCELLED">Cancelled</option>
        <option value="COMPLETED">Completed</option>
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
              <TableCell>
                <div class="flex items-center gap-2">
                  <Badge variant="outline">{{ booking.status }}</Badge>
                  <Badge v-if="booking.has_review" variant="secondary">Reviewed</Badge>
                </div>
              </TableCell>
              <TableCell>
                <div class="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" @click="goToDetail(booking.booking_id)">Detail</Button>
                  <Button
                    v-if="booking.status === 'COMPLETED' && !booking.has_review"
                    size="sm"
                    @click="openReviewQr(booking.booking_id)"
                    :disabled="loadingQrBookingId === booking.booking_id"
                  >
                    {{ loadingQrBookingId === booking.booking_id ? 'Membuat QR...' : 'Kirim QR' }}
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          </template>
          <TableEmpty v-else :colspan="6">Belum ada data booking.</TableEmpty>
        </TableBody>
      </Table>
    </div>

    <div v-if="selectedReviewLink" class="rounded-lg border bg-white p-6">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Typography variant="h5">QR Review Customer</Typography>
          <Typography variant="b3" color="text-grey-500" class="mt-1">
            Booking {{ selectedReviewLink.booking_id }} • {{ selectedReviewLink.customer_name }}
          </Typography>
        </div>
        <Button variant="outline" @click="selectedReviewLink = null">Tutup</Button>
      </div>

      <div class="mt-5 grid gap-6 md:grid-cols-[300px_1fr]">
        <div class="rounded-xl border bg-grey-50 p-3">
          <img v-if="qrImageUrl" :src="qrImageUrl" alt="QR Review" class="mx-auto h-[280px] w-[280px] rounded-lg bg-white p-2" >
        </div>

        <div class="space-y-3">
          <Typography variant="b3" color="text-grey-600">
            Therapist: {{ selectedReviewLink.therapist_name }}
          </Typography>
          <Typography variant="b3" color="text-grey-600">
            Nomor WA: {{ selectedReviewLink.customer_phone }}
          </Typography>

          <Input :model-value="selectedReviewLink.review_url" readonly />

          <div class="flex flex-wrap gap-2">
            <Button @click="openWhatsappWithReviewLink(selectedReviewLink)">Kirim ke WhatsApp</Button>
            <Button variant="outline" @click="copyReviewLink">Salin Link</Button>
          </div>

          <div v-if="qrActionSuccess" class="rounded-xl border border-green-200 bg-green-50 px-3 py-2">
            <Typography variant="c2" color="text-green-700">{{ qrActionSuccess }}</Typography>
          </div>
          <div v-if="qrActionError" class="rounded-xl border border-red-200 bg-red-50 px-3 py-2">
            <Typography variant="c2" color="text-red-700">{{ qrActionError }}</Typography>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
