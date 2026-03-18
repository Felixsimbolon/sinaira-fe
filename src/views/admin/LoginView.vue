<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { login } from '@/api/auth'
import Typography from '@/components/common/Typography.vue'
import BackgroundCircles from '@/components/common/BackgroundCircles.vue'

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
    <div class="relative overflow-hidden hidden lg:flex lg:w-1/2 flex-col items-center justify-center bg-linear-to-br from-primary-800 to-primary-900 text-white">
      <BackgroundCircles />
      <div class="relative z-10 space-y-12 w-full max-w-lg px-12">
        <!-- Branding Section -->
        <div class="space-y-2">
          <Typography variant="h1" color="text-white" as="h1">
            SiNaira
          </Typography>
        </div>

        <!-- Main Headline -->
        <div class="space-y-2">
          <Typography variant="b1" color="text-primary-100" as="p">Kelola booking, terapis, layanan, dan review dengan mudah dalam satu dashboard yang intuitif.
          </Typography>
        </div>

      </div>
    </div>

    <!-- ── Right panel (login form) ────────────────────────────── -->
    <div class="flex w-full flex-col items-center justify-center bg-grey-50 px-6 py-12 lg:w-1/2">
      <div class="w-full max-w-md">
        <!-- Mobile branding -->
        <div class="lg:hidden text-center mb-10">
          <Typography variant="h4" color="text-primary-800" as="h1">
            Senaira
          </Typography>
          <Typography variant="s2" color="text-grey-500" as="p" class="mt-1">
            Sistem Manajemen Home Spa
          </Typography>
        </div>

        <!-- Login Card Container -->
        <div class="px-8 py-10 space-y-8">
          <!-- Welcome Section -->
          <div class="space-y-3">
            <Typography variant="h4" color="text-grey-900" as="h2">
              Selamat Datang
            </Typography>
            <Typography variant="b3" color="text-grey-600" as="p">
              Masukkan kredensial Anda untuk mengakses sistem.
            </Typography>
          </div>

          <!-- Info Alert -->
          <div class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 flex items-start gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" class="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" /></svg>
            <Typography variant="b3" color="text-emerald-800" as="span">
              Gunakan kredensial yang telah diotorisasi. 
            </Typography>
          </div>

          <!-- Login Form -->
          <form class="space-y-6" @submit.prevent="handleSubmit">
            <!-- Username Field -->
            <div class="space-y-2.5">
              <label for="login-username">
                <Typography variant="label" color="text-grey-700" as="span">
                  Username
                </Typography>
              </label>
              <input
                id="login-username"
                v-model="username"
                type="text"
                required
                autocomplete="username"
                placeholder="Masukkan username Anda"
                :disabled="isLoading"
                class="h-12 w-full rounded-lg border border-grey-300 bg-white px-4 py-3 text-sm text-grey-900 outline-none transition-all placeholder:text-grey-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100 disabled:bg-grey-100 disabled:opacity-60"
              />
            </div>

            <!-- Password Field -->
            <div class="space-y-2.5">
              <label for="login-password">
                <Typography variant="label" color="text-grey-700" as="span">
                  Kata Sandi
                </Typography>
              </label>
              <input
                id="login-password"
                v-model="password"
                type="password"
                required
                autocomplete="current-password"
                placeholder="Masukkan kata sandi Anda"
                :disabled="isLoading"
                class="h-12 w-full rounded-lg border border-grey-300 bg-white px-4 py-3 text-sm text-grey-900 outline-none transition-all placeholder:text-grey-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100 disabled:bg-grey-100 disabled:opacity-60"
              />
            </div>

            <!-- Error Message -->
            <div
              v-if="errorMessage"
              class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-3"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="mt-0.5 h-5 w-5 shrink-0 text-red-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" /></svg>
              <Typography variant="b3" color="text-red-700" as="span">
                {{ errorMessage }}
              </Typography>
            </div>

            <!-- Submit Button -->
            <button
              type="submit"
              :disabled="isLoading"
              class="h-12 w-full rounded-lg bg-primary-800 text-sm font-semibold text-white transition-all hover:bg-primary-900 focus:outline-none focus:ring-2 focus:ring-primary-600 focus:ring-offset-2 disabled:bg-grey-300 disabled:cursor-not-allowed active:scale-98"
            >
              <Typography variant="b2" color="text-white" as="span">
                {{ isLoading ? 'Sedang Masuk...' : 'Masuk ke Sistem' }}
              </Typography>
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>
