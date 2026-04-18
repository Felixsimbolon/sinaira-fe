<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { MessageCircle, RefreshCw } from 'lucide-vue-next'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { getPromoRecommendations } from '@/api/recommendations'
import { extractApiErrorMessage } from '@/lib/apiError'
import { buildPromoRecommendationWhatsappUrl } from '@/lib/recommendationWhatsapp'
import type { PromoRecommendationItem } from '@/types/recommendation'

const recommendations = ref<PromoRecommendationItem[]>([])
const isLoading = ref<boolean>(true)
const errorMessage = ref<string>('')
const accessDeniedMessage = ref<string>('')
const searchQuery = ref<string>('')

const filteredRecommendations = computed<PromoRecommendationItem[]>(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return recommendations.value
  return recommendations.value.filter((item) => {
    const haystack = [
      item.namaCustomer,
      item.nomorTelepon,
      item.customerId,
      item.layananFavorit.join(' '),
      item.rekomendasiPromo.map((promo) => promo.title).join(' '),
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(query)
  })
})

async function fetchRecommendations() {
  isLoading.value = true
  errorMessage.value = ''
  accessDeniedMessage.value = ''

  try {
    const { data } = await getPromoRecommendations()
    recommendations.value = data.results ?? []
  } catch (error: any) {
    const apiStatus = error?.response?.status
    if (apiStatus === 401 || apiStatus === 403) {
      accessDeniedMessage.value =
        apiStatus === 401
          ? 'Sesi Anda sudah berakhir. Silakan login ulang untuk mengakses rekomendasi promo.'
          : 'Anda tidak memiliki akses ke halaman rekomendasi promo.'
    } else if (apiStatus === 500) {
      errorMessage.value = 'Terjadi kesalahan di server. Silakan coba lagi nanti.'
    } else {
      errorMessage.value = extractApiErrorMessage(error, 'Gagal memuat rekomendasi promo.')
    }
    recommendations.value = []
  } finally {
    isLoading.value = false
  }
}

function openWhatsappForCustomer(customer: PromoRecommendationItem) {
  const url = buildPromoRecommendationWhatsappUrl(customer)
  window.open(url, '_blank', 'noopener,noreferrer')
}

onMounted(fetchRecommendations)
</script>

<template>
  <div class="p-6 md:p-8 space-y-6">
    <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <Typography variant="h4">Rekomendasi Promo</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Saran promo yang dipersonalisasi untuk customer yang sering booking (≥ 3 treatment selesai).
        </Typography>
      </div>
      <Button variant="outline" :disabled="isLoading" @click="fetchRecommendations">
        <RefreshCw class="size-4" :class="{ 'animate-spin': isLoading }" />
        Muat Ulang
      </Button>
    </div>

    <div
      v-if="accessDeniedMessage"
      class="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800"
      role="alert"
    >
      {{ accessDeniedMessage }}
    </div>

    <div class="rounded-2xl border border-grey-200 bg-white p-4 space-y-4">
      <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Input
          v-model="searchQuery"
          placeholder="Cari nama customer, nomor, layanan, atau promo..."
          class="md:max-w-md"
        />
        <Typography v-if="!isLoading && !accessDeniedMessage" variant="c1" color="text-grey-500">
          Total {{ filteredRecommendations.length }} customer
        </Typography>
      </div>

      <div v-if="isLoading" class="py-14 text-center">
        <Typography variant="b3" color="text-grey-400">
          Memuat rekomendasi promo...
        </Typography>
      </div>

      <div v-else-if="errorMessage" class="py-14 text-center">
        <Typography variant="b3" color="text-red-500">{{ errorMessage }}</Typography>
      </div>

      <div v-else-if="!accessDeniedMessage" class="overflow-x-auto rounded-xl border border-grey-200">
        <table class="min-w-[1050px] w-full divide-y divide-grey-200 text-sm">
          <thead class="bg-grey-50">
            <tr>
              <th class="px-4 py-3 text-left font-medium text-grey-600">Nama Customer</th>
              <th class="px-4 py-3 text-left font-medium text-grey-600">No. Telepon</th>
              <th class="px-4 py-3 text-left font-medium text-grey-600">Total Booking</th>
              <th class="px-4 py-3 text-left font-medium text-grey-600">Layanan Favorit</th>
              <th class="px-4 py-3 text-left font-medium text-grey-600">Rekomendasi Promo</th>
              <th class="px-4 py-3 text-center font-medium text-grey-600">Aksi</th>
            </tr>
          </thead>
          <tbody v-if="filteredRecommendations.length" class="divide-y divide-grey-100 bg-white">
            <tr
              v-for="customer in filteredRecommendations"
              :key="customer.customerId + customer.nomorTelepon"
              class="hover:bg-grey-50 transition-colors"
            >
              <td class="px-4 py-4">
                <div class="space-y-1">
                  <Typography variant="b2">{{ customer.namaCustomer }}</Typography>
                  <Typography variant="c1" color="text-grey-500">
                    Booking ID: {{ customer.customerId }}
                  </Typography>
                </div>
              </td>
              <td class="px-4 py-4 text-grey-700">{{ customer.nomorTelepon }}</td>
              <td class="px-4 py-4">
                <Badge variant="secondary">{{ customer.totalBooking }}×</Badge>
              </td>
              <td class="px-4 py-4">
                <div v-if="customer.layananFavorit.length" class="flex flex-wrap gap-1.5">
                  <Badge
                    v-for="layanan in customer.layananFavorit"
                    :key="layanan"
                    variant="outline"
                    class="capitalize"
                  >
                    {{ layanan }}
                  </Badge>
                </div>
                <span v-else class="text-grey-400">-</span>
              </td>
              <td class="px-4 py-4">
                <div v-if="customer.rekomendasiPromo.length" class="space-y-1">
                  <Badge
                    v-if="customer.rekomendasiType === 'fallback'"
                    variant="outline"
                    class="border-amber-300 bg-amber-50 text-amber-700"
                  >
                    Saran umum
                  </Badge>
                  <div
                    v-for="promo in customer.rekomendasiPromo"
                    :key="promo.id"
                    class="rounded-lg border border-primary-100 bg-primary-50/50 px-3 py-2"
                  >
                    <Typography variant="b3" class="font-medium text-primary-800">
                      {{ promo.title }}
                    </Typography>
                    <Typography
                      v-if="promo.deskripsi"
                      variant="c1"
                      color="text-grey-600"
                      class="line-clamp-2"
                    >
                      {{ promo.deskripsi }}
                    </Typography>
                  </div>
                </div>
                <span v-else class="text-grey-400">Belum ada event/promo aktif</span>
              </td>
              <td class="px-4 py-4">
                <div class="flex items-center justify-center">
                  <Button
                    size="sm"
                    variant="outline"
                    class="gap-1.5 text-emerald-700 border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                    title="Kirim rekomendasi via WhatsApp"
                    @click="openWhatsappForCustomer(customer)"
                  >
                    <MessageCircle class="size-4" />
                    WhatsApp
                  </Button>
                </div>
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr>
              <td colspan="6" class="px-4 py-10 text-center text-sm text-grey-500">
                Tidak ada data rekomendasi promo
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
