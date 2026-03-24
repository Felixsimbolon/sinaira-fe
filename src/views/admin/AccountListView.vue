<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import type { Account } from '@/types/account'
import { ROLE_LABELS } from '@/types/account'
import { getAccounts } from '@/api/accounts'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Eye, Pencil, Plus } from 'lucide-vue-next'

const router = useRouter()

const accounts = ref<Account[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const searchQuery = ref('')
const roleFilter = ref('ALL')
const statusFilter = ref('ALL')

onMounted(async () => {
  try {
    const { data } = await getAccounts()
    accounts.value = data
  } catch {
    errorMessage.value = 'Gagal memuat data akun.'
  } finally {
    isLoading.value = false
  }
})

const filteredData = computed(() => {
  let result = accounts.value
  if (roleFilter.value !== 'ALL') result = result.filter((a) => a.role === roleFilter.value)
  if (statusFilter.value !== 'ALL') {
    const isActive = statusFilter.value === 'ACTIVE'
    result = result.filter((a) => a.is_active === isActive)
  }
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(
      (a) => a.name.toLowerCase().includes(q) || a.username.toLowerCase().includes(q) || a.email.toLowerCase().includes(q),
    )
  }
  return result
})

const pageSizeOptions = [10, 20, 50] as const
const pageSize = ref<number>(10)
const showAll = ref(false)
const currentPage = ref(0)

function handlePageSizeChange(val: string) {
  if (val === 'all') {
    showAll.value = true
  } else {
    showAll.value = false
    pageSize.value = Number(val)
  }
  currentPage.value = 0
}

const totalPages = computed(() => showAll.value ? 1 : Math.max(1, Math.ceil(filteredData.value.length / pageSize.value)))
const paginatedData = computed(() => {
  if (showAll.value) return filteredData.value
  const start = currentPage.value * pageSize.value
  return filteredData.value.slice(start, start + pageSize.value)
})

const roleOptions = [
  { label: 'Semua', value: 'ALL' },
  { label: 'Owner', value: 'OWNER' },
  { label: 'Supervisor', value: 'SUPERVISOR' },
  { label: 'Admin', value: 'ADMIN' },
  { label: 'Therapist', value: 'THERAPIST' },
]

const statusOptions = [
  { label: 'Semua', value: 'ALL' },
  { label: 'Aktif', value: 'ACTIVE' },
  { label: 'Nonaktif', value: 'INACTIVE' },
]
</script>

<template>
  <div class="p-8 space-y-6">
    <div class="flex items-center justify-between gap-4">
      <div>
        <Typography variant="h4">Daftar Akun</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Kelola akun pengguna sistem SiNaira.
        </Typography>
      </div>
      <Button class="shrink-0" @click="router.push('/admin/accounts/create')">
        <Plus class="size-4" />
        Tambah Akun
      </Button>
    </div>

    <div class="rounded-xl border bg-white px-4 py-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <Input
        v-model="searchQuery"
        placeholder="Cari berdasarkan nama, username, atau email..."
        class="md:max-w-lg"
      />
      <div class="flex gap-3">
        <select
          v-model="roleFilter"
          class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none md:w-40"
        >
          <option v-for="opt in roleOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
        <select
          v-model="statusFilter"
          class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none md:w-36"
        >
          <option v-for="opt in statusOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
      </div>
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat data...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else class="rounded-xl border bg-white overflow-hidden">
      <div class="overflow-x-auto">
        <table class="min-w-190 w-full divide-y divide-grey-200 text-sm">
        <thead class="bg-grey-50">
          <tr>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Nama</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Username</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Email</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Peran</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Status</th>
            <th class="px-4 py-3 text-right font-medium text-grey-600">Aksi</th>
          </tr>
        </thead>
        <tbody v-if="paginatedData.length" class="divide-y divide-grey-100">
          <tr
            v-for="account in paginatedData"
            :key="account.id"
            class="hover:bg-grey-50 transition-colors"
          >
            <td class="px-4 py-3 font-medium text-grey-900">{{ account.name }}</td>
            <td class="px-4 py-3 text-grey-800">{{ account.username }}</td>
            <td class="px-4 py-3 text-grey-800">{{ account.email }}</td>
            <td class="px-4 py-3 text-grey-800">{{ ROLE_LABELS[account.role] ?? account.role }}</td>
            <td class="px-4 py-3">
              <span
                class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                :class="account.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-grey-100 text-grey-500'"
              >
                {{ account.is_active ? 'Aktif' : 'Nonaktif' }}
              </span>
            </td>
            <td class="px-4 py-3">
              <div class="flex items-center justify-end gap-1">
                <button
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700"
                  @click="router.push(`/admin/accounts/${account.id}`)"
                >
                  <Eye class="size-4" />
                </button>
                <button
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700"
                  @click="router.push(`/admin/accounts/${account.id}/edit`)"
                >
                  <Pencil class="size-4" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
        <tbody v-else>
          <tr>
            <td colspan="6" class="px-4 py-6 text-center text-sm text-grey-500">
              Tidak ada akun ditemukan.
            </td>
          </tr>
        </tbody>
        </table>
      </div>
      <div v-if="filteredData.length" class="flex items-center justify-between border-t border-grey-200 px-4 py-3">
        <div class="flex items-center gap-3">
          <span class="text-xs text-grey-500">
            Menampilkan {{ paginatedData.length }} dari {{ filteredData.length }} akun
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
    </div>
  </div>
</template>
