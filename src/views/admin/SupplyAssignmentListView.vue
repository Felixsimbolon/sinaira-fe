<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { extractApiErrorMessage } from '@/lib/apiError'
import {
  createSupplyAssignment,
  deleteSupplyAssignment,
  getSupplyAssignments,
  updateSupplyAssignment,
} from '@/api/supplyAssignment'
import type { TherapistSupplyAssignment } from '@/types/supplyAssignment'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2, X } from 'lucide-vue-next'

const authStore = useAuthStore()

// ── Permission guard (belt-and-suspenders, router meta handles the primary redirect) ──
const allowedRoles: Array<string> = ['OWNER', 'SUPERVISOR']
const isForbidden = computed(() => !allowedRoles.includes(authStore.currentRole ?? ''))

// ── State: list ──────────────────────────────────────────────────────
const assignments = ref<(TherapistSupplyAssignment & { itemName?: string; therapistName?: string })[]>([])
const isLoading = ref(true)
const loadError = ref('')

// ── State: filters (client-side) ─────────────────────────────────────
const filterItemId = ref('')
const filterTherapistId = ref('')

// ── State: action feedback ───────────────────────────────────────────
const actionMessage = ref('')
const actionError = ref('')

// ── State: create form ───────────────────────────────────────────────
const showCreateForm = ref(false)
const isCreating = ref(false)
const createForm = ref({
  item_id: '',
  therapist_id: '',
  quantity_assigned: '',
  notes: '',
})
const createErrors = ref<Record<string, string[]>>({})
const createGeneralError = ref('')

// ── State: edit modal ────────────────────────────────────────────────
const editingAssignment = ref<TherapistSupplyAssignment | null>(null)
const isEditing = ref(false)
const editForm = ref({ quantity_assigned: '', notes: '' })
const editErrors = ref<Record<string, string[]>>({})
const editGeneralError = ref('')

// ── State: delete ────────────────────────────────────────────────────
const isDeleting = ref<number | null>(null)

// ── Fetch ────────────────────────────────────────────────────────────
async function fetchAssignments() {
  isLoading.value = true
  loadError.value = ''
  try {
    const { data } = await getSupplyAssignments()
    assignments.value = data as typeof assignments.value
  } catch (err) {
    const status = (err as any)?.response?.status
    if (status === 401) {
      loadError.value = 'Sesi Anda telah berakhir. Silakan login kembali.'
    } else if (status === 403) {
      loadError.value = 'Anda tidak memiliki izin untuk mengakses data ini.'
    } else {
      loadError.value = extractApiErrorMessage(err, 'Gagal memuat data supply assignment.')
    }
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchAssignments)

// ── Computed: client-side filter ─────────────────────────────────────
const filteredAssignments = computed(() => {
  const itemQ = filterItemId.value.trim()
  const therapistQ = filterTherapistId.value.trim()
  return assignments.value.filter((a) => {
    const matchItem = !itemQ || String(a.itemId) === itemQ
    const matchTherapist = !therapistQ || String(a.therapistId) === therapistQ
    return matchItem && matchTherapist
  })
})

// ── Create ───────────────────────────────────────────────────────────
function openCreateForm() {
  createForm.value = { item_id: '', therapist_id: '', quantity_assigned: '', notes: '' }
  createErrors.value = {}
  createGeneralError.value = ''
  showCreateForm.value = true
}

function closeCreateForm() {
  showCreateForm.value = false
}

function validateCreateForm(): boolean {
  createErrors.value = {}
  let valid = true
  if (!String(createForm.value.item_id).trim()) {
    createErrors.value.item_id = ['Item ID wajib diisi.']
    valid = false
  }
  if (!String(createForm.value.therapist_id).trim()) {
    createErrors.value.therapist_id = ['Therapist ID wajib diisi.']
    valid = false
  }
  const qty = Number(createForm.value.quantity_assigned)
  if (!String(createForm.value.quantity_assigned).trim() || !Number.isInteger(qty) || qty <= 0) {
    createErrors.value.quantity_assigned = ['Jumlah harus bilangan bulat positif (> 0).']
    valid = false
  }
  return valid
}

async function handleCreate() {
  if (!validateCreateForm()) return
  isCreating.value = true
  createGeneralError.value = ''
  actionMessage.value = ''
  actionError.value = ''
  try {
    const { data } = await createSupplyAssignment({
      item_id: Number(createForm.value.item_id),
      therapist_id: Number(createForm.value.therapist_id),
      quantity_assigned: Number(createForm.value.quantity_assigned),
      notes: createForm.value.notes.trim() || null,
    })
    assignments.value = [data as typeof assignments.value[0], ...assignments.value]
    actionMessage.value = 'Assignment berhasil dibuat.'
    showCreateForm.value = false
  } catch (err) {
    const status = (err as any)?.response?.status
    if (status === 401) {
      createGeneralError.value = 'Sesi berakhir. Silakan login kembali.'
    } else if (status === 403) {
      createGeneralError.value = 'Anda tidak memiliki izin untuk membuat assignment.'
    } else {
      const data = (err as any)?.response?.data
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        // Map field errors from BE
        const mapped: Record<string, string[]> = {}
        for (const [key, val] of Object.entries(data)) {
          if (Array.isArray(val)) mapped[key] = val as string[]
          else if (typeof val === 'string') mapped[key] = [val]
        }
        if (Object.keys(mapped).length > 0) {
          createErrors.value = mapped
        } else {
          createGeneralError.value = extractApiErrorMessage(err, 'Gagal membuat assignment.')
        }
      } else {
        createGeneralError.value = extractApiErrorMessage(err, 'Gagal membuat assignment.')
      }
    }
  } finally {
    isCreating.value = false
  }
}

// ── Edit ─────────────────────────────────────────────────────────────
function openEdit(assignment: TherapistSupplyAssignment) {
  editingAssignment.value = assignment
  editForm.value = {
    quantity_assigned: String(assignment.quantityAssigned),
    notes: assignment.notes ?? '',
  }
  editErrors.value = {}
  editGeneralError.value = ''
}

function closeEdit() {
  editingAssignment.value = null
}

function validateEditForm(): boolean {
  editErrors.value = {}
  const qty = Number(editForm.value.quantity_assigned)
  if (!editForm.value.quantity_assigned.trim() || !Number.isInteger(qty) || qty <= 0) {
    editErrors.value.quantity_assigned = ['Jumlah harus bilangan bulat positif (> 0).']
    return false
  }
  return true
}

async function handleEdit() {
  if (!editingAssignment.value) return
  if (!validateEditForm()) return
  isEditing.value = true
  editGeneralError.value = ''
  actionMessage.value = ''
  actionError.value = ''
  try {
    const { data } = await updateSupplyAssignment(editingAssignment.value.id, {
      quantity_assigned: Number(editForm.value.quantity_assigned),
      notes: editForm.value.notes.trim() || null,
    })
    assignments.value = assignments.value.map((a) =>
      a.id === data.id ? { ...a, ...data } : a,
    )
    actionMessage.value = 'Assignment berhasil diperbarui.'
    editingAssignment.value = null
  } catch (err) {
    const status = (err as any)?.response?.status
    if (status === 401) {
      editGeneralError.value = 'Sesi berakhir. Silakan login kembali.'
    } else if (status === 403) {
      editGeneralError.value = 'Anda tidak memiliki izin untuk mengedit assignment ini.'
    } else {
      const data = (err as any)?.response?.data
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        const mapped: Record<string, string[]> = {}
        for (const [key, val] of Object.entries(data)) {
          if (Array.isArray(val)) mapped[key] = val as string[]
          else if (typeof val === 'string') mapped[key] = [val]
        }
        if (Object.keys(mapped).length > 0) {
          editErrors.value = mapped
        } else {
          editGeneralError.value = extractApiErrorMessage(err, 'Gagal mengubah assignment.')
        }
      } else {
        editGeneralError.value = extractApiErrorMessage(err, 'Gagal mengubah assignment.')
      }
    }
  } finally {
    isEditing.value = false
  }
}

// ── Delete ───────────────────────────────────────────────────────────
async function handleDelete(assignment: TherapistSupplyAssignment) {
  const confirmed = window.confirm(
    `Yakin ingin menghapus assignment #${assignment.id} (Therapist ${assignment.therapistId} – Item ${assignment.itemId})?`,
  )
  if (!confirmed) return
  isDeleting.value = assignment.id
  actionMessage.value = ''
  actionError.value = ''
  try {
    await deleteSupplyAssignment(assignment.id)
    assignments.value = assignments.value.filter((a) => a.id !== assignment.id)
    actionMessage.value = `Assignment #${assignment.id} berhasil dihapus.`
  } catch (err) {
    const status = (err as any)?.response?.status
    if (status === 401) {
      actionError.value = 'Sesi berakhir. Silakan login kembali.'
    } else if (status === 403) {
      actionError.value = 'Anda tidak memiliki izin untuk menghapus assignment ini.'
    } else {
      actionError.value = extractApiErrorMessage(err, 'Gagal menghapus assignment.')
    }
  } finally {
    isDeleting.value = null
  }
}

// ── Helpers ──────────────────────────────────────────────────────────
function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}
</script>

<template>
  <!-- ── Forbidden state ─────────────────────────────────────────── -->
  <div v-if="isForbidden" class="flex min-h-[60vh] items-center justify-center p-8">
    <div class="text-center space-y-3">
      <p class="text-6xl font-extrabold text-primary-800">403</p>
      <Typography variant="h4">Akses Ditolak</Typography>
      <Typography variant="b3" color="text-grey-500">
        Halaman ini hanya dapat diakses oleh Owner dan Supervisor.
      </Typography>
    </div>
  </div>

  <!-- ── Main content ────────────────────────────────────────────── -->
  <div v-else class="p-6 md:p-8 space-y-6">
    <!-- Header -->
    <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <Typography variant="h4">Supply Assignment Terapis</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Kelola penugasan bahan/supply inventori kepada terapis.
        </Typography>
      </div>
      <Button class="shrink-0" @click="openCreateForm">
        <Plus class="size-4" />
        Tambah Assignment
      </Button>
    </div>

    <!-- Create form panel -->
    <div
      v-if="showCreateForm"
      class="rounded-xl border border-primary-200 bg-primary-50 p-5 space-y-4"
    >
      <div class="flex items-center justify-between">
        <Typography variant="s2">Buat Assignment Baru</Typography>
        <button
          class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 hover:bg-grey-100"
          @click="closeCreateForm"
        >
          <X class="size-4" />
        </button>
      </div>

      <div v-if="createGeneralError" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {{ createGeneralError }}
      </div>

      <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <!-- Item ID -->
        <div class="space-y-1">
          <label class="text-sm font-medium text-grey-700" for="create-item-id">Item ID *</label>
          <Input
            id="create-item-id"
            v-model="createForm.item_id"
            type="number"
            placeholder="e.g. 5"
            :class="createErrors.item_id ? 'border-red-400' : ''"
          />
          <p v-if="createErrors.item_id" class="text-xs text-red-600">
            {{ createErrors.item_id[0] }}
          </p>
        </div>

        <!-- Therapist ID -->
        <div class="space-y-1">
          <label class="text-sm font-medium text-grey-700" for="create-therapist-id">Therapist ID *</label>
          <Input
            id="create-therapist-id"
            v-model="createForm.therapist_id"
            type="number"
            placeholder="e.g. 3"
            :class="createErrors.therapist_id ? 'border-red-400' : ''"
          />
          <p v-if="createErrors.therapist_id" class="text-xs text-red-600">
            {{ createErrors.therapist_id[0] }}
          </p>
        </div>

        <!-- Quantity -->
        <div class="space-y-1">
          <label class="text-sm font-medium text-grey-700" for="create-qty">Jumlah *</label>
          <Input
            id="create-qty"
            v-model="createForm.quantity_assigned"
            type="number"
            min="1"
            placeholder="e.g. 10"
            :class="createErrors.quantity_assigned ? 'border-red-400' : ''"
          />
          <p v-if="createErrors.quantity_assigned" class="text-xs text-red-600">
            {{ createErrors.quantity_assigned[0] }}
          </p>
        </div>

        <!-- Notes -->
        <div class="space-y-1">
          <label class="text-sm font-medium text-grey-700" for="create-notes">Catatan</label>
          <Input
            id="create-notes"
            v-model="createForm.notes"
            type="text"
            placeholder="Opsional"
          />
        </div>
      </div>

      <div class="flex justify-end gap-3 pt-1">
        <Button variant="outline" :disabled="isCreating" @click="closeCreateForm">Batal</Button>
        <Button :disabled="isCreating" @click="handleCreate">
          {{ isCreating ? 'Menyimpan...' : 'Simpan Assignment' }}
        </Button>
      </div>
    </div>

    <!-- Filter bar + feedback -->
    <div class="rounded-xl border bg-white px-4 py-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div class="flex flex-wrap gap-3 items-center">
        <Input
          v-model="filterItemId"
          placeholder="Filter Item ID..."
          class="w-40"
        />
        <Input
          v-model="filterTherapistId"
          placeholder="Filter Therapist ID..."
          class="w-44"
        />
        <button
          v-if="filterItemId || filterTherapistId"
          class="text-xs text-grey-500 hover:text-grey-700 underline"
          @click="filterItemId = ''; filterTherapistId = ''"
        >
          Reset filter
        </button>
      </div>
      <span class="text-xs text-grey-500 shrink-0">
        {{ filteredAssignments.length }} dari {{ assignments.length }} record
      </span>
    </div>

    <!-- Action feedback -->
    <div
      v-if="actionMessage"
      class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
    >
      {{ actionMessage }}
    </div>
    <div
      v-if="actionError"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ actionError }}
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="py-14 text-center">
      <Typography variant="b3" color="text-grey-400">Memuat data supply assignment...</Typography>
    </div>

    <!-- Load error -->
    <div v-else-if="loadError" class="py-14 text-center">
      <Typography variant="b3" color="text-red-500">{{ loadError }}</Typography>
      <button class="mt-3 text-sm text-primary-700 underline" @click="fetchAssignments">Coba lagi</button>
    </div>

    <!-- Table -->
    <div v-else class="rounded-xl border bg-white overflow-x-auto">
      <table class="min-w-[900px] w-full divide-y divide-grey-200 text-sm">
        <thead class="bg-grey-50">
          <tr>
            <th class="px-4 py-3 text-left font-medium text-grey-600">ID</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Therapist ID</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Item ID</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Qty Assign</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Per Unit</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Total Usage</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Remaining</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Status</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Catatan</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Tanggal</th>
            <th class="px-4 py-3 text-center font-medium text-grey-600">Aksi</th>
          </tr>
        </thead>
        <tbody v-if="filteredAssignments.length" class="divide-y divide-grey-100 bg-white">
          <tr
            v-for="assignment in filteredAssignments"
            :key="assignment.id"
            class="hover:bg-grey-50 transition-colors"
          >
            <td class="px-4 py-3 text-grey-700 font-mono text-xs">{{ assignment.id }}</td>
            <td class="px-4 py-3 text-grey-800">
              <span class="font-medium">{{ assignment.therapistId }}</span>
              <span v-if="(assignment as any).therapistName" class="block text-xs text-grey-500">
                {{ (assignment as any).therapistName }}
              </span>
            </td>
            <td class="px-4 py-3 text-grey-800">
              <span class="font-medium">{{ assignment.itemId }}</span>
              <span v-if="(assignment as any).itemName" class="block text-xs text-grey-500">
                {{ (assignment as any).itemName }}
              </span>
            </td>
            <td class="px-4 py-3 text-grey-900 font-medium">{{ assignment.quantityAssigned }}</td>
            <td class="px-4 py-3 text-grey-700">{{ assignment.usagePerUnit }}</td>
            <td class="px-4 py-3 text-grey-700">{{ assignment.totalUsage }}</td>
            <td class="px-4 py-3">
              <span
                class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                :class="
                  assignment.remainingUsage <= 0
                    ? 'bg-red-100 text-red-700'
                    : assignment.remainingUsage < assignment.quantityAssigned * 0.2
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-emerald-100 text-emerald-700'
                "
              >
                {{ assignment.remainingUsage }}
              </span>
            </td>
            <td class="px-4 py-3">
              <span
                class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize"
                :class="{
                  'bg-emerald-50 text-emerald-700': assignment.status === 'ACTIVE',
                  'bg-grey-100 text-grey-600': assignment.status === 'COMPLETED',
                  'bg-red-50 text-red-600': assignment.status === 'CANCELLED' || assignment.status === 'DELETED',
                }"
              >
                {{ assignment.status }}
              </span>
            </td>
            <td class="px-4 py-3 text-grey-600 max-w-[150px] truncate">
              {{ assignment.notes ?? '-' }}
            </td>
            <td class="px-4 py-3 text-grey-600 text-xs whitespace-nowrap">
              {{ formatDate(assignment.assignedAt) }}
            </td>
            <td class="px-4 py-3">
              <div class="flex items-center justify-center gap-1.5">
                <button
                  class="inline-flex h-9 w-9 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-100 hover:text-primary-700"
                  title="Edit"
                  @click="openEdit(assignment)"
                >
                  <Pencil class="size-4" />
                </button>
                <button
                  class="inline-flex h-9 w-9 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-red-100 hover:text-red-700 disabled:opacity-40"
                  title="Hapus"
                  :disabled="isDeleting === assignment.id"
                  @click="handleDelete(assignment)"
                >
                  <Trash2 class="size-4" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
        <tbody v-else>
          <tr>
            <td colspan="11" class="px-4 py-10 text-center text-sm text-grey-500">
              {{
                filterItemId || filterTherapistId
                  ? 'Tidak ada assignment yang sesuai filter.'
                  : 'Belum ada supply assignment.'
              }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ── Edit modal overlay ──────────────────────────────────────── -->
    <Teleport to="body">
      <div
        v-if="editingAssignment"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
        @click.self="closeEdit"
      >
        <div class="w-full max-w-md rounded-2xl border border-grey-200 bg-white p-6 shadow-xl space-y-4">
          <div class="flex items-center justify-between">
            <Typography variant="s1">Edit Assignment #{{ editingAssignment.id }}</Typography>
            <button
              class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 hover:bg-grey-100"
              @click="closeEdit"
            >
              <X class="size-4" />
            </button>
          </div>

          <div class="text-xs text-grey-500 space-y-0.5">
            <p>Therapist ID: <strong>{{ editingAssignment.therapistId }}</strong></p>
            <p>Item ID: <strong>{{ editingAssignment.itemId }}</strong></p>
          </div>

          <div v-if="editGeneralError" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {{ editGeneralError }}
          </div>

          <!-- Quantity -->
          <div class="space-y-1">
            <label class="text-sm font-medium text-grey-700" for="edit-qty">Jumlah *</label>
            <Input
              id="edit-qty"
              v-model="editForm.quantity_assigned"
              type="number"
              min="1"
              :class="editErrors.quantity_assigned ? 'border-red-400' : ''"
            />
            <p v-if="editErrors.quantity_assigned" class="text-xs text-red-600">
              {{ editErrors.quantity_assigned[0] }}
            </p>
          </div>

          <!-- Notes -->
          <div class="space-y-1">
            <label class="text-sm font-medium text-grey-700" for="edit-notes">Catatan</label>
            <Input
              id="edit-notes"
              v-model="editForm.notes"
              type="text"
              placeholder="Opsional"
            />
          </div>

          <div class="flex justify-end gap-3 pt-2">
            <Button variant="outline" :disabled="isEditing" @click="closeEdit">Batal</Button>
            <Button :disabled="isEditing" @click="handleEdit">
              {{ isEditing ? 'Menyimpan...' : 'Simpan Perubahan' }}
            </Button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
