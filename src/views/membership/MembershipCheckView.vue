<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import Typography from '@/components/common/Typography.vue'
import { getMembershipStatus } from '@/api/membership'
import { extractApiErrorMessage } from '@/lib/apiError'
import type { MembershipStatusResponse } from '@/types/membership'

const route = useRoute()
const router = useRouter()

const MILESTONES = [
  { booking: 4, reward: '' },
  { booking: 7, reward: '' },
  { booking: 10, reward: '' },
] as const

const phoneNumber = ref<string>('')
const loading = ref<boolean>(false)
const errorMessage = ref<string | null>(null)
const membershipData = ref<MembershipStatusResponse | null>(null)

const isAdminDetailRoute = computed(() => route.name === 'admin-membership-detail')
const totalBookingCompleted = computed(() => membershipData.value?.totalBookingCompleted ?? 0)
const progressPercent = computed(() => {
  const percentage = (totalBookingCompleted.value / 10) * 100
  return Math.max(0, Math.min(percentage, 100))
})
const nextMilestoneInfo = computed(() => membershipData.value?.progressKeMilestoneBerikutnya ?? null)
const achievedMilestones = computed(() => membershipData.value?.milestoneTercapai ?? [])
const bookingHistory = computed(() => membershipData.value?.riwayatBookingRingkas ?? [])
const milestoneCards = computed(() =>
  MILESTONES.map((milestone) => {
    const achieved = achievedMilestones.value.includes(milestone.booking)
    const upcoming = !achieved && nextMilestoneInfo.value?.target === milestone.booking

    return {
      ...milestone,
      achieved,
      upcoming,
    }
  }),
)

async function handleCheck() {
  const normalizedPhoneNumber = phoneNumber.value.trim()

  if (!normalizedPhoneNumber) {
    errorMessage.value = 'Nomor telepon wajib diisi'
    membershipData.value = null
    return
  }

  loading.value = true
  errorMessage.value = null

  try {
    membershipData.value = await getMembershipStatus(normalizedPhoneNumber)
  } catch (error: any) {
    membershipData.value = null

    if (error?.response?.status === 404) {
      errorMessage.value = 'Data customer tidak ditemukan'
    } else if (error?.response?.status === 400) {
      errorMessage.value = 'Nomor telepon wajib diisi'
    } else {
      errorMessage.value = extractApiErrorMessage(
        error,
        'Terjadi kesalahan saat memeriksa membership',
      )
    }
  } finally {
    loading.value = false
  }
}

function getMarkerLeftPosition(milestoneBooking: number) {
  return `${(milestoneBooking / 10) * 100}%`
}

function getStatusLabel(status: string) {
  if (status === 'COMPLETED') return 'Selesai'
  return status
}

function handleBack() {
  if (window.history.length > 1) {
    router.back()
    return
  }

  router.push('/admin/membership')
}

onMounted(() => {
  const phoneNumberParam = route.params.phoneNumber
  if (typeof phoneNumberParam === 'string' && phoneNumberParam) {
    phoneNumber.value = phoneNumberParam
    handleCheck()
  }
})
</script>

<template>
  <div class="py-16 px-4">
    <div
      v-if="isAdminDetailRoute"
      class="max-w-4xl mx-auto"
    >
      <Button
        type="button"
        variant="outline"
        @click="handleBack"
      >
        Kembali
      </Button>
    </div>

    <div
      v-if="!isAdminDetailRoute"
      class="max-w-xl mx-auto"
    >
      <div class="flex flex-col items-center text-center">
        <Badge variant="secondary" class="mb-4">
          Loyalty Program
        </Badge>

        <Typography variant="h4" as="h1" class="mb-3">
          Cek Membership
        </Typography>

        <Typography variant="b1" color="text-grey-600" class="mb-8">
          Masukkan nomor telepon untuk melihat status membership,
          progres loyalty, dan reward yang bisa Anda dapatkan.
        </Typography>
      </div>

      <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div class="space-y-4">
          <div class="space-y-2">
            <Typography variant="label" as="label" for="membership-phone">
              Nomor Telepon
            </Typography>
            <Input
              id="membership-phone"
              v-model="phoneNumber"
              type="tel"
              placeholder="081234567890"
              :disabled="loading"
              @keyup.enter="handleCheck"
            />
          </div>

          <Button
            type="button"
            size="lg"
            class="w-full"
            :disabled="loading"
            @click="handleCheck"
          >
            {{ loading ? 'Checking...' : 'Check' }}
          </Button>

          <Typography
            v-if="errorMessage"
            variant="b3"
            color="text-red-600"
          >
            {{ errorMessage }}
          </Typography>
        </div>
      </div>
    </div>

    <div
      v-if="membershipData"
      class="max-w-4xl mx-auto space-y-6 mt-6"
    >
      <section class="bg-white border rounded-xl shadow-sm p-6">
        <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div class="space-y-1">
            <Typography variant="h5" as="h2">
              {{ membershipData.namaCustomer }}
            </Typography>
            <Typography variant="b2" color="text-grey-600">
              {{ membershipData.phoneNumber }}
            </Typography>
          </div>

          <div class="rounded-lg bg-grey-100 p-6 text-center md:min-w-56">
            <Typography variant="c2" color="text-grey-600" class="uppercase tracking-[0.16em]">
              Total Booking
            </Typography>
            <Typography variant="h2" as="p" class="mt-2">
              {{ membershipData.totalBookingCompleted }}
            </Typography>
          </div>
        </div>
      </section>

      <section class="bg-white border rounded-xl shadow-sm p-6">
        <div class="space-y-1">
          <Typography variant="h5" as="h2">
            Milestone & Reward Tracker
          </Typography>
          <Typography variant="b3" color="text-grey-600">
            Selesaikan booking untuk membuka reward gratis
          </Typography>
        </div>

        <div class="mt-6">
          <div class="relative h-4">
            <div class="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-grey-200" />
            <div
              class="absolute left-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-primary-600 transition-all"
              :style="{ width: `${progressPercent}%` }"
            />

            <div
              v-for="milestone in MILESTONES"
              :key="milestone.booking"
              class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
              :style="{ left: getMarkerLeftPosition(milestone.booking) }"
            >
              <div
                class="h-4 w-4 rounded-full border-2 border-white shadow-sm"
                :class="achievedMilestones.includes(milestone.booking) ? 'bg-primary-600' : 'bg-grey-300'"
              />
            </div>
          </div>

          <div class="mt-2 space-y-1">
            <Typography variant="b3" color="text-grey-600">
              {{ totalBookingCompleted }} / 10 booking
            </Typography>
            <div class="relative h-5">
              <Typography
                v-for="milestone in MILESTONES"
                :key="`${milestone.booking}-label`"
                variant="c2"
                color="text-grey-500"
                class="absolute top-0 -translate-x-1/2"
                :style="{ left: getMarkerLeftPosition(milestone.booking) }"
              >
                {{ milestone.booking }}
              </Typography>
            </div>
          </div>
        </div>

        <div class="mt-6 grid gap-4 md:grid-cols-3">
          <div
            v-for="milestone in milestoneCards"
            :key="milestone.booking"
            class="rounded-xl border p-4"
            :class="milestone.achieved ? 'border-primary-400 bg-primary-50' : 'border-grey-200 bg-white'"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="space-y-1">
                <Typography variant="s2">
                  Booking ke-{{ milestone.booking }}
                </Typography>
                <Typography variant="b3" color="text-grey-600">
                  {{ milestone.reward }}
                </Typography>
              </div>

              <Badge
                :variant="milestone.achieved ? 'secondary' : 'outline'"
                :class="milestone.achieved ? 'bg-primary-200 text-primary-800 border-primary-300' : milestone.upcoming ? 'border-grey-300 text-grey-700' : 'border-grey-200 text-grey-500'"
              >
                {{ milestone.achieved ? 'Tercapai' : milestone.upcoming ? 'Selanjutnya' : 'Belum' }}
              </Badge>
            </div>
          </div>
        </div>

        <div
          v-if="nextMilestoneInfo && nextMilestoneInfo.remaining > 0"
          class="mt-6 rounded-lg bg-secondary-200 p-4"
        >
          <Typography variant="b2" color="text-grey-900">
            {{ nextMilestoneInfo.remaining }} booking lagi untuk mencapai milestone berikutnya
          </Typography>
        </div>
      </section>

      <section class="bg-white border rounded-xl shadow-sm p-6">
        <div class="mb-4">
          <Typography variant="h5" as="h2">
            Riwayat Booking
          </Typography>
        </div>
        <div class="rounded-lg border bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Layanan</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              <template v-if="bookingHistory.length">
                <TableRow
                  v-for="booking in bookingHistory"
                  :key="booking.idBooking"
                >
                  <TableCell>{{ booking.idBooking }}</TableCell>
                  <TableCell>{{ booking.tanggal }}</TableCell>
                  <TableCell>{{ booking.layanan }}</TableCell>
                  <TableCell>
                    <Badge
                      v-if="booking.status === 'COMPLETED'"
                      class="bg-primary-200 text-primary-800"
                    >
                      Selesai
                    </Badge>
                    <Badge
                      v-else
                      variant="outline"
                      class="border-grey-300 text-grey-700"
                    >
                      {{ getStatusLabel(booking.status) }}
                    </Badge>
                  </TableCell>
                </TableRow>
              </template>
              <TableEmpty v-else :colspan="4">
                Belum ada riwayat booking
              </TableEmpty>
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  </div>
</template>
