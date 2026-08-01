<script setup lang="ts">
import type { ApiEnvelope, ClassAttendance, DashboardStats, MonthlyAttendance } from '~/types/api'

const auth = useAuthStore()
const api = useApi()
const toast = useToast()

const stats = ref<DashboardStats | null>(null)
const monthly = ref<MonthlyAttendance | null>(null)
const byClass = ref<ClassAttendance | null>(null)
const loading = ref(true)

/** The dashboard endpoints are ADMIN/PROFESSOR-only; students get a welcome card instead. */
const canViewDashboard = computed(() => auth.isAdmin || auth.isProfessor)

onMounted(async () => {
  if (!canViewDashboard.value) {
    loading.value = false
    return
  }

  try {
    const [statsRes, monthlyRes, byClassRes] = await Promise.all([
      api.get<ApiEnvelope<DashboardStats>>('/dashboard/stats'),
      api.get<ApiEnvelope<MonthlyAttendance>>('/dashboard/attendance-by-month'),
      api.get<ApiEnvelope<ClassAttendance>>('/dashboard/attendance-by-class'),
    ])
    stats.value = statsRes.data.data
    monthly.value = monthlyRes.data.data
    byClass.value = byClassRes.data.data
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="space-y-6">
    <div v-if="!canViewDashboard">
      <UiBaseCard>
        <div class="py-8 text-center">
          <p class="text-lg font-semibold">Welcome, {{ auth.fullName }} 👋</p>
          <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Your attendance history and profile will appear here as pages are enabled for your account.
          </p>
        </div>
      </UiBaseCard>
    </div>

    <template v-else>
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <UiStatCard label="Total Students" :value="stats?.totalStudents ?? null" icon="🎓" accent="blue" />
        <UiStatCard label="Total Classes" :value="stats?.totalClasses ?? null" icon="🏫" accent="green" />
        <UiStatCard label="Total Courses" :value="stats?.totalCourses ?? null" icon="📚" accent="sky" />
        <UiStatCard label="Absence Today" :value="stats?.absenceToday ?? null" icon="🙁" accent="amber" />
      </div>

      <div class="grid gap-6 xl:grid-cols-2">
        <UiBaseCard :title="`Attendant of the year${monthly ? ` (${monthly.year})` : ''}`">
          <UiLoadingSkeleton v-if="loading" :lines="5" height="h-8" />
          <ChartsMonthlyAttendanceChart v-else-if="monthly" :points="monthly.points" />
          <UiEmptyState v-else title="No attendance data yet" />
        </UiBaseCard>

        <UiBaseCard title="Attendant of each class (this month)">
          <UiLoadingSkeleton v-if="loading" :lines="5" height="h-8" />
          <ChartsClassAttendanceChart v-else-if="byClass && byClass.bars.length > 0" :bars="byClass.bars" />
          <UiEmptyState
            v-else
            title="No attendance recorded this month"
            description="Attendance appears here once students start scanning in."
          />
        </UiBaseCard>
      </div>
    </template>
  </div>
</template>
