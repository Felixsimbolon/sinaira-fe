<script setup lang="ts">
import { ref } from 'vue'
import { login } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import Typography from '@/components/common/Typography.vue'
import Button from '@/components/ui/button/Button.vue'

const authStore = useAuthStore()

const emit = defineEmits<{
  'login-success': []
}>()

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

    // Store tokens & user info
    localStorage.setItem('access_token', data.access)
    localStorage.setItem('refresh_token', data.refresh)
    authStore.setUser(data.user)

    // Notify parent view
    emit('login-success')
  } catch {
    errorMessage.value = 'Username atau password salah.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="handleSubmit">
    <!-- Username -->
    <div class="flex flex-col gap-1">
      <Typography variant="label" as="label" for="username">Username</Typography>
      <input
        id="username"
        v-model="username"
        type="text"
        required
        :disabled="isLoading"
        class="w-full rounded-lg border border-grey-300 px-3 py-2 text-sm outline-none focus:border-primary-800 focus:ring-1 focus:ring-primary-800 disabled:opacity-50"
      />
    </div>

    <!-- Password -->
    <div class="flex flex-col gap-1">
      <Typography variant="label" as="label" for="password">Password</Typography>
      <input
        id="password"
        v-model="password"
        type="password"
        required
        :disabled="isLoading"
        class="w-full rounded-lg border border-grey-300 px-3 py-2 text-sm outline-none focus:border-primary-800 focus:ring-1 focus:ring-primary-800 disabled:opacity-50"
      />
    </div>

    <!-- Error message -->
    <Typography v-if="errorMessage" variant="c1" color="text-red-500">
      {{ errorMessage }}
    </Typography>

    <!-- Submit -->
    <Button type="submit" :disabled="isLoading" size="lg" class="w-full">
      {{ isLoading ? 'Logging in...' : 'Login' }}
    </Button>
  </form>
</template>
