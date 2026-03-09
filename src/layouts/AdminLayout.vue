<script setup lang="ts">
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import AdminSidebar from '@/components/layout/AdminSidebar.vue'
</script>

<template>
  <SidebarProvider>
    <AdminSidebar />
    <main class="flex-1 bg-grey-50 min-h-svh overflow-auto">
      <header class="flex items-center px-4 py-2 border-b border-grey-200 bg-white">
        <SidebarTrigger />
      </header>
      <div class="p-0">
        <RouterView />
      </div>
    </main>
  </SidebarProvider>
</template>
