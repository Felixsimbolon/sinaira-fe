import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import HomeView from '../views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('../views/AboutView.vue'),
    },
    {
      path: '/forbidden',
      name: 'forbidden',
      component: () => import('../views/ForbiddenView.vue'),
    },
    {
      path: '/booking',
      name: 'booking-create',
      component: () => import('../views/booking/BookingCreateView.vue'),
    },
    {
      path: '/review/create',
      name: 'review-create',
      component: () => import('../views/review/ReviewCreateView.vue'),
    },
    {
      path: '/promos',
      name: 'public-promos',
      component: () => import('../views/promo/PromoListView.vue'),
    },
    {
      path: '/promos/:id',
      name: 'public-promo-detail',
      component: () => import('../views/promo/PromoDetailView.vue'),
    },

    // Alias ke inventori admin (OWNER)
    { path: '/inventory', redirect: '/admin/inventory' },
    {
      path: '/membership',
      name: 'membership-check',
      component: () => import('@/views/membership/MembershipCheckView.vue'),
    },

    // ── Admin: login (public) ──────────────────────────────────────
    {
      path: '/admin/login',
      name: 'admin-login',
      component: () => import('../views/admin/LoginView.vue'),
    },

    // ── Admin: protected pages (with sidebar layout) ───────────────
    {
      path: '/admin',
      component: () => import('../layouts/AdminLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'admin-dashboard',
          component: () => import('../views/admin/ExecKpiDashboardView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'exec-kpi',
          name: 'admin-exec-kpi',
          component: () => import('../views/admin/ExecKpiDashboardView.vue'),
          meta: { allowedRoles: ['OWNER', 'SUPERVISOR'] },
        },
        {
          path: 'accounts',
          name: 'admin-accounts',
          component: () => import('../views/admin/AccountListView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'accounts/create',
          name: 'admin-accounts-create',
          component: () => import('../views/admin/AccountCreateView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'accounts/:id',
          name: 'admin-accounts-detail',
          component: () => import('../views/admin/AccountDetailView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'accounts/:id/edit',
          name: 'admin-accounts-edit',
          component: () => import('../views/admin/AccountEditView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'therapists',
          name: 'admin-therapists',
          component: () => import('../views/admin/TherapistListView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'therapists/create',
          name: 'admin-therapists-create',
          component: () => import('../views/admin/TherapistCreateView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'therapists/:id/edit',
          name: 'admin-therapists-edit',
          component: () => import('../views/admin/TherapistEditView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'therapists/:id',
          name: 'admin-therapists-detail',
          component: () => import('../views/admin/TherapistDetailView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'my-sessions',
          name: 'admin-my-sessions',
          component: () => import('../views/admin/MySessionsView.vue'),
          meta: { allowedRoles: ['THERAPIST'] },
        },
        {
          path: 'supply-requests',
          name: 'admin-supply-requests',
          component: () => import('../views/admin/SupplyRequestReviewListView.vue'),
          meta: { allowedRoles: ['SUPERVISOR'] },
        },
        {
          path: 'supply-requests/:id',
          name: 'admin-supply-requests-detail',
          component: () => import('../views/admin/SupplyRequestReviewDetailView.vue'),
          meta: { allowedRoles: ['SUPERVISOR'] },
        },
        {
          path: 'my-supply-requests',
          name: 'admin-my-supply-requests',
          component: () => import('../views/admin/SupplyRequestListView.vue'),
          meta: { allowedRoles: ['THERAPIST'] },
        },
        {
          path: 'supply-requests/create',
          name: 'admin-supply-requests-create',
          component: () => import('../views/admin/SupplyRequestCreateView.vue'),
          meta: { allowedRoles: ['THERAPIST'] },
        },
        {
          path: 'bookings',
          name: 'admin-bookings',
          component: () => import('../views/admin/BookingListView.vue'),
          meta: { therapistForbidden: true },
        },
        {
          path: 'bookings/:bookingId',
          name: 'admin-bookings-detail',
          component: () => import('../views/admin/BookingDetailView.vue'),
          meta: { therapistForbidden: true },
        },
        {
          path: 'reviews',
          name: 'admin-reviews',
          component: () => import('../views/admin/ReviewListView.vue'),
          meta: { allowedRoles: ['OWNER', 'SUPERVISOR'] },
        },
        {
          path: 'membership',
          name: 'admin-membership',
          component: () => import('../views/admin/MembershipDashboardView.vue'),
          meta: { allowedRoles: ['OWNER', 'SUPERVISOR', 'ADMIN'] },
        },
        {
          path: 'membership/:phoneNumber',
          name: 'admin-membership-detail',
          component: () => import('@/views/membership/MembershipCheckView.vue'),
          meta: { allowedRoles: ['OWNER', 'SUPERVISOR', 'ADMIN'] },
        },
        {
          path: 'performance-summary',
          name: 'admin-performance-summary',
          component: () => import('../views/admin/TherapistPerformanceSummaryView.vue'),
        },
        {
          path: 'loyalty',
          name: 'admin-loyalty',
          component: () => import('../views/admin/LoyaltyDashboardView.vue'),
          meta: { allowedRoles: ['OWNER', 'SUPERVISOR'] },
        },
        {
          path: 'layanan',
          name: 'admin-layanan',
          component: () => import('../views/admin/LayananListView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'layanan/create',
          name: 'admin-layanan-create',
          component: () => import('../views/admin/LayananCreateView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'layanan/:id',
          name: 'admin-layanan-detail',
          component: () => import('../views/admin/LayananDetailView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'layanan/:id/edit',
          name: 'admin-layanan-edit',
          component: () => import('../views/admin/LayananEditView.vue'),
          meta: { disallowTherapist: true },
        },
        {
          path: 'inventory',
          name: 'admin-inventory',
          component: () => import('../views/admin/InventoryListView.vue'),
          meta: { allowedRoles: ['OWNER', 'SUPERVISOR', 'ADMIN'] },
        },
        {
          path: 'inventory/create',
          name: 'admin-inventory-create',
          component: () => import('../views/admin/InventoryCreateView.vue'),
          meta: { allowedRoles: ['OWNER', 'SUPERVISOR', 'ADMIN'] },
        },
        {
          path: 'promos',
          name: 'admin-promos',
          component: () => import('../views/admin/PromoListView.vue'),
          meta: { allowedRoles: ['OWNER'] },
        },
        {
          path: 'recommendations/promos',
          name: 'admin-recommendations-promos',
          component: () => import('../views/admin/RecommendationPromoListView.vue'),
          meta: { allowedRoles: ['OWNER', 'SUPERVISOR', 'ADMIN'] },
        },
        {
          path: 'promos/create',
          name: 'admin-promos-create',
          component: () => import('../views/admin/PromoCreateView.vue'),
          meta: { allowedRoles: ['OWNER'] },
        },
        {
          path: 'promos/:id',
          name: 'admin-promos-detail',
          component: () => import('../views/admin/PromoDetailView.vue'),
          meta: { allowedRoles: ['OWNER'] },
        },
        {
          path: 'promos/:id/edit',
          name: 'admin-promos-edit',
          component: () => import('../views/admin/PromoEditView.vue'),
          meta: { allowedRoles: ['OWNER'] },
        },
        {
          path: 'supply-assignments',
          name: 'admin-supply-assignments',
          component: () => import('../views/admin/SupplyAssignmentListView.vue'),
          meta: { allowedRoles: ['OWNER', 'SUPERVISOR'] },
        },
        {
          path: 'supply-tracker',
          name: 'admin-supply-tracker',
          component: () => import('../views/admin/SupplyTrackerView.vue'),
          meta: { allowedRoles: ['OWNER', 'SUPERVISOR'] },
        },
      ],
    },

    // ── 404 catch-all ────────────────────────────────────────────────
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
    },
  ],
})

// ── Navigation guard: protect /admin/* routes ──────────────────────────
router.beforeEach((to) => {
  const isAuthenticated = !!localStorage.getItem('access_token')

  // If the route requires auth and user is not authenticated,
  // redirect to the admin login page.
  if (to.meta.requiresAuth && !isAuthenticated) {
    return { name: 'admin-login' }
  }

  // Additional guard: therapist role cannot access certain admin pages
  const authStore = useAuthStore()
  if (to.meta.therapistForbidden && authStore.currentRole === 'THERAPIST') {
    return { name: 'forbidden' }
  }

  if (to.meta.disallowTherapist && authStore.currentRole === 'THERAPIST') {
    return { name: 'admin-my-sessions' }
  }

  if (Array.isArray(to.meta.allowedRoles)) {
    const role = authStore.currentRole
    const allowedRoles = to.meta.allowedRoles as string[]
    if (!role || !allowedRoles.includes(role)) {
      return { name: 'forbidden' }
    }
  }
})

export default router
