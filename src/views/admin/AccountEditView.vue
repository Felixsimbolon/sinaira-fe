<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAccountById, updateAccount } from '@/api/accounts'
import type { Account } from '@/types/account'
import Typography from '@/components/common/Typography.vue'
import AccountForm from '@/components/accounts/AccountForm.vue'
import type { AxiosError } from 'axios'

const route = useRoute()
const router = useRouter()

const account = ref<Account | undefined>()
const isPageLoading = ref(true)
const isSubmitting = ref(false)
const serverErrors = ref<Record<string, string[]>>({})
const fetchError = ref('')

const accountId = Number(route.params.id)

onMounted(async () => {
  try {
    const { data } = await getAccountById(accountId)
    account.value = data
  } catch {
    fetchError.value = 'Gagal memuat data akun.'
  } finally {
    isPageLoading.value = false
  }
})

async function handleSubmit(data: {
  name: string
  username: string
  email: string
  password: string
  role: string
}) {
  isSubmitting.value = true
  serverErrors.value = {}

  // Remove empty password so backend doesn't update it
  const payload = { ...data } as Record<string, string>
  if (!payload.password) {
    delete payload.password
  }

  try {
    await updateAccount(accountId, payload)
    router.push({ name: 'admin-accounts' })
  } catch (err) {
    const axiosErr = err as AxiosError<Record<string, string[]>>
    if (axiosErr.response?.data) {
      serverErrors.value = axiosErr.response.data
    }
  } finally {
    isSubmitting.value = false
  }
}

function handleCancel() {
  router.back()
}
</script>

<template>
  <div class="p-8 max-w-2xl">
    <div class="mb-6">
      <Typography variant="h4">Edit Akun</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Perbarui informasi akun pengguna.
      </Typography>
    </div>

    <!-- Loading -->
    <div v-if="isPageLoading" class="text-center py-12">
      <Typography variant="b1" color="text-grey-400">Memuat data...</Typography>
    </div>

    <!-- Fetch error -->
    <div v-else-if="fetchError" class="text-center py-12">
      <Typography variant="b1" color="text-red-500">{{ fetchError }}</Typography>
    </div>

    <!-- Form -->
    <div v-else class="bg-white border rounded-lg p-6">
      <AccountForm
        mode="edit"
        :account="account"
        :is-loading="isSubmitting"
        :server-errors="serverErrors"
        @submit="handleSubmit"
        @cancel="handleCancel"
      />
    </div>
  </div>
</template>
