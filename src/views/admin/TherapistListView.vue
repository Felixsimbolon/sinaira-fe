<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'

import type { Therapist } from '@/types/therapist'
import { getTherapists, deleteTherapist } from '@/api/therapists'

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
import { Eye, Pencil, Plus, Trash2 } from 'lucide-vue-next'

const router = useRouter()

const therapists = ref<Therapist[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const searchQuery = ref('')

onMounted(async () => {
  try {
    const { data } = await getTherapists()
    therapists.value = data
  } catch {
    errorMessage.value = 'Gagal memuat data terapis.'
  } finally {
    isLoading.value = false
  }
})

const filteredTherapists = computed(() => {
  if (!searchQuery.value) return therapists.value
  const q = searchQuery.value.toLowerCase()
  return therapists.value.filter(
    (t) =>
      t.name.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      (t.username && t.username.toLowerCase().includes(q)),
  )
})

function goToDetail(id: number) {
  router.push({ name: 'admin-therapists-detail', params: { id } })
}

function goToEdit(id: number) {
  router.push(`/admin/therapists/${id}/edit`)
}

async function handleDelete(id: number) {
  const confirmed = window.confirm('Yakin ingin menghapus terapis ini?')
  if (!confirmed) return

  try {
    await deleteTherapist(id)
    therapists.value = therapists.value.filter((t) => t.id !== id)
  } catch {
    errorMessage.value = 'Gagal menghapus terapis.'
  }
}
</script>

<template>
  <div class="p-8 space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <Typography variant="h4">Manajemen Terapis</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Lihat, tambah, dan kelola profil terapis.
        </Typography>
      </div>
      <Button @click="router.push('/admin/therapists/create')">
        <Plus class="size-4" />
        Tambah Terapis
      </Button>
    </div>

    <!-- Search bar -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <Input
        v-model="searchQuery"
        placeholder="Cari berdasarkan nama, username, atau email..."
        class="max-w-md"
      />
      <!-- Placeholder for specialization filter -->
      <select
        class="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none"
      >
        <option>Semua Spesialisasi</option>
      </select>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">
        Memuat data terapis...
      </Typography>
    </div>

    <!-- Error -->
    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">
        {{ errorMessage }}
      </Typography>
    </div>

    <!-- Table -->
    <div v-else class="rounded-lg border bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nama Lengkap</TableHead>
            <TableHead>Username</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Nomor Lisensi</TableHead>
            <TableHead class="w-32 text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <template v-if="filteredTherapists.length">
            <TableRow
              v-for="t in filteredTherapists"
              :key="t.id"
            >
              <TableCell class="text-primary-700 cursor-pointer" @click="goToDetail(t.id)">
                {{ t.name }}
              </TableCell>
              <TableCell>
                {{ t.username || '—' }}
              </TableCell>
              <TableCell>
                {{ t.email }}
              </TableCell>
              <TableCell>
                {{ t.license_number || '—' }}
              </TableCell>
              <TableCell class="flex items-center justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  :aria-label="'Lihat detail ' + t.name"
                  @click="goToDetail(t.id)"
                >
                  <Eye class="size-4 text-grey-600" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  :aria-label="'Edit ' + t.name"
                  @click="goToEdit(t.id)"
                >
                  <Pencil class="size-4 text-grey-500" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  :aria-label="'Hapus ' + t.name"
                  @click="handleDelete(t.id)"
                >
                  <Trash2 class="size-4 text-red-500" />
                </Button>
              </TableCell>
            </TableRow>
          </template>
          <TableEmpty v-else :colspan="5">
            <Typography variant="b3" color="text-grey-400">
              Tidak ada terapis ditemukan.
            </Typography>
          </TableEmpty>
        </TableBody>
      </Table>
    </div>
  </div>
</template>

