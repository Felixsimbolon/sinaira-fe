<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { Account } from '@/types/account'
import { ROLE_LABELS } from '@/types/account'
import { useAuthStore } from '@/stores/auth'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// ── Props & Emits ──────────────────────────────────────────────────────
const props = defineProps<{
  mode: 'create' | 'edit'
  account?: Account
  isLoading?: boolean
  serverErrors?: Record<string, string[]>
}>()

const emit = defineEmits<{
  submit: [data: {
    name: string
    username: string
    email: string
    password: string
    role: string
  }]
  cancel: []
}>()

// ── Auth store ─────────────────────────────────────────────────────────
const authStore = useAuthStore()

// ── Role hierarchy ─────────────────────────────────────────────────────
const ROLE_HIERARCHY: Record<string, Account['role'][]> = {
  OWNER: ['OWNER', 'SUPERVISOR', 'ADMIN', 'THERAPIST'],
  SUPERVISOR: ['ADMIN', 'THERAPIST'],
  ADMIN: ['THERAPIST'],
  THERAPIST: [],
}

const availableRoles = computed(() => {
  const current = authStore.currentRole
  if (!current) return []
  return ROLE_HIERARCHY[current] ?? []
})

// ── Form state ─────────────────────────────────────────────────────────
const form = ref({
  name: '',
  username: '',
  email: '',
  password: '',
  role: '',
})

const touched = ref({
  name: false,
  username: false,
  email: false,
  password: false,
  role: false,
})

// Pre-fill form in edit mode
watch(
  () => props.account,
  (acc) => {
    if (acc) {
      form.value = {
        name: acc.name,
        username: acc.username,
        email: acc.email,
        password: '',
        role: acc.role,
      }
    }
  },
  { immediate: true },
)

// ── Validation ─────────────────────────────────────────────────────────
const validationErrors = computed(() => {
  const errors: Record<string, string> = {}

  if (touched.value.name && !form.value.name.trim()) {
    errors.name = 'Nama lengkap wajib diisi.'
  }
  if (touched.value.username && !form.value.username.trim()) {
    errors.username = 'Username wajib diisi.'
  }
  if (touched.value.email && !form.value.email.trim()) {
    errors.email = 'Email wajib diisi.'
  }
  if (touched.value.password && props.mode === 'create' && !form.value.password) {
    errors.password = 'Password wajib diisi.'
  }
  if (touched.value.role && !form.value.role) {
    errors.role = 'Peran wajib dipilih.'
  }

  return errors
})

const isFormValid = computed(() => {
  const { name, username, email, password, role } = form.value
  const hasRequired = name.trim() && username.trim() && email.trim() && role
  const hasPassword = props.mode === 'edit' || password
  return hasRequired && hasPassword
})

// ── Server error helpers ───────────────────────────────────────────────
function serverError(field: string): string | undefined {
  const errs = props.serverErrors?.[field]
  if (!errs?.length) return ''
  return errs[0]
}

function fieldError(field: keyof typeof validationErrors.value): string | undefined {
  return validationErrors.value[field] || serverError(field)
}

// ── Touch on blur ──────────────────────────────────────────────────────
function markTouched(field: keyof typeof touched.value) {
  touched.value[field] = true
}

// ── Submit ─────────────────────────────────────────────────────────────
function touchAll() {
  touched.value = {
    name: true,
    username: true,
    email: true,
    password: true,
    role: true,
  }
}

function handleSubmit() {
  touchAll()
  if (!isFormValid.value) return
  emit('submit', { ...form.value })
}
</script>

<template>
  <form class="space-y-6" @submit.prevent="handleSubmit">
    <!-- Hierarchy info box -->
    <div class="bg-secondary-200 rounded-lg p-4">
      <Typography variant="b4">Hierarki Peran</Typography>
      <Typography variant="c1" color="text-grey-700" class="mt-1">
        Anda hanya dapat membuat akun di bawah level akses Anda.
        Peran saat ini:
        <strong>{{ ROLE_LABELS[authStore.currentRole!] ?? authStore.currentRole }}</strong>
      </Typography>
    </div>

    <!-- Form fields -->
    <div class="space-y-4">
      <!-- Nama Lengkap -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="name">Nama Lengkap</Typography>
        <Input
          id="name"
          v-model="form.name"
          placeholder="Masukkan nama lengkap"
          :disabled="isLoading"
          @blur="markTouched('name')"
        />
        <Typography v-if="fieldError('name')" variant="c1" color="text-red-500">
          {{ fieldError('name') }}
        </Typography>
      </div>

      <!-- Username -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="username">Username</Typography>
        <Input
          id="username"
          v-model="form.username"
          placeholder="Masukkan username"
          :disabled="isLoading"
          @blur="markTouched('username')"
        />
        <Typography v-if="fieldError('username')" variant="c1" color="text-red-500">
          {{ fieldError('username') }}
        </Typography>
      </div>

      <!-- Email -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="email">Email</Typography>
        <Input
          id="email"
          v-model="form.email"
          type="email"
          placeholder="Masukkan email"
          :disabled="isLoading"
          @blur="markTouched('email')"
        />
        <Typography v-if="fieldError('email')" variant="c1" color="text-red-500">
          {{ fieldError('email') }}
        </Typography>
      </div>

      <!-- Password -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label" for="password">
          Password
          <span v-if="mode === 'edit'" class="font-normal text-grey-400">
            (kosongkan jika tidak ingin mengubah)
          </span>
        </Typography>
        <Input
          id="password"
          v-model="form.password"
          type="password"
          placeholder="Masukkan password"
          :disabled="isLoading"
          @blur="markTouched('password')"
        />
        <Typography v-if="fieldError('password')" variant="c1" color="text-red-500">
          {{ fieldError('password') }}
        </Typography>
      </div>

      <!-- Peran -->
      <div class="flex flex-col gap-1.5">
        <Typography variant="label" as="label">Peran</Typography>
        <Select v-model="form.role" :disabled="isLoading" @update:model-value="markTouched('role')">
          <SelectTrigger class="w-full">
            <SelectValue placeholder="Pilih peran" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="role in availableRoles"
              :key="role"
              :value="role"
            >
              {{ ROLE_LABELS[role] }}
            </SelectItem>
          </SelectContent>
        </Select>
        <Typography v-if="fieldError('role')" variant="c1" color="text-red-500">
          {{ fieldError('role') }}
        </Typography>
      </div>
    </div>

    <!-- Form actions -->
    <div class="flex items-center gap-3 pt-2">
      <Button
        type="submit"
        :disabled="isLoading || !isFormValid"
      >
        {{ isLoading
          ? 'Menyimpan...'
          : mode === 'create'
            ? 'Buat Akun'
            : 'Simpan Perubahan'
        }}
      </Button>
      <Button
        type="button"
        variant="outline"
        :disabled="isLoading"
        @click="emit('cancel')"
      >
        Batal
      </Button>
    </div>
  </form>
</template>
