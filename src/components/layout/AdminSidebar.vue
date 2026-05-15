<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import Typography from '@/components/common/Typography.vue'
import {
  LayoutDashboard,
  Users,
  UserCog,
  Calendar,
  Package,
  PackageSearch,
  Award,
  Megaphone,
  ClipboardList,
  Star,
  BarChart3,
  ChartNoAxesColumn,
  LogOut,
  Sparkles,
  Target,
} from 'lucide-vue-next'

const route = useRoute()
const authStore = useAuthStore()

interface SidebarItem {
  title: string
  icon: typeof LayoutDashboard
  to: string
  disabled?: boolean
  therapistOnly?: boolean
  allowedRoles?: Array<'OWNER' | 'SUPERVISOR' | 'ADMIN' | 'THERAPIST'>
}

const sidebarMenu: { label: string; items: SidebarItem[] }[] = [
  {
    label: 'UTAMA',
    items: [
      { title: 'Dashboard', icon: LayoutDashboard, to: '/admin' },
      { title: 'Akun', icon: Users, to: '/admin/accounts' },
      { title: 'Terapis', icon: UserCog, to: '/admin/therapists' },
      { title: 'Booking', icon: Calendar, to: '/admin/bookings' },
      { title: 'Layanan', icon: Sparkles, to: '/admin/layanan' },
<<<<<<< HEAD
      { title: 'Inventori', icon: Package, to: '/admin/inventory', disabled: true },
      { title: 'Permintaan Alat', icon: PackageSearch, to: '/admin/supply-requests', allowedRoles: ['SUPERVISOR'] },
      { title: 'Request Alat Saya', icon: PackageSearch, to: '/admin/my-supply-requests', therapistOnly: true },
=======
      { title: 'Inventori', icon: Package, to: '/admin/inventory', allowedRoles: ['OWNER', 'SUPERVISOR', 'ADMIN'] },
      { title: 'Permintaan Alat', icon: PackageSearch, to: '/admin/supply-requests', allowedRoles: ['SUPERVISOR'] },
      { title: 'Request Alat Saya', icon: PackageSearch, to: '/admin/my-supply-requests', therapistOnly: true },
      {
        title: 'Riwayat Assignment',
        icon: PackageSearch,
        to: '/admin/supply-assignments',
        allowedRoles: ['OWNER', 'SUPERVISOR'],
      },
>>>>>>> 1d715ad011669b3b6ae3d0227043e58d5bd85930
    ],
  },
  {
    label: 'PEMASARAN',
    items: [
      { title: 'Membership', icon: Award, to: '/admin/membership' },
      { title: 'Event & Promo', icon: Megaphone, to: '/admin/promos', allowedRoles: ['OWNER'] },
      {
        title: 'Rekomendasi Promo',
        icon: Target,
        to: '/admin/recommendations/promos',
        allowedRoles: ['OWNER', 'SUPERVISOR', 'ADMIN'],
      },
    ],
  },
  {
    label: 'TERAPIS',
    items: [
      { title: 'Sesi Saya', icon: ClipboardList, to: '/admin/my-sessions', therapistOnly: true },
      { title: 'Ulasan', icon: Star, to: '/admin/reviews' },
    ],
  },
  {
    label: 'ANALITIK',
    items: [
      { title: 'Performance Summary', icon: BarChart3, to: '/admin/performance-summary' },
      {
        title: 'KPI Dashboard',
        icon: ChartNoAxesColumn,
        to: '/admin/exec-kpi',
        allowedRoles: ['OWNER', 'SUPERVISOR'],
      },
      {
        title: 'Loyalty Dashboard',
        icon: ChartNoAxesColumn,
        to: '/admin/loyalty',
        allowedRoles: ['OWNER', 'SUPERVISOR'],
      },
      {
        title: 'Supply Usage Tracker',
        icon: ChartNoAxesColumn,
        to: '/admin/supply-tracker',
        allowedRoles: ['OWNER', 'SUPERVISOR'],
      },
      { title: 'Laporan', icon: BarChart3, to: '/admin/reports', disabled: true },
    ],
  },
]

const filteredSidebarMenu = computed(() => {
  const role = authStore.currentRole
  const showReviewMenu = role === 'OWNER' || role === 'SUPERVISOR'
  const showPerformanceSummaryMenu = role === 'OWNER' || role === 'SUPERVISOR'
  const disallowedPaths = new Set<string>()

  if (!showReviewMenu) {
    disallowedPaths.add('/admin/reviews')
  }

  if (!showPerformanceSummaryMenu) {
    disallowedPaths.add('/admin/performance-summary')
  }

  if (role === 'THERAPIST') {
    const hiddenPaths = new Set([
      '/admin',
      '/admin/accounts',
      '/admin/therapists',
      '/admin/membership',
      '/admin/promo',
      ...Array.from(disallowedPaths),
    ])
  }

  const isTherapist = role === 'THERAPIST'

  if (isTherapist) {
    const allowedPaths = new Set([
      '/admin/my-sessions',
      '/admin/inventory',
      '/admin/my-supply-requests',
      '/admin/supply-requests/create',
<<<<<<< HEAD
=======
      '/admin/supply-requests',
>>>>>>> 1d715ad011669b3b6ae3d0227043e58d5bd85930
    ])

    return sidebarMenu
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => allowedPaths.has(item.to)),
      }))
      .filter((group) => group.items.length > 0)
  }

  return sidebarMenu
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (item.allowedRoles && (!role || !item.allowedRoles.includes(role))) return false
        return !item.therapistOnly && !disallowedPaths.has(item.to)
      }),
    }))
    .filter((group) => group.items.length > 0)
})

function isActive(to: string): boolean {
  return route.path === to
}

async function handleLogout() {
  await authStore.logout()
}
</script>

<template>
  <Sidebar collapsible="icon">
    <SidebarHeader class="bg-primary-800 px-6 py-6 group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:py-4">
      <Typography variant="s1" color="text-secondary-200" as="span" class="group-data-[collapsible=icon]:hidden">SiNaira</Typography>
      <Typography variant="c1" color="text-secondary-200" as="span" class="-mt-1 group-data-[collapsible=icon]:hidden">
        Manajemen Home Spa
      </Typography>
    </SidebarHeader>

    <SidebarContent class="bg-primary-800 py-4">
      <SidebarGroup v-for="group in filteredSidebarMenu" :key="group.label">
        <SidebarGroupLabel class="mb-1 text-[11px] tracking-wider text-grey-400">
          {{ group.label }}
        </SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem v-for="item in group.items" :key="item.title">
            <SidebarMenuButton
              v-if="!item.disabled"
              as-child
              :tooltip="item.title"
              :is-active="isActive(item.to)"
              :class="isActive(item.to) ? 'bg-primary-600 text-white hover:bg-primary-600 hover:text-white' : ''"
            >
              <router-link :to="item.to" class="flex items-center gap-2 text-secondary-200">
                <component :is="item.icon" class="size-4" />
                <span>{{ item.title }}</span>
              </router-link>
            </SidebarMenuButton>
            <SidebarMenuButton
              v-else
              :tooltip="`${item.title} (Segera hadir)`"
              class="pointer-events-none opacity-40"
            >
              <component :is="item.icon" class="size-4 text-secondary-200" />
              <span class="text-secondary-200">{{ item.title }}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    </SidebarContent>

    <SidebarFooter class="bg-primary-800 px-2 pb-4">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton @click="handleLogout" class="text-red-300 hover:bg-red-50 hover:text-red-600">
            <LogOut class="size-4" />
            <span>Logout</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  </Sidebar>
</template>
