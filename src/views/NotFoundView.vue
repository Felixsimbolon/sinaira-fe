<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const isLoggedIn = computed(() => !!localStorage.getItem('access_token'))

function goHome() {
  router.push(isLoggedIn.value ? '/admin' : '/admin/login')
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-grey-50 px-6">
    <div class="w-full max-w-md text-center space-y-6">
      <div class="space-y-2">
        <p class="text-8xl font-extrabold tracking-tight text-primary-800">404</p>
        <h1 class="text-2xl font-bold text-grey-900">Halaman Tidak Ditemukan</h1>
        <p class="text-sm text-grey-500">
          Maaf, halaman yang Anda cari tidak ada atau telah dipindahkan.
        </p>
      </div>

      <div class="flex items-center justify-center gap-3 pt-2">
        <button
          class="h-10 rounded-lg border border-grey-300 bg-white px-5 text-sm font-medium text-grey-700 transition-colors hover:bg-grey-100"
          @click="router.back()"
        >
          Kembali
        </button>
        <button
          class="h-10 rounded-lg bg-primary-800 px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-900"
          @click="goHome"
        >
          {{ isLoggedIn ? 'Ke Dashboard' : 'Ke Login' }}
        </button>
      </div>

      <p class="text-xs text-grey-400 pt-4">Senaira &middot; Sistem Manajemen Home Spa</p>
    </div>
  </div>
</template>
