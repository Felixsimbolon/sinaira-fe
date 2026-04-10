<script setup lang="ts">
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

defineProps<{
  open: boolean
  title: string
  description: string
  loading?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'confirm'): void
}>()
</script>

<template>
  <Dialog :open="open" @update:open="(value) => emit('update:open', value)">
    <DialogContent class="max-w-md">
      <DialogHeader>
        <DialogTitle>Hapus Promo/Event</DialogTitle>
        <DialogDescription>
          {{ title ? `${title} akan dihapus.` : description }}
        </DialogDescription>
      </DialogHeader>

      <div class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Tindakan ini akan menghapus data dari daftar publik. Data tetap tersimpan dengan soft delete.
      </div>

      <DialogFooter>
        <Button variant="outline" :disabled="loading" @click="emit('update:open', false)">Batal</Button>
        <Button variant="destructive" :disabled="loading" @click="emit('confirm')">
          {{ loading ? 'Menghapus...' : 'Hapus' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
