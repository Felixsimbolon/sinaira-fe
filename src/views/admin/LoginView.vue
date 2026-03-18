<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { login } from '@/api/auth'

const router = useRouter()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const errorMessage = ref('')
const isLoading = ref(false)

async function handleSubmit() {
  errorMessage.value = ''
  isLoading.value = true

  try {
    const { data } = await login({
      username: username.value,
      password: password.value,
    })

    localStorage.setItem('access_token', data.access)
    localStorage.setItem('refresh_token', data.refresh)
    authStore.setUser(data.user)

    if (authStore.currentRole === 'THERAPIST') {
      router.push('/admin/my-sessions')
    } else {
      router.push('/admin')
    }
  } catch {
    errorMessage.value = 'Username atau password salah.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen">
    <!-- ── Left panel (branding) ───────────────────────────────── -->
    <div class="hidden lg:flex lg:w-1/2 flex-col items-center justify-center bg-primary-800 text-white">
      <h1 class="text-4xl font-bold tracking-tight text-white">Senaira</h1>
      <p class="mt-2 text-sm text-primary-400">Sistem Manajemen Home Spa</p>
    </div>

    <!-- ── Right panel (login form) ────────────────────────────── -->
    <div class="flex w-full flex-col items-center justify-center bg-white px-6 py-12 lg:w-1/2">
      <div class="w-full max-w-md space-y-8">
        <!-- Mobile branding -->
        <div class="lg:hidden text-center">
          <h1 class="text-2xl font-bold text-primary-800">Senaira</h1>
          <p class="text-sm text-grey-500">Sistem Manajemen Home Spa</p>
        </div>

        <div>
          <h2 class="text-2xl font-bold text-grey-900">Selamat Datang</h2>
          <p class="mt-1 text-sm text-grey-500">Masukkan kredensial Anda untuk mengakses sistem.</p>
        </div>

        <div class="rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-start gap-2.5">
          <svg xmlns="http://www.w3.org/2000/svg" class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" /></svg>
          <span>Gunakan kredensial yang telah diotorisasi. Untuk masalah akses, hubungi administrator sistem Anda.</span>
        </div>

        <form class="space-y-5" @submit.prevent="handleSubmit">
          <div class="space-y-1.5">
            <label for="login-username" class="block text-xs font-semibold uppercase tracking-wide text-grey-600">
              Username
            </label>
            <input
              id="login-username"
              v-model="username"
              type="text"
              required
              autocomplete="username"
              placeholder="username"
              :disabled="isLoading"
              class="h-11 w-full rounded-lg border border-grey-300 bg-white px-4 text-sm outline-none transition-colors placeholder:text-grey-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-200 disabled:opacity-50"
            />
          </div>

          <div class="space-y-1.5">
            <label for="login-password" class="block text-xs font-semibold uppercase tracking-wide text-grey-600">
              Kata Sandi
            </label>
            <input
              id="login-password"
              v-model="password"
              type="password"
              required
              autocomplete="current-password"
              placeholder="Masukkan kata sandi"
              :disabled="isLoading"
              class="h-11 w-full rounded-lg border border-grey-300 bg-white px-4 text-sm outline-none transition-colors placeholder:text-grey-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-200 disabled:opacity-50"
            />
          </div>

          <div
            v-if="errorMessage"
            class="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
          >
            {{ errorMessage }}
          </div>

          <button
            type="submit"
            :disabled="isLoading"
            class="h-11 w-full rounded-lg bg-primary-800 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-primary-900 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ isLoading ? 'Masuk...' : 'Masuk ke Sistem' }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
