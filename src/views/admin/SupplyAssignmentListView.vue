<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { extractApiErrorMessage } from '@/lib/apiError'
import { getSupplyAssignments } from '@/api/supplyAssignment'
import type { TherapistSupplyAssignment } from '@/types/supplyAssignment'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const authStore = useAuthStore()

const allowedRoles: Array<string> = ['OWNER', 'SUPERVISOR']
const isForbidden = computed(() => !allowedRoles.includes(authStore.currentRole ?? ''))

const assignments = ref<(TherapistSupplyAssignment & { itemName?: string; therapistName?: string })[]>([])
const isLoading = ref(true)
const loadError = ref('')

const filterItemId = ref('')
const filterTherapistId = ref('')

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

const filteredAssignments = computed(() => {
  const itemQ = filterItemId.value.trim()
  const therapistQ = filterTherapistId.value.trim()
  return assignments.value.filter((a) => {
    const matchItem = !itemQ || String(a.itemId) === itemQ
    const matchTherapist = !therapistQ || String(a.therapistId) === therapistQ
    return matchItem && matchTherapist
  })
})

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
  <div v-if="isForbidden" class="flex min-h-[60vh] items-center justify-center p-8">
    <div class="text-center space-y-3">
      <p class="text-6xl font-extrabold text-primary-800">403</p>
      <Typography variant="h4">Akses Ditolak</Typography>
      <Typography variant="b3" color="text-grey-500">
        Halaman ini hanya dapat diakses oleh Owner dan Supervisor.
      </Typography>
    </div>
  </div>

  <div v-else class="p-6 md:p-8 space-y-6">
    <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <Typography variant="h4">Riwayat Supply Assignment Terapis</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Halaman ini menampilkan histori assignment. Untuk membuat assignment baru, gunakan halaman inventory.
        </Typography>
      </div>
      <Button class="shrink-0" as-child>
        <router-link to="/admin/inventory">Ke Inventory</router-link>
      </Button>
    </div>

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

    <div v-if="isLoading" class="py-14 text-center">
      <Typography variant="b3" color="text-grey-400">Memuat data supply assignment...</Typography>
    </div>

    <div v-else-if="loadError" class="py-14 text-center">
      <Typography variant="b3" color="text-red-500">{{ loadError }}</Typography>
      <button class="mt-3 text-sm text-primary-700 underline" @click="fetchAssignments">Coba lagi</button>
    </div>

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
          </tr>
        </tbody>
        <tbody v-else>
          <tr>
            <td colspan="10" class="px-4 py-10 text-center text-sm text-grey-500">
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
  </div>
</template>
