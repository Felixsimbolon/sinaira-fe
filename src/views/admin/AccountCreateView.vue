<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { createAccount } from '@/api/accounts'
import Typography from '@/components/common/Typography.vue'
import AccountForm from '@/components/accounts/AccountForm.vue'
import type { AxiosError } from 'axios'

const router = useRouter()

const isLoading = ref(false)
const serverErrors = ref<Record<string, string[]>>({})

async function handleSubmit(data: {
  name: string
  username: string
  email: string
  password: string
  role: string
}) {
  isLoading.value = true
  serverErrors.value = {}

  try {
    await createAccount(data)
    router.push({ name: 'admin-accounts' })
  } catch (err) {
    const axiosErr = err as AxiosError<Record<string, string[]>>
    if (axiosErr.response?.data) {
      serverErrors.value = axiosErr.response.data
    }
  } finally {
    isLoading.value = false
  }
}

function handleCancel() {
  router.back()
}
</script>

<template>
  <div class="p-8 max-w-2xl">
    <div class="mb-6">
      <Typography variant="h4">Tambah Akun</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Buat akun baru untuk pengguna sistem SiNaira.
      </Typography>
    </div>

    <div class="bg-white border rounded-lg p-6">
      <AccountForm
        mode="create"
        :is-loading="isLoading"
        :server-errors="serverErrors"
        @submit="handleSubmit"
        @cancel="handleCancel"
      />
    </div>
  </div>
</template>
