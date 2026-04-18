<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { AxiosError } from 'axios'
import { getAdminPromoById, updateAdminPromo } from '@/api/promos'
import type { Promo, PromoCreatePayload } from '@/types/promo'
import Typography from '@/components/common/Typography.vue'
import PromoForm from '@/components/promo/PromoForm.vue'

const route = useRoute()
const router = useRouter()

const promo = ref<Promo | null>(null)
const isFetching = ref(true)
const isLoading = ref(false)
const errorMessage = ref('')
const serverErrors = ref<Record<string, string[] | string>>({})

const id = Number(route.params.id)

onMounted(async () => {
  try {
    const { data } = await getAdminPromoById(id)
    promo.value = data
  } catch {
    errorMessage.value = 'Promo/event tidak ditemukan.'
  } finally {
    isFetching.value = false
  }
})

async function handleSubmit(payload: PromoCreatePayload) {
  if (!promo.value) return
  isLoading.value = true
  serverErrors.value = {}
  try {
    await updateAdminPromo(promo.value.id, payload)
    router.push(`/admin/promos/${promo.value.id}`)
  } catch (error) {
    const axiosError = error as AxiosError<Record<string, string[] | string>>
    serverErrors.value = axiosError.response?.data ?? {}
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="p-6 md:p-8 max-w-3xl">
    <div class="mb-6 space-y-1">
      <Typography variant="h4">Edit Event/Promo</Typography>
      <Typography variant="b3" color="text-grey-500">Perbarui data posting yang sudah ada.</Typography>
    </div>

    <div v-if="isFetching" class="py-16 text-center">
      <Typography variant="b3" color="text-grey-400">Memuat data...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-16 text-center">
      <Typography variant="b3" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else-if="promo" class="rounded-2xl border border-grey-200 bg-white p-6">
      <PromoForm
        mode="edit"
        :initial="promo"
        :is-loading="isLoading"
        :server-errors="serverErrors"
        @submit="handleSubmit"
        @cancel="router.push(`/admin/promos/${promo.id}`)"
      />
    </div>
  </div>
</template>
