<script setup lang="ts">
import type { ApiEnvelope, ClassItem, PaginatedResult, ReportRow } from '~/types/api'
import type { SelectOption } from '~/components/ui/BaseSelect.vue'

const auth = useAuthStore()
const api = useApi()
const toast = useToast()

const from = ref('')
const to = ref('')
const classId = ref('')
const classOptions = ref<SelectOption[]>([])

const filterParams = computed<Record<string, string>>(() => ({
  ...(from.value ? { from: from.value } : {}),
  ...(to.value ? { to: to.value } : {}),
  ...(classId.value ? { classId: classId.value } : {}),
}))

const { items, page, totalPages, total, loading, setPage, refresh } = usePagedList<ReportRow>(
  '/reports/attendance',
  filterParams,
)

// Students see only their own scoped report; the class filter is staff-facing.
const isStaff = computed(() => auth.isAdmin || auth.isProfessor)

onMounted(async () => {
  if (!isStaff.value) return
  try {
    const { data } = await api.get<ApiEnvelope<PaginatedResult<ClassItem>>>('/classes', { params: { limit: 100 } })
    classOptions.value = [
      { value: '', label: 'All classes' },
      ...data.data.items.map((c) => ({ value: c.id, label: c.name })),
    ]
  } catch {
    // Filter stays empty; the report itself still loads.
  }
})

const exporting = ref(false)

async function exportCsv() {
  exporting.value = true
  try {
    const { data } = await api.get<Blob>('/reports/attendance/export', {
      params: filterParams.value,
      responseType: 'blob',
    })
    const url = URL.createObjectURL(data)
    const link = document.createElement('a')
    link.href = url
    link.download = `attendance-report-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success('Report exported')
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-xl font-bold">Attendant Report</h1>
      <UiBaseButton :loading="exporting" :disabled="total === 0" @click="exportCsv">⬇ Export To Excel</UiBaseButton>
    </div>

    <UiBaseCard>
      <div class="mb-4 grid gap-3 sm:grid-cols-3">
        <UiBaseInput v-model="from" label="From Date" type="date" />
        <UiBaseInput v-model="to" label="To Date" type="date" />
        <UiBaseSelect v-if="isStaff" v-model="classId" label="Class" :options="classOptions" />
      </div>

      <UiLoadingSkeleton v-if="loading" :lines="5" height="h-8" />

      <UiEmptyState
        v-else-if="items.length === 0"
        title="No attendance data for this period"
        description="Adjust the date range or wait for scans to come in."
      />

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-700 dark:text-gray-400">
              <th class="px-3 py-2">No</th>
              <th class="px-3 py-2">Name</th>
              <th class="px-3 py-2">Class</th>
              <th class="px-3 py-2">Course</th>
              <th class="px-3 py-2 text-right">Actual Attendance</th>
              <th class="px-3 py-2 text-right">Leave</th>
              <th class="px-3 py-2 text-right">Late</th>
              <th class="px-3 py-2 text-right">Absence</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, index) in items"
              :key="`${row.studentId}:${row.courseId}`"
              class="border-b border-gray-100 last:border-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
            >
              <td class="px-3 py-2 tabular-nums">{{ (page - 1) * 10 + index + 1 }}</td>
              <td class="px-3 py-2 font-medium">{{ row.studentName }}</td>
              <td class="px-3 py-2">{{ row.className }}</td>
              <td class="px-3 py-2">{{ row.courseName }}</td>
              <td class="px-3 py-2 text-right tabular-nums text-brand-green">{{ row.actualAttendance }}</td>
              <td class="px-3 py-2 text-right tabular-nums">{{ row.leave }}</td>
              <td class="px-3 py-2 text-right tabular-nums text-amber-600 dark:text-amber-400">{{ row.late }}</td>
              <td class="px-3 py-2 text-right tabular-nums text-red-600 dark:text-red-400">{{ row.absence }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <UiPaginationBar v-if="!loading && total > 0" :page="page" :total-pages="totalPages" :total="total" @change="setPage" />
    </UiBaseCard>
  </div>
</template>
