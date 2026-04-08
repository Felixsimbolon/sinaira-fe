<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Archive, Eye, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-vue-next'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import PromoDeleteDialog from '@/components/promo/PromoDeleteDialog.vue'
import PromoStateBadge from '@/components/promo/PromoStateBadge.vue'
import type { Promo, PromoContentType, PromoPostingState } from '@/types/promo'
import { archiveAdminPromo, deleteAdminPromo, getAdminPromos, unarchiveAdminPromo } from '@/api/promos'

const router = useRouter()
const promos = ref<Promo[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const searchQuery = ref('')
const contentFilter = ref<'all' | PromoContentType>('all')
const postingFilter = ref<'all' | PromoPostingState>('all')
const deletingPromo = ref<Promo | null>(null)
const isDeleting = ref(false)
const actionMessage = ref('')
const actionError = ref('')

async function fetchPromos() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const { data } = await getAdminPromos()
    promos.value = data
  } catch {
    errorMessage.value = 'Gagal memuat data promo/event.'
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchPromos)

const filteredPromos = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return promos.value.filter((promo) => {
    const matchSearch = !q || promo.title.toLowerCase().includes(q) || promo.description.toLowerCase().includes(q)
    const matchContent = contentFilter.value === 'all' || promo.content_type === contentFilter.value
    const matchPosting = postingFilter.value === 'all' || promo.posting_state === postingFilter.value
    return matchSearch && matchContent && matchPosting
  })
})

function goToDetail(id: number) {
  router.push(`/admin/promos/${id}`)
}

function goToEdit(id: number) {
  router.push(`/admin/promos/${id}/edit`)
}

function openDeleteModal(promo: Promo) {
  deletingPromo.value = promo
}

async function handleDeleteConfirm() {
  if (!deletingPromo.value) return
  isDeleting.value = true
  actionMessage.value = ''
  actionError.value = ''
  try {
    await deleteAdminPromo(deletingPromo.value.id)
    promos.value = promos.value.filter((item) => item.id !== deletingPromo.value?.id)
    actionMessage.value = 'Promo/event berhasil dihapus.'
    deletingPromo.value = null
  } catch {
    actionError.value = 'Gagal menghapus promo/event.'
  } finally {
    isDeleting.value = false
  }
}

async function toggleArchive(promo: Promo) {
  actionMessage.value = ''
  actionError.value = ''
  try {
    const response = promo.posting_state === 'archived'
      ? await unarchiveAdminPromo(promo.id)
      : await archiveAdminPromo(promo.id)
    const updated = response.data
    promos.value = promos.value.map((item) => (item.id === updated.id ? updated : item))
    actionMessage.value = promo.posting_state === 'archived' ? 'Promo/event berhasil di-unarchive.' : 'Promo/event berhasil di-archive.'
  } catch {
    actionError.value = 'Gagal memperbarui status posting.'
  }
}
</script>

<template>
  <div class="p-6 md:p-8 space-y-6">
    <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <Typography variant="h4">Event & Promo</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Kelola posting event dan promo untuk admin panel.
        </Typography>
      </div>
      <Button class="shrink-0" @click="router.push('/admin/promos/create')">
        <Plus class="size-4" />
        Tambah Promo/Event
      </Button>
    </div>

    <div class="rounded-2xl border border-grey-200 bg-white p-4 space-y-4">
      <div class="grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-center">
        <Input v-model="searchQuery" placeholder="Cari title atau deskripsi..." />
        <select v-model="contentFilter" class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none">
          <option value="all">Semua Tipe</option>
          <option value="promo">Promo</option>
          <option value="event">Event</option>
        </select>
        <select v-model="postingFilter" class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none">
          <option value="all">Semua Posting State</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div v-if="actionMessage" class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
        {{ actionMessage }}
      </div>
      <div v-if="actionError" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {{ actionError }}
      </div>

      <div v-if="isLoading" class="py-14 text-center">
        <Typography variant="b3" color="text-grey-400">Memuat event/promo...</Typography>
      </div>

      <div v-else-if="errorMessage" class="py-14 text-center">
        <Typography variant="b3" color="text-red-500">{{ errorMessage }}</Typography>
      </div>

      <div v-else class="overflow-x-auto rounded-xl border border-grey-200">
        <table class="min-w-[1100px] w-full divide-y divide-grey-200 text-sm">
          <thead class="bg-grey-50">
            <tr>
              <th class="px-4 py-3 text-left font-medium text-grey-600">Title</th>
              <th class="px-4 py-3 text-left font-medium text-grey-600">Tipe</th>
              <th class="px-4 py-3 text-left font-medium text-grey-600">Computed</th>
              <th class="px-4 py-3 text-left font-medium text-grey-600">Posting</th>
              <th class="px-4 py-3 text-left font-medium text-grey-600">Period</th>
              <th class="px-4 py-3 text-left font-medium text-grey-600">CTA</th>
              <th class="px-4 py-3 text-center font-medium text-grey-600">Aksi</th>
            </tr>
          </thead>
          <tbody v-if="filteredPromos.length" class="divide-y divide-grey-100 bg-white">
            <tr v-for="promo in filteredPromos" :key="promo.id" class="hover:bg-grey-50 transition-colors">
              <td class="px-4 py-4">
                <div class="space-y-1">
                  <Typography variant="b2">{{ promo.title }}</Typography>
                  <Typography variant="c1" color="text-grey-500" class="line-clamp-2">{{ promo.description }}</Typography>
                </div>
              </td>
              <td class="px-4 py-4">
                <Badge variant="outline" class="capitalize">{{ promo.content_type }}</Badge>
              </td>
              <td class="px-4 py-4">
                <PromoStateBadge kind="computed" :value="promo.computed_status" />
              </td>
              <td class="px-4 py-4">
                <PromoStateBadge kind="posting" :value="promo.posting_state" />
              </td>
              <td class="px-4 py-4 text-grey-700">
                <div>{{ promo.start_date ?? '-' }}</div>
                <div>{{ promo.end_date ?? '-' }}</div>
              </td>
              <td class="px-4 py-4">
                <div class="space-y-1">
                  <PromoStateBadge kind="availability" :value="promo.availability_status" />
                  <p class="text-xs text-grey-500">{{ promo.cta_label }}</p>
                </div>
              </td>
              <td class="px-4 py-4">
                <div class="flex items-center justify-center gap-1.5">
                  <button class="inline-flex h-9 w-9 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-100 hover:text-primary-700" @click="goToDetail(promo.id)">
                    <Eye class="size-4" />
                  </button>
                  <button class="inline-flex h-9 w-9 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-100 hover:text-primary-700" @click="goToEdit(promo.id)">
                    <Pencil class="size-4" />
                  </button>
                  <button class="inline-flex h-9 w-9 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-amber-100 hover:text-amber-700" @click="toggleArchive(promo)">
                    <component :is="promo.posting_state === 'archived' ? RotateCcw : Archive" class="size-4" />
                  </button>
                  <button class="inline-flex h-9 w-9 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-red-100 hover:text-red-700" @click="openDeleteModal(promo)">
                    <Trash2 class="size-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr>
              <td colspan="7" class="px-4 py-8 text-center text-sm text-grey-500">
                Data event/promo tidak tersedia
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <PromoDeleteDialog
      :open="Boolean(deletingPromo)"
      :title="deletingPromo?.title ?? ''"
      :description="deletingPromo ? `Yakin ingin menghapus ${deletingPromo.title}?` : ''"
      :loading="isDeleting"
      @update:open="(value) => { if (!value) deletingPromo = null }"
      @confirm="handleDeleteConfirm"
    />
  </div>
</template>
