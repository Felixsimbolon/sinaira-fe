<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import type { Therapist } from '@/types/therapist'
import { getTherapists, deleteTherapist } from '@/api/therapists'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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

const totalPages = computed(() => showAll.value ? 1 : Math.max(1, Math.ceil(filteredTherapists.value.length / pageSize.value)))
const paginatedTherapists = computed(() => {
  if (showAll.value) return filteredTherapists.value
  const start = currentPage.value * pageSize.value
  return filteredTherapists.value.slice(start, start + pageSize.value)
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
    <div class="flex items-center justify-between gap-4">
      <div>
        <Typography variant="h4">Manajemen Terapis</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Lihat, tambah, dan kelola profil terapis.
        </Typography>
      </div>
      <Button class="shrink-0" @click="router.push('/admin/therapists/create')">
        <Plus class="size-4" />
        Tambah Terapis
      </Button>
    </div>

    <div class="rounded-xl border bg-white px-4 py-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <Input
        v-model="searchQuery"
        placeholder="Cari berdasarkan nama, username, atau email..."
        class="md:max-w-lg"
      />
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat data terapis...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else class="rounded-xl border bg-white">
      <table class="min-w-full divide-y divide-grey-200 text-sm">
        <thead class="bg-grey-50">
          <tr>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Nama Lengkap</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Username</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Email</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Nomor Lisensi</th>
            <th class="px-4 py-3 text-center font-medium text-grey-600">Aksi</th>
          </tr>
        </thead>
        <tbody v-if="paginatedTherapists.length" class="divide-y divide-grey-100">
          <tr
            v-for="t in paginatedTherapists"
            :key="t.id"
            class="hover:bg-grey-50 transition-colors"
          >
            <td class="px-4 py-3 font-medium text-primary-700 cursor-pointer" @click="goToDetail(t.id)">
              {{ t.name }}
            </td>
            <td class="px-4 py-3 text-grey-800">{{ t.username || '—' }}</td>
            <td class="px-4 py-3 text-grey-800">{{ t.email }}</td>
            <td class="px-4 py-3 text-grey-800">{{ t.license_number || '—' }}</td>
            <td class="px-4 py-3">
              <div class="flex items-center justify-center gap-1">
                <button
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700"
                  @click="goToDetail(t.id)"
                >
                  <Eye class="size-4" />
                </button>
                <button
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700"
                  @click="goToEdit(t.id)"
                >
                  <Pencil class="size-4" />
                </button>
                <button
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-red-100 hover:text-red-600"
                  @click="handleDelete(t.id)"
                >
                  <Trash2 class="size-4" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
        <tbody v-else>
          <tr>
            <td colspan="5" class="px-4 py-6 text-center text-sm text-grey-500">
              Tidak ada terapis ditemukan.
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="filteredTherapists.length" class="flex items-center justify-between border-t border-grey-200 px-4 py-3">
        <div class="flex items-center gap-3">
          <span class="text-xs text-grey-500">
            Menampilkan {{ paginatedTherapists.length }} dari {{ filteredTherapists.length }} terapis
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
