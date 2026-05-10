<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { ROLE_LABELS } from '@/types/account'
import GlobalDateFilter from '@/components/dashboard/GlobalDateFilter.vue'
import Typography from '@/components/common/Typography.vue'

interface GlobalDateFilterPayload {
  datePreset: string
  startDate: string
  endDate: string
  comparisonMode: string
}

const authStore = useAuthStore()

const activeFilter = ref<GlobalDateFilterPayload | null>(null)

const userName = computed(() => authStore.user?.name || 'Pengguna')
const roleLabel = computed(() => {
  const role = authStore.user?.role
  return role ? ROLE_LABELS[role] ?? role : ''
})

function handleFilterChange(payload: GlobalDateFilterPayload) {
  activeFilter.value = payload
}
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

    <GlobalDateFilter @change="handleFilterChange" />

    <div class="rounded-2xl border border-grey-200 bg-white p-4 shadow-sm">
      <Typography variant="label" color="text-grey-500">Filter aktif</Typography>
      <Typography variant="h5" class="mt-2">
        {{ activeFilter ? `${activeFilter.startDate} - ${activeFilter.endDate}` : 'Belum ada filter diterapkan' }}
      </Typography>
      <Typography variant="c1" color="text-grey-500" class="mt-1">
        Preset: {{ activeFilter?.datePreset ?? '-' }} · Compare: {{ activeFilter?.comparisonMode ?? 'none' }}
      </Typography>
    </div>
  </div>
</template>
