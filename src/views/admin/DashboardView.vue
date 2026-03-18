<script setup lang="ts">
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { ROLE_LABELS } from '@/types/account'

const authStore = useAuthStore()

const userName = computed(() => authStore.user?.name || 'Pengguna')
const roleLabel = computed(() => {
  const role = authStore.user?.role
  return role ? ROLE_LABELS[role] ?? role : ''
})
</script>

<template>
  <div class="p-8 space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-grey-900">
        Welcome, {{ userName }}!
      </h1>
      <p class="mt-1 text-sm text-grey-500">
        You are a <span class="font-semibold text-primary-700">{{ roleLabel }}</span>.
        Selamat datang di panel admin SiNaira.
      </p>
    </div>
  </div>
</template>
