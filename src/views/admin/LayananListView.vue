<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getLayananList, deleteLayanan, getLayananKategoriList } from '@/api/layanan'
import type { Layanan, LayananKategori } from '@/types/layanan'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Eye, Pencil, Plus, Trash2 } from 'lucide-vue-next'

const router = useRouter()

const layananList = ref<Layanan[]>([])
const kategoriList = ref<LayananKategori[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const searchQuery = ref('')
const selectedKategoriId = ref('all')
const selectedStatus = ref<'all' | 'active' | 'inactive'>('all')

onMounted(async () => {
  try {
    const [layananRes, kategoriRes] = await Promise.all([
      getLayananList(),
      getLayananKategoriList(),
    ])
    layananList.value = layananRes.data
    kategoriList.value = kategoriRes.data
  } catch {
    errorMessage.value = 'Gagal memuat data layanan.'
  } finally {
    isLoading.value = false
  }
})

const filteredLayanan = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return layananList.value.filter((l) => {
    const matchSearch = !q ||
      l.nama.toLowerCase().includes(q) ||
      (l.kategori?.nama ?? '').toLowerCase().includes(q)
    const matchKategori = selectedKategoriId.value === 'all' || l.kategori_id === selectedKategoriId.value
    const matchStatus =
      selectedStatus.value === 'all' ||
      (selectedStatus.value === 'active' && l.is_active) ||
      (selectedStatus.value === 'inactive' && !l.is_active)
    return matchSearch && matchKategori && matchStatus
  })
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

const totalPages = computed(() => showAll.value ? 1 : Math.max(1, Math.ceil(filteredLayanan.value.length / pageSize.value)))
const paginatedLayanan = computed(() => {
  if (showAll.value) return filteredLayanan.value
  const start = currentPage.value * pageSize.value
  return filteredLayanan.value.slice(start, start + pageSize.value)
})

function formatRupiah(value: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value)
}

function openDetail(layananId: string) {
  router.push(`/admin/layanan/${layananId}`)
}

async function handleDelete(layanan: Layanan) {
  const confirmed = window.confirm(`Yakin ingin menghapus "${layanan.nama}"?`)
  if (!confirmed) return
  try {
    await deleteLayanan(layanan.id)
    layananList.value = layananList.value.filter((l) => l.id !== layanan.id)
  } catch {
    errorMessage.value = 'Gagal menghapus layanan.'
  }
}
</script>

<template>
  <div class="p-8 space-y-6">
    <div class="flex items-center justify-between gap-4">
      <div>
        <Typography variant="h4">Manajemen Layanan</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Kelola daftar layanan beserta kategori, durasi, dan harga.
        </Typography>
      </div>
      <Button class="shrink-0" as-child>
        <router-link to="/admin/layanan/create">
          <Plus class="size-4" />
          Tambah Layanan
        </router-link>
      </Button>
    </div>

    <div class="rounded-xl border bg-white px-4 py-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <Input
        v-model="searchQuery"
        placeholder="Cari nama atau kategori..."
        class="md:max-w-lg"
      />
      <div class="flex gap-3">
        <select
          v-model="selectedKategoriId"
          class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none md:w-44"
        >
          <option value="all">Semua Kategori</option>
          <option v-for="k in kategoriList" :key="k.id" :value="k.id">
            {{ k.nama }}
          </option>
        </select>
        <select
          v-model="selectedStatus"
          class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none md:w-36"
        >
          <option value="all">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
        </select>
      </div>
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat data layanan...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else class="rounded-xl border bg-white">
      <table class="min-w-full divide-y divide-grey-200 text-sm">
        <thead class="bg-grey-50">
          <tr>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Kategori</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Nama Layanan</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Durasi</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Harga</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Status</th>
            <th class="px-4 py-3 text-center font-medium text-grey-600">Aksi</th>
          </tr>
        </thead>
        <tbody v-if="paginatedLayanan.length" class="divide-y divide-grey-100">
          <tr
            v-for="l in paginatedLayanan"
            :key="l.id"
            class="cursor-pointer hover:bg-grey-50 transition-colors"
            @click="openDetail(l.id)"
          >
            <td class="px-4 py-3">
              <span class="inline-flex items-center rounded-full bg-primary-200 text-primary-700 text-xs px-2.5 py-0.5 font-medium">
                {{ l.kategori?.nama || '-' }}
              </span>
            </td>
            <td class="px-4 py-3 font-medium text-grey-900">{{ l.nama }}</td>
            <td class="px-4 py-3 text-grey-800">{{ l.durasi_menit }} menit</td>
            <td class="px-4 py-3 font-medium text-grey-900">{{ formatRupiah(l.harga) }}</td>
            <td class="px-4 py-3">
              <span
                class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                :class="l.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-grey-100 text-grey-500'"
              >
                {{ l.is_active ? 'Aktif' : 'Nonaktif' }}
              </span>
            </td>
            <td class="px-4 py-3">
              <div class="flex items-center justify-center gap-1">
                <button
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700"
                  @click.stop="openDetail(l.id)"
                >
                  <Eye class="size-4" />
                </button>
                <button
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700"
                  @click.stop="router.push(`/admin/layanan/${l.id}/edit`)"
                >
                  <Pencil class="size-4" />
                </button>
                <button
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-red-100 hover:text-red-600"
                  @click.stop="handleDelete(l)"
                >
                  <Trash2 class="size-4" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
        <tbody v-else>
          <tr>
            <td colspan="6" class="px-4 py-6 text-center text-sm text-grey-500">
              Tidak ada layanan ditemukan.
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="filteredLayanan.length" class="flex items-center justify-between border-t border-grey-200 px-4 py-3">
        <div class="flex items-center gap-3">
          <span class="text-xs text-grey-500">
            Menampilkan {{ paginatedLayanan.length }} dari {{ filteredLayanan.length }} layanan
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
          <span class="text-xs text-grey-600 min-w-[60px] text-center">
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
