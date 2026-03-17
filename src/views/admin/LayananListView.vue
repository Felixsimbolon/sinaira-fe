<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getLayananList, deleteLayanan, getLayananKategoriList } from '@/api/layanan'
import type { Layanan, LayananKategori } from '@/types/layanan'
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
import { Pencil, Plus, Trash2 } from 'lucide-vue-next'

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
    const data = layananRes.data
    layananList.value = data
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

function formatRupiah(value: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value)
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
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <Typography variant="h4">Manajemen Layanan</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Kelola daftar layanan beserta kategori, durasi, dan harga.
        </Typography>
      </div>
      <Button as-child>
        <router-link to="/admin/layanan/create">
          <Plus class="size-4" />
          Tambah Layanan
        </router-link>
      </Button>
    </div>

    <!-- Search -->
    <div class="max-w-sm">
      <Input
        v-model="searchQuery"
        placeholder="Cari nama atau kategori..."
      />
    </div>

    <div class="flex flex-wrap gap-3">
      <select
        v-model="selectedKategoriId"
        class="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none"
      >
        <option value="all">Semua Kategori</option>
        <option v-for="k in kategoriList" :key="k.id" :value="k.id">
          {{ k.nama }}
        </option>
      </select>

      <select
        v-model="selectedStatus"
        class="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none"
      >
        <option value="all">Semua Status</option>
        <option value="active">Aktif</option>
        <option value="inactive">Nonaktif</option>
      </select>
    </div>

    <!-- Error -->
    <div v-if="errorMessage" class="py-3 text-center">
      <Typography variant="b3" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <!-- Loading -->
    <div v-else-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat data layanan...</Typography>
    </div>

    <!-- Table -->
    <div v-else class="rounded-lg border bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Kategori</TableHead>
            <TableHead>Nama Layanan</TableHead>
            <TableHead>Durasi</TableHead>
            <TableHead>Harga</TableHead>
            <TableHead>Status</TableHead>
            <TableHead class="w-24 text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <template v-if="filteredLayanan.length">
            <TableRow v-for="l in filteredLayanan" :key="l.id">
              <TableCell>
                <span class="inline-flex items-center rounded-full bg-primary-100 text-primary-700 text-xs px-2 py-0.5 font-medium">
                  {{ l.kategori?.nama || '-' }}
                </span>
              </TableCell>
              <TableCell class="font-medium">{{ l.nama }}</TableCell>
              <TableCell>{{ l.durasi_menit }} menit</TableCell>
              <TableCell>{{ formatRupiah(l.harga) }}</TableCell>
              <TableCell>
                <span
                  class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
                  :class="l.is_active ? 'bg-green-100 text-green-700' : 'bg-grey-200 text-grey-600'"
                >
                  {{ l.is_active ? 'Aktif' : 'Nonaktif' }}
                </span>
              </TableCell>
              <TableCell class="flex items-center justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  :aria-label="'Edit ' + l.nama"
                  @click="router.push(`/admin/layanan/${l.id}/edit`)"
                >
                  <Pencil class="size-4 text-grey-500" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  :aria-label="'Hapus ' + l.nama"
                  @click="handleDelete(l)"
                >
                  <Trash2 class="size-4 text-red-500" />
                </Button>
              </TableCell>
            </TableRow>
          </template>
          <TableEmpty v-else :colspan="6">
            <Typography variant="b3" color="text-grey-400">
              Tidak ada layanan ditemukan.
            </Typography>
          </TableEmpty>
        </TableBody>
      </Table>
    </div>
  </div>
</template>
