<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Pencil } from 'lucide-vue-next'

import { getLayananDetail } from '@/api/layanan'
import { getInventoryList } from '@/api/inventory'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { extractApiErrorMessage } from '@/lib/apiError'
import type { Layanan } from '@/types/layanan'
import type { InventoryItem } from '@/types/inventory'

const route = useRoute()
const router = useRouter()

const layanan = ref<Layanan | null>(null)
const isLoading = ref(true)
const errorMessage = ref('')
const layananId = String(route.params.id)
const inventoryNameMap = ref<Record<number, string>>({})

function formatCurrency(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function goBack() {
  router.push({ name: 'admin-layanan' })
}

function goEdit() {
  router.push({ name: 'admin-layanan-edit', params: { id: layananId } })
}

function resolveItemName(itemId: number, itemName?: string) {
  if (itemName?.trim()) return itemName
  return inventoryNameMap.value[itemId] || `Item #${itemId}`
}

async function loadInventoryNames() {
  try {
    const { data } = await getInventoryList()
    inventoryNameMap.value = data.reduce<Record<number, string>>((acc, item: InventoryItem) => {
      acc[item.id] = item.nama_barang
      return acc
    }, {})
  } catch {
    inventoryNameMap.value = {}
  }
}

onMounted(async () => {
  try {
    const [{ data }] = await Promise.all([
      getLayananDetail(layananId),
      loadInventoryNames(),
    ])
    layanan.value = data
  } catch (error: any) {
    errorMessage.value = extractApiErrorMessage(error, 'Gagal memuat detail layanan.')
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <div class="p-6 md:p-8 space-y-6">
    <button
      class="inline-flex items-center gap-2 text-sm text-grey-500 transition-colors hover:text-grey-800"
      @click="goBack"
    >
      <ArrowLeft class="size-4" />
      Kembali ke daftar
    </button>

    <div v-if="isLoading" class="py-16 text-center">
      <Typography variant="b3" color="text-grey-400">Memuat detail layanan...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-16 text-center">
      <Typography variant="b3" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else-if="layanan" class="grid gap-6 lg:grid-cols-[1fr_340px]">
      <section class="space-y-6 rounded-2xl border border-grey-200 bg-white p-6 shadow-sm">
        <div class="space-y-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center rounded-full bg-primary-100 px-2.5 py-1 text-xs font-semibold text-primary-700">
              {{ layanan.kategori?.nama || 'Tanpa kategori' }}
            </span>
            <span
              class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
              :class="layanan.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-grey-100 text-grey-500'"
            >
              {{ layanan.is_active ? 'Aktif' : 'Nonaktif' }}
            </span>
          </div>

          <Typography variant="h4">{{ layanan.nama }}</Typography>
          <Typography variant="b3" color="text-grey-600" class="whitespace-pre-wrap">
            {{ layanan.deskripsi || 'Tidak ada deskripsi untuk layanan ini.' }}
          </Typography>
        </div>

        <div class="grid grid-cols-1 gap-4 rounded-xl border border-grey-100 bg-grey-50 p-4 sm:grid-cols-3">
          <div>
            <p class="text-[11px] uppercase tracking-wide text-grey-400">Durasi</p>
            <p class="mt-1 text-sm font-semibold text-grey-900">{{ layanan.durasi_menit }} menit</p>
          </div>
          <div>
            <p class="text-[11px] uppercase tracking-wide text-grey-400">Harga</p>
            <p class="mt-1 text-sm font-semibold text-grey-900">{{ formatCurrency(layanan.harga) }}</p>
          </div>
          <div>
            <p class="text-[11px] uppercase tracking-wide text-grey-400">ID Layanan</p>
            <p class="mt-1 text-sm font-semibold text-grey-900 break-all">{{ layanan.id }}</p>
          </div>
        </div>

        <div class="space-y-3">
          <Typography variant="s1">Kebutuhan Bahan</Typography>
          <div
            v-if="!layanan.kebutuhan_bahan || !layanan.kebutuhan_bahan.length"
            class="rounded-xl border border-dashed border-grey-200 bg-grey-50 p-4 text-sm text-grey-500"
          >
            Layanan ini belum memiliki kebutuhan bahan.
          </div>
          <div v-else class="overflow-x-auto rounded-xl border border-grey-200">
            <table class="min-w-full divide-y divide-grey-200 text-sm">
              <thead class="bg-grey-50">
                <tr>
                  <th class="px-4 py-3 text-left font-medium text-grey-600">Item</th>
                  <th class="px-4 py-3 text-left font-medium text-grey-600">Jumlah per Use</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-grey-100 bg-white">
                <tr v-for="(item, index) in layanan.kebutuhan_bahan" :key="`${item.item_id}-${index}`">
                  <td class="px-4 py-3 text-grey-900">{{ resolveItemName(item.item_id, item.item_nama) }}</td>
                  <td class="px-4 py-3 text-grey-700">{{ item.jumlah_per_use }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="flex flex-wrap gap-2 border-t border-grey-100 pt-4">
          <Button variant="outline" @click="goBack">Kembali</Button>
          <Button @click="goEdit">
            <Pencil class="size-4" />
            Edit
          </Button>
        </div>
      </section>

      <aside class="space-y-4 rounded-2xl border border-grey-200 bg-white p-6 shadow-sm">
        <Typography variant="s1">Metadata Layanan</Typography>

        <div>
          <p class="text-[11px] uppercase tracking-wide text-grey-400">Kategori</p>
          <p class="mt-1 text-sm text-grey-900">{{ layanan.kategori?.nama || '-' }}</p>
        </div>

        <div>
          <p class="text-[11px] uppercase tracking-wide text-grey-400">Status</p>
          <p class="mt-1 text-sm text-grey-900">{{ layanan.is_active ? 'Aktif' : 'Nonaktif' }}</p>
        </div>

        <div>
          <p class="text-[11px] uppercase tracking-wide text-grey-400">Dibuat Pada</p>
          <p class="mt-1 text-sm text-grey-900">{{ formatDateTime(layanan.created_at) }}</p>
        </div>

        <div>
          <p class="text-[11px] uppercase tracking-wide text-grey-400">Diperbarui Pada</p>
          <p class="mt-1 text-sm text-grey-900">{{ formatDateTime(layanan.updated_at) }}</p>
        </div>
      </aside>
    </div>
  </div>
</template>
