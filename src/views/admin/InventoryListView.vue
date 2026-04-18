<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { AxiosError } from 'axios'
import {
  getInventoryList,
  updateInventoryItem,
  deleteInventoryItem,
} from '@/api/inventory'
import type { InventoryDuplicateError, InventoryItem, InventoryPayload } from '@/types/inventory'
import {
  INVENTORY_KATEGORI_OPTIONS,
  INVENTORY_LOKASI_OPTIONS,
} from '@/constants/inventoryChoices'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import InventoryForm from '@/components/inventory/InventoryForm.vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Pencil, Plus, Trash2 } from 'lucide-vue-next'

function normalizeServerErrors(data: Record<string, unknown>): Record<string, string[]> {
  const norm: Record<string, string[]> = {}
  for (const [k, v] of Object.entries(data)) {
    if (Array.isArray(v)) norm[k] = v.map(String)
    else if (typeof v === 'string') norm[k] = [v]
  }
  return norm
}

const items = ref<InventoryItem[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const searchQuery = ref('')
const filterKategori = ref<string>('all')
const filterLokasi = ref<string>('all')

const editOpen = ref(false)
const editingItem = ref<InventoryItem | null>(null)
const editLoading = ref(false)
const editServerErrors = ref<Record<string, string[]>>({})

const deleteOpen = ref(false)
const deletingItem = ref<InventoryItem | null>(null)
const deleteLoading = ref(false)

const bannerSuccess = ref('')
const bannerInfo = ref('')

const route = useRoute()
const router = useRouter()

onMounted(async () => {
  await fetchList()
  handleEditIdFromQuery()
})

function handleEditIdFromQuery() {
  const rawId = route.query.editId
  if (!rawId) return
  const id = Number(Array.isArray(rawId) ? rawId[0] : rawId)
  if (!Number.isFinite(id)) {
    clearEditQuery()
    return
  }
  const match = items.value.find((i) => i.id === id)
  const duplicateNameRaw = route.query.duplicateName
  const duplicateName = Array.isArray(duplicateNameRaw) ? duplicateNameRaw[0] : duplicateNameRaw
  if (match) {
    bannerInfo.value = duplicateName
      ? `Item "${duplicateName}" sudah terdaftar. Silakan perbarui data di bawah ini.`
      : 'Silakan perbarui data item berikut.'
    openEdit(match)
  } else {
    errorMessage.value = 'Item yang ingin diedit tidak ditemukan.'
  }
  clearEditQuery()
}

function clearEditQuery() {
  const { editId: _e, duplicateName: _n, ...rest } = route.query
  router.replace({ path: route.path, query: rest })
}

async function fetchList() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const { data } = await getInventoryList()
    items.value = Array.isArray(data) ? data : []
  } catch (err) {
    const ax = err as AxiosError<{ detail?: string }>
    if (ax.response?.status === 403) {
      errorMessage.value = 'Anda tidak memiliki izin melihat inventori (hanya OWNER).'
    } else {
      errorMessage.value = 'Gagal memuat data inventori.'
    }
    items.value = []
  } finally {
    isLoading.value = false
  }
}

const filteredItems = computed(() => {
  let list = items.value
  if (filterKategori.value !== 'all') {
    list = list.filter((i) => i.kategori === filterKategori.value)
  }
  if (filterLokasi.value !== 'all') {
    list = list.filter((i) => i.lokasi === filterLokasi.value)
  }
  const q = searchQuery.value.toLowerCase().trim()
  if (!q) return list
  return list.filter(
    (i) =>
      i.nama_barang.toLowerCase().includes(q) ||
      i.kategori.toLowerCase().includes(q) ||
      (i.keterangan || '').toLowerCase().includes(q),
  )
})

function openEdit(row: InventoryItem) {
  editingItem.value = row
  editServerErrors.value = {}
  editOpen.value = true
}

function closeEdit() {
  editOpen.value = false
  editingItem.value = null
  bannerInfo.value = ''
}

async function onEditSubmit(payload: InventoryPayload) {
  if (!editingItem.value) return
  editLoading.value = true
  editServerErrors.value = {}
  try {
    const { data } = await updateInventoryItem(editingItem.value.id, payload)
    const idx = items.value.findIndex((i) => i.id === editingItem.value!.id)
    if (idx !== -1) items.value[idx] = data
    bannerSuccess.value = 'Perubahan disimpan.'
    setTimeout(() => {
      bannerSuccess.value = ''
    }, 3000)
    closeEdit()
  } catch (err) {
    const axiosErr = err as AxiosError<InventoryDuplicateError & Record<string, unknown>>
    const status = axiosErr.response?.status
    const data = axiosErr.response?.data

    if (status === 409 && data && typeof data === 'object' && 'existing_item' in data && data.existing_item) {
      editServerErrors.value = {
        nama_barang: [data.detail || 'Nama sudah dipakai item lain di lokasi ini.'],
      }
      return
    }

    if (data && typeof data === 'object') {
      editServerErrors.value = normalizeServerErrors(data as Record<string, unknown>)
    }
  } finally {
    editLoading.value = false
  }
}

function openDelete(row: InventoryItem) {
  deletingItem.value = row
  deleteOpen.value = true
}

async function confirmDelete() {
  if (!deletingItem.value) return
  deleteLoading.value = true
  try {
    await deleteInventoryItem(deletingItem.value.id)
    items.value = items.value.filter((i) => i.id !== deletingItem.value!.id)
    bannerSuccess.value = 'Item dihapus dari daftar.'
    setTimeout(() => {
      bannerSuccess.value = ''
    }, 3000)
    deleteOpen.value = false
    deletingItem.value = null
  } catch {
    errorMessage.value = 'Gagal menghapus item.'
  } finally {
    deleteLoading.value = false
  }
}

function editInitial(): Partial<InventoryPayload> | null {
  if (!editingItem.value) return null
  return {
    nama_barang: editingItem.value.nama_barang,
    kategori: editingItem.value.kategori,
    lokasi: editingItem.value.lokasi,
    jumlah_stok: editingItem.value.jumlah_stok,
    threshold_minimum: editingItem.value.threshold_minimum,
    keterangan: editingItem.value.keterangan ?? '',
  }
}

function rowClass(row: InventoryItem) {
  return row.status_stok === 'Low Stock' ? 'bg-yellow-50/80 hover:bg-yellow-50' : ''
}
</script>

<template>
  <div class="p-8 space-y-6">
    <div class="flex items-center justify-between gap-4">
      <div>
        <Typography variant="h4">Inventori</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Kelola stok per lokasi (Cilegon, Serang, Batam). Filter kategori dan lokasi untuk meninjau item.
        </Typography>
      </div>
      <Button class="shrink-0" as-child>
        <router-link to="/admin/inventory/create">
          <Plus class="size-4" />
          Tambah Barang
        </router-link>
      </Button>
    </div>

    <div
      v-if="bannerSuccess"
      class="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900"
    >
      {{ bannerSuccess }}
    </div>

    <div
      v-if="bannerInfo"
      class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      {{ bannerInfo }}
    </div>

    <div
      v-if="errorMessage"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <div class="rounded-xl border bg-white px-4 py-3 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
      <Input
        v-model="searchQuery"
        placeholder="Cari nama, kategori, atau keterangan..."
        class="lg:max-w-md lg:flex-1"
      />
      <div class="flex flex-wrap gap-3">
        <select
          v-model="filterKategori"
          class="h-10 min-w-[200px] rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
        >
          <option value="all">Semua kategori</option>
          <option v-for="k in INVENTORY_KATEGORI_OPTIONS" :key="k" :value="k">
            {{ k }}
          </option>
        </select>
        <select
          v-model="filterLokasi"
          class="h-10 min-w-[160px] rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
        >
          <option value="all">Semua lokasi</option>
          <option v-for="loc in INVENTORY_LOKASI_OPTIONS" :key="loc" :value="loc">
            {{ loc }}
          </option>
        </select>
      </div>
    </div>

    <div class="rounded-xl border bg-white overflow-hidden">
      <div v-if="isLoading" class="p-12 text-center text-sm text-grey-500">Memuat data...</div>
      <template v-else>
        <div v-if="filteredItems.length === 0" class="p-12 text-center text-sm text-grey-500">
          Data tidak tersedia
        </div>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b bg-grey-50 text-xs font-semibold uppercase tracking-wide text-grey-600">
              <tr>
                <th class="px-4 py-3">Nama Barang</th>
                <th class="px-4 py-3">Kategori</th>
                <th class="px-4 py-3">Lokasi</th>
                <th class="px-4 py-3 text-right">Jumlah Stok</th>
                <th class="px-4 py-3">Status Stok</th>
                <th class="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in filteredItems"
                :key="row.id"
                class="border-b border-grey-100 transition-colors hover:bg-grey-50"
                :class="rowClass(row)"
              >
                <td class="px-4 py-3 font-medium text-grey-900">{{ row.nama_barang }}</td>
                <td class="px-4 py-3 text-grey-700">{{ row.kategori }}</td>
                <td class="px-4 py-3">
                  <span class="rounded-md bg-grey-100 px-2 py-0.5 text-xs font-medium text-grey-800">
                    {{ row.lokasi }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right tabular-nums">{{ row.jumlah_stok }}</td>
                <td class="px-4 py-3">
                  <span
                    v-if="row.status_stok === 'Low Stock'"
                    class="inline-flex rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800"
                  >
                    Low Stock
                  </span>
                  <span
                    v-else
                    class="inline-flex rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold text-primary-800"
                  >
                    Normal
                  </span>
                </td>
                <td class="px-4 py-3">
                  <div class="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" class="rounded-full" title="Edit" @click="openEdit(row)">
                      <Pencil class="size-4 text-grey-600" />
                    </Button>
                    <Button variant="ghost" size="icon" class="rounded-full" title="Hapus" @click="openDelete(row)">
                      <Trash2 class="size-4 text-red-600" />
                    </Button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>

    <Dialog :open="editOpen" @update:open="(v) => !v && closeEdit()">
      <DialogContent class="w-[min(100vw-2rem,56rem)] max-w-none max-h-[90vh] overflow-y-auto p-8 sm:p-10">
        <DialogHeader>
          <DialogTitle>Edit Barang</DialogTitle>
          <DialogDescription>Perbarui kategori, lokasi, stok, threshold, dan keterangan.</DialogDescription>
        </DialogHeader>
        <InventoryForm
          v-if="editingItem"
          :key="editingItem.id"
          mode="edit"
          :is-loading="editLoading"
          :server-errors="editServerErrors"
          :initial="editInitial()"
          :existing-items="items"
          :exclude-id="editingItem.id"
          @submit="onEditSubmit"
          @cancel="closeEdit"
        />
      </DialogContent>
    </Dialog>

    <Dialog :open="deleteOpen" @update:open="(v) => (deleteOpen = v)">
      <DialogContent class="max-w-md">
        <DialogHeader>
          <DialogTitle>Hapus dari daftar?</DialogTitle>
          <DialogDescription>
            <span v-if="deletingItem">
              "{{ deletingItem.nama_barang }}" akan disembunyikan (soft delete) dan tidak muncul lagi di daftar.
            </span>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" :disabled="deleteLoading" @click="deleteOpen = false">Batal</Button>
          <Button variant="destructive" :disabled="deleteLoading" @click="confirmDelete">
            {{ deleteLoading ? 'Menghapus...' : 'Hapus' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
