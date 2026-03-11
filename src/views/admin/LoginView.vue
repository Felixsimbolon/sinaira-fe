<script setup lang="ts">
import { useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import LoginForm from '@/components/auth/LoginForm.vue'

const router = useRouter()

function onLoginSuccess() {
  router.push('/admin')
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-grey-50">
    <div class="w-full max-w-sm rounded-lg bg-white p-6 shadow">
      <Typography variant="h5" class="mb-6 text-center">Login</Typography>
      <LoginForm @login-success="onLoginSuccess" />
    </div>
  </div>
</template>
