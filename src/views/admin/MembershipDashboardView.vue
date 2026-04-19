<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Input } from '@/components/ui/input'
import { exportMembershipAdminSummary, getMembershipAdminSummary } from '@/api/membership'
import type { MembershipAdminSummaryItem } from '@/types/membership'

type MembershipOrdering = 'totalBooking' | '-totalBooking' | 'totalPembayaran' | '-totalPembayaran'
type SortableField = 'totalBooking' | 'totalPembayaran'

const router = useRouter()

const rows = ref<MembershipAdminSummaryItem[]>([])
const isLoading = ref(true)
const isExporting = ref(false)
const errorMessage = ref('')
const searchQuery = ref('')
const ordering = ref<MembershipOrdering>('-totalBooking')

const pageSizeOptions = [10, 20, 50] as const
const pageSize = ref<number>(10)
const showAll = ref(false)
const currentPage = ref(0)

const paginatedRows = computed(() => {
  if (showAll.value) return rows.value
  const start = currentPage.value * pageSize.value
  return rows.value.slice(start, start + pageSize.value)
})

const totalPages = computed(() => (
  showAll.value ? 1 : Math.max(1, Math.ceil(rows.value.length / pageSize.value))
))

function handlePageSizeChange(val: string) {
  if (val === 'all') {
    showAll.value = true
  } else {
    showAll.value = false
    pageSize.value = Number(val)
  }
  currentPage.value = 0
}

function formatCurrency(value: number) {
  return value.toLocaleString('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

function getSortIndicator(field: SortableField) {
  if (ordering.value === field) return '↑'
  if (ordering.value === `-${field}`) return '↓'
  return ''
}

function toggleSort(field: SortableField) {
  ordering.value = ordering.value === field ? `-${field}` : field
  fetchMembership()
}

function goToDetail(row: MembershipAdminSummaryItem) {
  router.push(`/admin/membership/${row.nomorTelepon}`)
}

async function fetchMembership() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await getMembershipAdminSummary({
      search: searchQuery.value || undefined,
      ordering: ordering.value,
    })
    rows.value = data.results
    currentPage.value = 0
  } catch (error: any) {
    if (error?.response?.status === 403) {
      errorMessage.value = 'Tidak memiliki akses.'
    } else {
      errorMessage.value = 'Gagal memuat data membership.'
    }
  } finally {
    isLoading.value = false
  }
}

async function handleExportCsv() {
  isExporting.value = true
  errorMessage.value = ''

  try {
    const { data } = await exportMembershipAdminSummary({
      search: searchQuery.value || undefined,
      ordering: ordering.value,
    })

    const url = URL.createObjectURL(data)
    const link = document.createElement('a')
    link.href = url
    link.download = 'membership.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  } catch (error: any) {
    if (error?.response?.status === 403) {
      errorMessage.value = 'Tidak memiliki akses.'
    } else {
      errorMessage.value = 'Gagal mengunduh data membership.'
    }
  } finally {
    isExporting.value = false
  }
}

onMounted(fetchMembership)
</script>

<template>
  <div class="p-8 space-y-6">
    <div>
      <Typography variant="h4">Membership</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Pantau loyalitas customer berdasarkan booking yang selesai.
      </Typography>
    </div>

    <div class="rounded-xl border bg-white px-4 py-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <Input
        v-model="searchQuery"
        placeholder="Cari berdasarkan nama atau nomor telepon..."
        class="md:max-w-lg"
        @keyup.enter="fetchMembership"
      />
      <div class="flex flex-col gap-2 md:flex-row">
        <button
          class="h-10 rounded-md border border-grey-300 bg-white px-4 py-2 text-sm font-medium text-grey-700 transition-colors hover:bg-grey-50 disabled:opacity-50 disabled:cursor-not-allowed md:w-auto w-full"
          :disabled="isExporting"
          @click="handleExportCsv"
        >
          {{ isExporting ? 'Mengunduh...' : 'Unduh ke CSV' }}
        </button>
        <button
          class="h-10 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-700 md:w-auto w-full"
          @click="fetchMembership"
        >
          Terapkan
        </button>
      </div>
    </div>

    <div v-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else class="bg-white rounded-xl border border-grey-200 shadow-sm overflow-hidden">
      <div v-if="isLoading" class="text-center py-6 text-gray-500">
        Loading...
      </div>

      <div v-else-if="!rows.length" class="text-center py-6 text-gray-500">
        Data membership tidak tersedia
      </div>

      <template v-else>
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nama
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nomor Telepon
                </th>
                <th
                  class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer select-none"
                  @click="toggleSort('totalBooking')"
                >
                  Total Booking {{ getSortIndicator('totalBooking') }}
                </th>
                <th
                  class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer select-none"
                  @click="toggleSort('totalPembayaran')"
                >
                  Total Pembayaran {{ getSortIndicator('totalPembayaran') }}
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Layanan Terbanyak
                </th>
              </tr>
            </thead>

            <tbody class="bg-white divide-y divide-gray-200">
              <tr
                v-for="row in paginatedRows"
                :key="row.idCustomer"
                class="hover:bg-gray-50 cursor-pointer"
                @click="goToDetail(row)"
              >
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                  {{ row.namaCustomer }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                  {{ row.nomorTelepon }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                  {{ row.totalBooking }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                  {{ formatCurrency(row.totalPembayaran) }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                  {{ row.layananTerbanyak || '-' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="rows.length" class="flex items-center justify-between border-t border-grey-200 px-4 py-3">
          <div class="flex items-center gap-3">
            <span class="text-xs text-grey-500">
              Menampilkan {{ paginatedRows.length }} dari {{ rows.length }} customer
            </span>
            <select
              class="h-7 rounded border border-grey-300 bg-white px-1.5 text-xs outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
              :value="showAll ? 'all' : pageSize"
              @change="handlePageSizeChange(($event.target as HTMLSelectElement).value)"
            >
              <option v-for="s in pageSizeOptions" :key="s" :value="s">{{ s }} / halaman</option>
              <option value="all">Semua</option>
            </select>
          </div>

          <div v-if="!showAll" class="flex items-center gap-1.5">
            <button
              class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700 disabled:opacity-30 disabled:pointer-events-none"
              :disabled="currentPage === 0"
              @click="currentPage--"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>
            </button>
            <span class="text-xs text-grey-600 min-w-15 text-center">
              {{ currentPage + 1 }} / {{ totalPages }}
            </span>
            <button
              class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700 disabled:opacity-30 disabled:pointer-events-none"
              :disabled="currentPage >= totalPages - 1"
              @click="currentPage++"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clip-rule="evenodd" /></svg>
            </button>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
