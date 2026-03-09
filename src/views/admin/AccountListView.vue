<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  useVueTable,
  getCoreRowModel,
  getPaginationRowModel,
  createColumnHelper,
  FlexRender,
} from '@tanstack/vue-table'
import type { Account } from '@/types/account'
import { ROLE_LABELS } from '@/types/account'
import { getAccounts } from '@/api/accounts'

import Typography from '@/components/common/Typography.vue'
import AccountStatusBadge from '@/components/accounts/AccountStatusBadge.vue'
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
import { Pencil, Plus } from 'lucide-vue-next'

const router = useRouter()

// ── State ──────────────────────────────────────────────────────────────
const accounts = ref<Account[]>([])
const isLoading = ref(true)
const errorMessage = ref('')

const searchQuery = ref('')
const roleFilter = ref<string>('ALL')
const statusFilter = ref<string>('ALL')

// ── Fetch data ─────────────────────────────────────────────────────────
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

// ── Filtered data (pre-table) ──────────────────────────────────────────
const filteredData = computed(() => {
  let result = accounts.value

  // Role filter
  if (roleFilter.value !== 'ALL') {
    result = result.filter((a) => a.role === roleFilter.value)
  }

  // Status filter
  if (statusFilter.value !== 'ALL') {
    const isActive = statusFilter.value === 'ACTIVE'
    result = result.filter((a) => a.is_active === isActive)
  }

  // Search filter
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.username.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q),
    )
  }

  return result
})

// ── Table columns ──────────────────────────────────────────────────────
const columnHelper = createColumnHelper<Account>()

const columns = [
  columnHelper.accessor('name', {
    header: 'Nama',
    cell: (info) => info.getValue(),
  }),
  columnHelper.accessor('username', {
    header: 'Username',
    cell: (info) => info.getValue(),
  }),
  columnHelper.accessor('email', {
    header: 'Email',
    cell: (info) => info.getValue(),
  }),
  columnHelper.accessor('role', {
    header: 'Peran',
    cell: (info) => ROLE_LABELS[info.getValue()] ?? info.getValue(),
  }),
  columnHelper.accessor('is_active', {
    header: 'Status',
    cell: () => null, // rendered via template
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Aksi',
    cell: () => null, // rendered via template
  }),
]

// ── Table instance ─────────────────────────────────────────────────────
const table = useVueTable({
  get data() {
    return filteredData.value
  },
  columns,
  getCoreRowModel: getCoreRowModel(),
  getPaginationRowModel: getPaginationRowModel(),
  initialState: {
    pagination: {
      pageSize: 10,
    },
  },
})

// ── Role filter options ────────────────────────────────────────────────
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

function navigateToEdit(id: number) {
  router.push(`/admin/accounts/${id}/edit`)
}
</script>

<template>
  <div class="p-8 space-y-6">
    <!-- Page header -->
    <div class="flex items-center justify-between">
      <div>
        <Typography variant="h4">Daftar Akun</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Kelola akun pengguna sistem SiNaira.
        </Typography>
      </div>
      <Button @click="router.push('/admin/accounts/create')">
        <Plus class="size-4" />
        Tambah Akun
      </Button>
    </div>

    <!-- Filters bar -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <Input
        v-model="searchQuery"
        placeholder="Cari berdasarkan nama, username, atau email..."
        class="max-w-sm"
      />

      <div class="flex gap-3">
        <!-- Role filter -->
        <div class="flex flex-col gap-1">
          <Typography variant="label" color="text-grey-600">Peran</Typography>
          <select
            v-model="roleFilter"
            class="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none"
          >
            <option v-for="opt in roleOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <!-- Status filter -->
        <div class="flex flex-col gap-1">
          <Typography variant="label" color="text-grey-600">Status</Typography>
          <select
            v-model="statusFilter"
            class="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none"
          >
            <option v-for="opt in statusOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>
      </div>
    </div>

    <!-- Loading state -->
    <div v-if="isLoading" class="text-center py-12">
      <Typography variant="b1" color="text-grey-400">Memuat data...</Typography>
    </div>

    <!-- Error state -->
    <div v-else-if="errorMessage" class="text-center py-12">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <!-- Table -->
    <div v-else class="rounded-lg border bg-white">
      <Table>
        <TableHeader>
          <TableRow
            v-for="headerGroup in table.getHeaderGroups()"
            :key="headerGroup.id"
          >
            <TableHead
              v-for="header in headerGroup.headers"
              :key="header.id"
              class="font-semibold text-grey-600"
            >
              <FlexRender
                v-if="!header.isPlaceholder"
                :render="header.column.columnDef.header"
                :props="header.getContext()"
              />
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <template v-if="table.getRowModel().rows.length">
            <TableRow
              v-for="row in table.getRowModel().rows"
              :key="row.id"
            >
              <TableCell
                v-for="cell in row.getVisibleCells()"
                :key="cell.id"
              >
                <!-- Status column -->
                <template v-if="cell.column.id === 'is_active'">
                  <AccountStatusBadge :is-active="row.original.is_active" />
                </template>

                <!-- Actions column -->
                <template v-else-if="cell.column.id === 'actions'">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    @click="navigateToEdit(row.original.id)"
                  >
                    <Pencil class="size-4 text-grey-500" />
                  </Button>
                </template>

                <!-- Default columns -->
                <template v-else>
                  <FlexRender
                    :render="cell.column.columnDef.cell"
                    :props="cell.getContext()"
                  />
                </template>
              </TableCell>
            </TableRow>
          </template>

          <TableEmpty v-else :colspan="columns.length">
            <Typography variant="b3" color="text-grey-400">
              Tidak ada akun ditemukan.
            </Typography>
          </TableEmpty>
        </TableBody>
      </Table>

      <!-- Pagination -->
      <div
        class="flex items-center justify-between border-t px-4 py-3"
      >
        <Typography variant="c1" color="text-grey-500">
          Menampilkan {{ table.getRowModel().rows.length }} dari
          {{ table.getFilteredRowModel().rows.length }} akun
        </Typography>

        <div class="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            :disabled="!table.getCanPreviousPage()"
            @click="table.previousPage()"
          >
            Sebelumnya
          </Button>
          <Typography variant="c2" color="text-grey-600">
            Halaman {{ table.getState().pagination.pageIndex + 1 }} dari
            {{ table.getPageCount() }}
          </Typography>
          <Button
            variant="outline"
            size="sm"
            :disabled="!table.getCanNextPage()"
            @click="table.nextPage()"
          >
            Selanjutnya
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>
