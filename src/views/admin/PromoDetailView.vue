<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Archive, ArrowLeft, Pencil, RotateCcw, Trash2 } from 'lucide-vue-next'
import { getAdminPromoById, archiveAdminPromo, deleteAdminPromo, unarchiveAdminPromo } from '@/api/promos'
import type { Promo } from '@/types/promo'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import PromoStateBadge from '@/components/promo/PromoStateBadge.vue'
import PromoCtaButton from '@/components/promo/PromoCtaButton.vue'
import PromoDeleteDialog from '@/components/promo/PromoDeleteDialog.vue'

const route = useRoute()
const router = useRouter()
const promo = ref<Promo | null>(null)
const isLoading = ref(true)
const errorMessage = ref('')
const actionMessage = ref('')
const actionError = ref('')
const deleteDialogOpen = ref(false)
const isDeleting = ref(false)
const id = Number(route.params.id)

onMounted(async () => {
  try {
    const { data } = await getAdminPromoById(id)
    promo.value = data
  } catch {
    errorMessage.value = 'Promo/event tidak ditemukan.'
  } finally {
    isLoading.value = false
  }
})

const periodLabel = computed(() => {
  if (!promo.value) return '-'
  return `${promo.value.start_date ?? '-'} - ${promo.value.end_date ?? '-'}`
})

async function handleArchiveToggle() {
  if (!promo.value) return
  actionError.value = ''
  actionMessage.value = ''
  try {
    const response = promo.value.posting_state === 'archived'
      ? await unarchiveAdminPromo(promo.value.id)
      : await archiveAdminPromo(promo.value.id)
    promo.value = response.data
    actionMessage.value = promo.value.posting_state === 'archived' ? 'Promo/event berhasil di-unarchive.' : 'Promo/event berhasil di-archive.'
  } catch {
    actionError.value = 'Gagal memperbarui posting state.'
  }
}

async function handleDelete() {
  if (!promo.value) return
  isDeleting.value = true
  actionError.value = ''
  try {
    await deleteAdminPromo(promo.value.id)
    router.push('/admin/promos')
  } catch {
    actionError.value = 'Gagal menghapus promo/event.'
  } finally {
    isDeleting.value = false
    deleteDialogOpen.value = false
  }
}
</script>

<template>
  <div class="p-6 md:p-8 space-y-6">
    <button class="inline-flex items-center gap-2 text-sm text-grey-500 transition-colors hover:text-grey-800" @click="router.push('/admin/promos')">
      <ArrowLeft class="size-4" />
      Kembali ke daftar
    </button>

    <div v-if="isLoading" class="py-16 text-center">
      <Typography variant="b3" color="text-grey-400">Memuat detail promo/event...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-16 text-center">
      <Typography variant="b3" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else-if="promo" class="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
      <section class="overflow-hidden rounded-3xl border border-grey-200 bg-white shadow-sm">
        <div class="relative aspect-[16/9] bg-gradient-to-br from-primary-100 via-white to-grey-100">
          <img v-if="promo.image" :src="promo.image" :alt="promo.title" class="h-full w-full object-cover" />
          <div v-else class="flex h-full items-center justify-center text-sm text-grey-400">Tidak ada gambar</div>
          <div class="absolute left-4 top-4 flex flex-wrap gap-2">
            <PromoStateBadge kind="posting" :value="promo.posting_state" />
            <PromoStateBadge kind="computed" :value="promo.computed_status" />
          </div>
        </div>

        <div class="space-y-5 p-6">
          <div class="space-y-3">
            <div class="flex flex-wrap items-center gap-2">
              <Typography variant="c1" color="text-primary-700" class="uppercase tracking-[0.2em]">{{ promo.content_type }}</Typography>
              <span class="text-grey-400">•</span>
              <Typography variant="c1" color="text-grey-500">{{ periodLabel }}</Typography>
            </div>
            <Typography variant="h4">{{ promo.title }}</Typography>
            <Typography variant="b3" color="text-grey-600" class="whitespace-pre-wrap">{{ promo.description }}</Typography>
          </div>

          <div class="flex flex-wrap gap-2">
            <PromoStateBadge kind="availability" :value="promo.availability_status" />
          </div>

          <div class="flex flex-col gap-3 sm:flex-row">
            <PromoCtaButton
              :cta-enabled="promo.cta_enabled"
              :cta-label="promo.cta_label"
              :href="promo.external_link"
              external
              class="sm:w-auto w-full"
            />
            <Button variant="outline" @click="router.push(`/admin/promos/${promo.id}/edit`)">
              <Pencil class="size-4" />
              Edit
            </Button>
            <Button variant="outline" @click="handleArchiveToggle">
              <component :is="promo.posting_state === 'archived' ? RotateCcw : Archive" class="size-4" />
              {{ promo.posting_state === 'archived' ? 'Unarchive' : 'Archive' }}
            </Button>
            <Button variant="destructive" @click="deleteDialogOpen = true">
              <Trash2 class="size-4" />
              Delete
            </Button>
          </div>

          <div v-if="actionMessage" class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {{ actionMessage }}
          </div>
          <div v-if="actionError" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {{ actionError }}
          </div>
        </div>
      </section>

      <aside class="space-y-4 rounded-3xl border border-grey-200 bg-white p-6 shadow-sm">
          <Typography variant="s1">Informasi Event/Promo</Typography>
        <div class="space-y-4">
          <div>
            <p class="text-[11px] uppercase tracking-wide text-grey-400">Posting State</p>
            <PromoStateBadge kind="posting" :value="promo.posting_state" />
          </div>
          <div>
            <p class="text-[11px] uppercase tracking-wide text-grey-400">Computed Status</p>
            <PromoStateBadge kind="computed" :value="promo.computed_status" />
          </div>
          <div>
            <p class="text-[11px] uppercase tracking-wide text-grey-400">Availability</p>
            <PromoStateBadge kind="availability" :value="promo.availability_status" />
          </div>
          <div>
            <p class="text-[11px] uppercase tracking-wide text-grey-400">Date Range</p>
            <p class="text-sm text-grey-800">{{ periodLabel }}</p>
          </div>
          <div>
            <p class="text-[11px] uppercase tracking-wide text-grey-400">External Link</p>
            <a v-if="promo.external_link" :href="promo.external_link" target="_blank" rel="noreferrer noopener" class="text-sm text-primary-700 underline">
              {{ promo.external_link }}
            </a>
            <p v-else class="text-sm text-grey-500">-</p>
          </div>
        </div>
      </aside>
    </div>

    <PromoDeleteDialog
      :open="deleteDialogOpen"
      :title="promo?.title ?? ''"
      :description="promo ? `Yakin ingin menghapus ${promo.title}?` : ''"
      :loading="isDeleting"
      @update:open="deleteDialogOpen = $event"
      @confirm="handleDelete"
    />
  </div>
</template>
