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
  getInventoryAssignmentInactiveThreshold,
  updateInventoryAssignmentInactiveThreshold,
} from '@/api/inventoryThreshold'
import { createSupplyAssignment } from '@/api/supplyAssignment'
import { getTherapists } from '@/api/therapists'
import { useAuthStore } from '@/stores/auth'
import type { Therapist } from '@/types/therapist'
import {
  INVENTORY_KATEGORI_OPTIONS,
  INVENTORY_LOKASI_OPTIONS,
} from '@/constants/inventoryChoices'
import { extractApiErrorMessage } from '@/lib/apiError'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import InventoryForm from '@/components/inventory/InventoryForm.vue'
import InventoryThresholdDialog from '@/components/inventory/InventoryThresholdDialog.vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Copy, PackagePlus, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-vue-next'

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
const authStore = useAuthStore()

const allowedRoles = ['OWNER', 'SUPERVISOR']
const isForbidden = computed(() => !allowedRoles.includes(authStore.currentRole ?? ''))

const editOpen = ref(false)
const editingItem = ref<InventoryItem | null>(null)
const editLoading = ref(false)
const editServerErrors = ref<Record<string, string[]>>({})

const deleteOpen = ref(false)
const deletingItem = ref<InventoryItem | null>(null)
const deleteLoading = ref(false)

interface AssignDraftRow {
  key: number
  itemId: string
  therapistId: string
  quantityAssigned: string
  notes: string
  errors: Record<string, string[]>
}

const assignOpen = ref(false)
const assignLoading = ref(false)
const assignRows = ref<AssignDraftRow[]>([])
const assignSummary = ref('')
const assignGeneralError = ref('')
const therapists = ref<Therapist[]>([])
const therapistsLoading = ref(false)
const nextAssignRowKey = ref(1)

const thresholdOpen = ref(false)
const thresholdItem = ref<InventoryItem | null>(null)
const thresholdInitialValue = ref<number | null>(null)
const thresholdIsFetching = ref(false)
const thresholdIsSaving = ref(false)
const thresholdRequestError = ref('')
const thresholdServerErrors = ref<Record<string, string[]>>({})
const thresholdByItemId = ref<Record<number, number>>({})

const bannerSuccess = ref('')
const bannerInfo = ref('')

const route = useRoute()
const router = useRouter()

onMounted(async () => {
  if (isForbidden.value) {
    isLoading.value = false
    return
  }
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
      errorMessage.value =
        'Anda tidak memiliki izin melihat inventori (hanya OWNER dan SUPERVISOR).'
    } else {
      errorMessage.value = 'Gagal memuat data inventori.'
    }
    items.value = []
  } finally {
    isLoading.value = false
  }
}

function closeThresholdDialog() {
  thresholdOpen.value = false
  thresholdItem.value = null
  thresholdInitialValue.value = null
  thresholdIsFetching.value = false
  thresholdIsSaving.value = false
  thresholdRequestError.value = ''
  thresholdServerErrors.value = {}
}

function thresholdValueForItem(itemId: number) {
  if (Object.prototype.hasOwnProperty.call(thresholdByItemId.value, itemId)) {
    return thresholdByItemId.value[itemId] ?? null
  }
  return null
}

async function loadThresholdForItem(itemId: number) {
  thresholdIsFetching.value = true
  thresholdRequestError.value = ''
  thresholdServerErrors.value = {}
  try {
    const { data } = await getInventoryAssignmentInactiveThreshold(itemId)
    thresholdInitialValue.value = data.assignment_inactive_after_days
    thresholdByItemId.value = {
      ...thresholdByItemId.value,
      [itemId]: data.assignment_inactive_after_days,
    }
  } catch (err) {
    const status = (err as AxiosError)?.response?.status
    if (status === 401) {
      thresholdRequestError.value = 'Sesi Anda telah berakhir. Silakan login ulang.'
    } else if (status === 403) {
      thresholdRequestError.value = 'Anda tidak memiliki akses untuk mengubah threshold item ini.'
    } else if (status === 404) {
      thresholdRequestError.value = 'Item tidak ditemukan atau threshold belum tersedia.'
    } else {
      thresholdRequestError.value = extractApiErrorMessage(err, 'Gagal memuat threshold inactive.')
    }
  } finally {
    thresholdIsFetching.value = false
  }
}

async function openThresholdDialog(row: InventoryItem) {
  if (isForbidden.value) return
  thresholdItem.value = row
  thresholdInitialValue.value = thresholdValueForItem(row.id)
  thresholdOpen.value = true
  await loadThresholdForItem(row.id)
}

async function saveThreshold(value: number) {
  if (!thresholdItem.value) return
  thresholdIsSaving.value = true
  thresholdRequestError.value = ''
  thresholdServerErrors.value = {}
  try {
    const { data } = await updateInventoryAssignmentInactiveThreshold(thresholdItem.value.id, {
      assignment_inactive_after_days: value,
    })
    thresholdByItemId.value = {
      ...thresholdByItemId.value,
      [data.item_id]: data.assignment_inactive_after_days,
    }

    await fetchList()

    bannerSuccess.value = 'Threshold inactive assignment berhasil diperbarui.'
    setTimeout(() => {
      bannerSuccess.value = ''
    }, 3000)
    closeThresholdDialog()
  } catch (err) {
    const status = (err as AxiosError)?.response?.status
    const responseData = (err as AxiosError<Record<string, unknown>>)?.response?.data

    if (responseData && typeof responseData === 'object') {
      thresholdServerErrors.value = normalizeServerErrors(responseData)
    }

    if (status === 401) {
      thresholdRequestError.value = 'Sesi Anda telah berakhir. Silakan login ulang.'
    } else if (status === 403) {
      thresholdRequestError.value = 'Anda tidak memiliki izin untuk mengubah threshold item ini.'
    } else if (status === 404) {
      thresholdRequestError.value = 'Item tidak ditemukan.'
    } else if (!thresholdServerErrors.value.assignment_inactive_after_days) {
      thresholdRequestError.value = extractApiErrorMessage(err, 'Gagal memperbarui threshold inactive.')
    }
  } finally {
    thresholdIsSaving.value = false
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

function createAssignRow(prefillItemId?: number): AssignDraftRow {
  const row: AssignDraftRow = {
    key: nextAssignRowKey.value,
    itemId: prefillItemId ? String(prefillItemId) : '',
    therapistId: '',
    quantityAssigned: '',
    notes: '',
    errors: {},
  }
  nextAssignRowKey.value += 1
  return row
}

async function ensureTherapistsLoaded() {
  if (therapists.value.length > 0 || therapistsLoading.value) return
  therapistsLoading.value = true
  try {
    const { data } = await getTherapists()
    therapists.value = Array.isArray(data) ? data : []
  } catch {
    assignGeneralError.value =
      'Gagal memuat daftar terapis. Coba tutup lalu buka kembali modal assign.'
  } finally {
    therapistsLoading.value = false
  }
}

async function openAssign(row: InventoryItem) {
  assignOpen.value = true
  assignRows.value = [createAssignRow(row.id)]
  assignSummary.value = ''
  assignGeneralError.value = ''
  await ensureTherapistsLoaded()
}

function closeAssign() {
  assignOpen.value = false
  assignLoading.value = false
  assignRows.value = []
  assignSummary.value = ''
  assignGeneralError.value = ''
}

function addAssignRow(prefillItemId?: number) {
  assignRows.value.push(createAssignRow(prefillItemId))
}

function duplicateAssignRow(index: number) {
  const source = assignRows.value[index]
  if (!source) return
  assignRows.value.push({
    key: nextAssignRowKey.value,
    itemId: source.itemId,
    therapistId: source.therapistId,
    quantityAssigned: source.quantityAssigned,
    notes: source.notes,
    errors: {},
  })
  nextAssignRowKey.value += 1
}

function removeAssignRow(index: number) {
  if (assignRows.value.length <= 1) return
  assignRows.value.splice(index, 1)
}

function validateAssignRows() {
  let isValid = true
  assignRows.value.forEach((row) => {
    row.errors = {}
    const itemId = String(row.itemId ?? '').trim()
    const therapistId = String(row.therapistId ?? '').trim()
    const quantityRaw = String(row.quantityAssigned ?? '').trim()
    if (!itemId) {
      row.errors.item_id = ['Item wajib dipilih.']
      isValid = false
    }
    if (!therapistId) {
      row.errors.therapist_id = ['Terapis wajib dipilih.']
      isValid = false
    }
    const qty = Number(quantityRaw)
    if (!quantityRaw || !Number.isInteger(qty) || qty <= 0) {
      row.errors.quantity_assigned = ['Jumlah harus bilangan bulat positif (> 0).']
      isValid = false
    }
  })
  return isValid
}

async function submitAssignRows() {
  assignSummary.value = ''
  assignGeneralError.value = ''
  if (!validateAssignRows()) return

  assignLoading.value = true
  try {
    let successCount = 0
    const failedRows: AssignDraftRow[] = []

    for (const row of assignRows.value) {
      try {
        await createSupplyAssignment({
          item_id: Number(String(row.itemId ?? '').trim()),
          therapist_id: Number(String(row.therapistId ?? '').trim()),
          quantity_assigned: Number(String(row.quantityAssigned ?? '').trim()),
          notes: String(row.notes ?? '').trim() || null,
        })
        successCount += 1
      } catch (err) {
        const axiosErr = err as AxiosError<Record<string, unknown>>
        let mappedErrors: Record<string, string[]> = {}
        if (axiosErr.response?.data && typeof axiosErr.response.data === 'object') {
          mappedErrors = normalizeServerErrors(axiosErr.response.data as Record<string, unknown>)
        }

        const fallbackMessage =
          axiosErr.response?.status === 403
            ? 'Anda tidak memiliki izin untuk melakukan assignment.'
            : 'Gagal menyimpan assignment pada baris ini.'

        if (Object.keys(mappedErrors).length === 0) {
          mappedErrors = { _general: [fallbackMessage] }
        }

        failedRows.push({
          ...row,
          errors: mappedErrors,
        })
      }
    }

    if (failedRows.length === 0) {
      bannerSuccess.value = `${successCount} assignment berhasil dibuat.`
      setTimeout(() => {
        bannerSuccess.value = ''
      }, 3000)
      closeAssign()
    } else {
      assignRows.value = failedRows
      assignSummary.value = `${successCount} berhasil, ${failedRows.length} gagal. Perbaiki baris yang gagal lalu coba lagi.`
    }
  } catch {
    assignGeneralError.value = 'Terjadi kesalahan tak terduga saat menyimpan assignment. Coba lagi.'
  } finally {
    assignLoading.value = false
  }
}

function inventoryNameById(id: string) {
  const numericId = Number(id)
  if (!Number.isFinite(numericId)) return ''
  const found = items.value.find((item) => item.id === numericId)
  return found?.nama_barang ?? ''
}

function therapistLabel(therapist: Therapist) {
  return `${therapist.name} (#${therapist.id})`
}
</script>

<template>
  <div class="p-8 space-y-6">
    <div v-if="isForbidden" class="flex min-h-[60vh] items-center justify-center rounded-xl border bg-white p-8">
      <div class="text-center space-y-2">
        <p class="text-6xl font-extrabold text-primary-800">403</p>
        <Typography variant="h4">Akses Ditolak</Typography>
        <Typography variant="b3" color="text-grey-500">
          Halaman ini hanya dapat diakses oleh Owner dan Supervisor.
        </Typography>
      </div>
    </div>

    <template v-else>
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
                <th class="px-4 py-3 text-right">Threshold Inactive (hari)</th>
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
                <td class="px-4 py-3 text-right tabular-nums">
                  <span
                    v-if="thresholdValueForItem(row.id) !== null"
                    class="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-semibold text-primary-800"
                  >
                    {{ thresholdValueForItem(row.id) }}
                  </span>
                  <span v-else class="text-xs text-grey-500">Belum dimuat</span>
                </td>
                <td class="px-4 py-3">
                  <div class="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      class="rounded-full"
                      title="Threshold Inactive"
                      data-testid="threshold-action"
                      @click="openThresholdDialog(row)"
                    >
                      <SlidersHorizontal class="size-4 text-amber-700" />
                    </Button>
                    <Button variant="ghost" size="icon" class="rounded-full" title="Assign" @click="openAssign(row)">
                      <PackagePlus class="size-4 text-primary-700" />
                    </Button>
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

    <InventoryThresholdDialog
      :open="thresholdOpen"
      :item-name="thresholdItem?.nama_barang ?? ''"
      :initial-value="thresholdInitialValue"
      :is-fetching="thresholdIsFetching"
      :is-saving="thresholdIsSaving"
      :fetch-error="thresholdRequestError"
      :server-errors="thresholdServerErrors"
      @update:open="(v) => !v && closeThresholdDialog()"
      @submit="saveThreshold"
    />

    <Dialog :open="assignOpen" @update:open="(v) => !v && closeAssign()">
      <DialogContent class="w-[min(100vw-2rem,68rem)] max-w-none max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle>Assign Inventory ke Terapis</DialogTitle>
          <DialogDescription>
            Tambahkan beberapa baris assignment sekaligus. Setiap baris berisi item, terapis, jumlah, dan catatan.
          </DialogDescription>
        </DialogHeader>

        <div
          v-if="assignSummary"
          class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {{ assignSummary }}
        </div>

        <div
          v-if="assignGeneralError"
          class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {{ assignGeneralError }}
        </div>

        <div class="space-y-4">
          <div
            v-for="(row, index) in assignRows"
            :key="row.key"
            class="rounded-xl border border-grey-200 bg-grey-50/50 p-4 space-y-3"
          >
            <div class="flex items-center justify-between">
              <Typography variant="s2">Baris {{ index + 1 }}</Typography>
              <div class="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  :disabled="assignLoading"
                  @click="duplicateAssignRow(index)"
                >
                  <Copy class="size-3.5" />
                  Duplikat
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  :disabled="assignRows.length <= 1 || assignLoading"
                  @click="removeAssignRow(index)"
                >
                  Hapus
                </Button>
              </div>
            </div>

            <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div class="space-y-1">
                <label class="text-sm font-medium text-grey-700">Item *</label>
                <select
                  v-model="row.itemId"
                  class="h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none"
                >
                  <option value="">Pilih item</option>
                  <option v-for="item in items" :key="item.id" :value="String(item.id)">
                    {{ item.nama_barang }} (#{{ item.id }})
                  </option>
                </select>
                <p v-if="row.errors.item_id" class="text-xs text-red-600">{{ row.errors.item_id[0] }}</p>
              </div>

              <div class="space-y-1">
                <label class="text-sm font-medium text-grey-700">Terapis *</label>
                <select
                  v-model="row.therapistId"
                  :disabled="therapistsLoading"
                  class="h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none"
                >
                  <option value="">{{ therapistsLoading ? 'Memuat terapis...' : 'Pilih terapis' }}</option>
                  <option v-for="therapist in therapists" :key="therapist.id" :value="String(therapist.id)">
                    {{ therapistLabel(therapist) }}
                  </option>
                </select>
                <p v-if="row.errors.therapist_id" class="text-xs text-red-600">
                  {{ row.errors.therapist_id[0] }}
                </p>
              </div>

              <div class="space-y-1">
                <label class="text-sm font-medium text-grey-700">Jumlah *</label>
                <Input
                  v-model="row.quantityAssigned"
                  type="number"
                  min="1"
                  placeholder="e.g. 5"
                  :disabled="assignLoading"
                />
                <p v-if="row.errors.quantity_assigned" class="text-xs text-red-600">
                  {{ row.errors.quantity_assigned[0] }}
                </p>
              </div>

              <div class="space-y-1">
                <label class="text-sm font-medium text-grey-700">Catatan</label>
                <Input
                  v-model="row.notes"
                  type="text"
                  placeholder="Opsional"
                  :disabled="assignLoading"
                />
              </div>
            </div>

            <p v-if="inventoryNameById(row.itemId)" class="text-xs text-grey-500">
              Item terpilih: {{ inventoryNameById(row.itemId) }}
            </p>
            <p v-if="row.errors._general" class="text-xs text-red-600">
              {{ row.errors._general[0] }}
            </p>
          </div>
        </div>

        <DialogFooter class="mt-4 flex flex-wrap justify-between gap-3">
          <Button type="button" variant="outline" :disabled="assignLoading" @click="addAssignRow()">
            <Plus class="size-4" />
            Tambah Baris
          </Button>

          <div class="flex gap-3">
            <Button type="button" variant="outline" :disabled="assignLoading" @click="closeAssign">Batal</Button>
            <Button type="button" :disabled="assignLoading || assignRows.length === 0" @click="submitAssignRows">
              {{ assignLoading ? 'Menyimpan...' : 'Simpan Assignment' }}
            </Button>
          </div>
        </DialogFooter>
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
    </template>
  </div>
</template>
