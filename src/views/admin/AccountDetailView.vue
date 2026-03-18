<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Account } from '@/types/account'
import { ROLE_LABELS } from '@/types/account'
import { getAccountById } from '@/api/accounts'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'

const route = useRoute()
const router = useRouter()

const account = ref<Account | null>(null)
const isLoading = ref(true)
const errorMessage = ref('')

const id = Number(route.params.id)

onMounted(async () => {
  try {
    const { data } = await getAccountById(id)
    account.value = data
  } catch {
    errorMessage.value = 'Gagal memuat detail akun.'
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <div class="p-6 md:p-8">
    <!-- Header -->
    <div class="mb-6 flex items-start justify-between gap-4">
      <div class="flex items-start gap-3">
        <button
          class="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-grey-100 transition-colors"
          @click="router.push('/admin/accounts')"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-grey-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>
        </button>
        <div>
          <h1 class="text-xl font-bold text-grey-900">Detail Akun</h1>
          <p class="mt-0.5 text-sm text-grey-500">Informasi lengkap akun pengguna.</p>
        </div>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="py-20 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat detail akun...</Typography>
    </div>

    <!-- Error -->
    <div v-else-if="errorMessage" class="py-20 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <template v-else-if="account">
      <div class="max-w-2xl space-y-6">
        <div class="rounded-xl border bg-white p-5 space-y-5">
          <!-- Profile header -->
          <div class="flex items-center gap-4">
            <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-200 text-base font-bold text-primary-700">
              {{ account.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() }}
            </span>
            <div>
              <h2 class="text-lg font-bold text-grey-900">{{ account.name }}</h2>
              <p class="text-sm text-grey-500">@{{ account.username }}</p>
            </div>
            <span
              class="ml-auto inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold"
              :class="account.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-grey-100 text-grey-500 border-grey-200'"
            >
              {{ account.is_active ? 'Aktif' : 'Nonaktif' }}
            </span>
          </div>

          <!-- Details grid -->
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p class="text-[11px] uppercase tracking-wide text-grey-400">Nama Lengkap</p>
              <p class="text-sm font-medium text-grey-900">{{ account.name }}</p>
            </div>
            <div>
              <p class="text-[11px] uppercase tracking-wide text-grey-400">Username</p>
              <p class="text-sm font-medium text-grey-900">{{ account.username }}</p>
            </div>
            <div>
              <p class="text-[11px] uppercase tracking-wide text-grey-400">Email</p>
              <p class="text-sm font-medium text-grey-900">{{ account.email }}</p>
            </div>
            <div>
              <p class="text-[11px] uppercase tracking-wide text-grey-400">Peran</p>
              <p class="text-sm font-medium text-grey-900">{{ ROLE_LABELS[account.role] ?? account.role }}</p>
            </div>
            <div>
              <p class="text-[11px] uppercase tracking-wide text-grey-400">Status</p>
              <p class="text-sm font-medium" :class="account.is_active ? 'text-emerald-700' : 'text-grey-500'">
                {{ account.is_active ? 'Aktif' : 'Nonaktif' }}
              </p>
            </div>
          </div>

          <!-- Action buttons inside the card -->
          <div class="flex gap-2 border-t border-grey-100 pt-4">
            <Button variant="outline" @click="router.push('/admin/accounts')">Kembali</Button>
            <Button @click="router.push(`/admin/accounts/${id}/edit`)">Edit Akun</Button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
