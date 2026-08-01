<script setup lang="ts">
import type { ApiEnvelope, ClassAttendanceRecord, ClassItem, ClassStudent } from '~/types/api'

definePageMeta({ middleware: 'role', roles: ['ADMIN', 'PROFESSOR'] })

const route = useRoute()
const auth = useAuthStore()
const api = useApi()
const toast = useToast()

const classId = route.params.id as string

const classItem = ref<ClassItem | null>(null)
const students = ref<ClassStudent[]>([])
const loading = ref(true)

const from = ref('')
const to = ref('')
const historyParams = computed<Record<string, string>>(() => ({
  ...(from.value ? { from: from.value } : {}),
  ...(to.value ? { to: to.value } : {}),
}))

const {
  items: history,
  page,
  totalPages,
  total,
  loading: historyLoading,
  setPage,
} = usePagedList<ClassAttendanceRecord>(`/classes/${classId}/attendance`, historyParams)

const registeredFaces = computed(() => students.value.filter((s) => s._count.faceEmbeddings > 0).length)

onMounted(async () => {
  try {
    const [detail, roster] = await Promise.all([
      api.get<ApiEnvelope<ClassItem>>(`/classes/${classId}`),
      api.get<ApiEnvelope<ClassStudent[]>>(`/classes/${classId}/students`),
    ])
    classItem.value = detail.data.data
    students.value = roster.data.data
  } catch (error) {
    toast.error(extractApiError(error))
    await navigateTo('/classes')
  } finally {
    loading.value = false
  }
})

const statusStyles: Record<string, string> = {
  PRESENT: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
  LATE: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  ABSENT: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  LEAVE: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString()
}

function formatTime(value: string | null): string {
  return value ? new Date(value).toLocaleTimeString() : '—'
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-bold">{{ classItem?.name ?? 'Class' }}</h1>
        <p v-if="classItem" class="text-sm text-gray-500 dark:text-gray-400">
          {{ classItem.startTime }} – {{ classItem.endTime }}
          <span v-if="classItem.roomText"> · Room {{ classItem.roomText }}</span>
        </p>
      </div>
      <div class="flex items-center gap-2">
        <UiBaseButton variant="secondary" @click="navigateTo('/classes')">← All Classes</UiBaseButton>
        <UiBaseButton v-if="auth.isAdmin" @click="navigateTo(`/classes/${classId}/edit`)">Edit Class</UiBaseButton>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-3">
      <UiStatCard label="Students" :value="loading ? null : students.length" icon="👥" accent="blue" />
      <UiStatCard label="Faces Registered" :value="loading ? null : registeredFaces" icon="🙂" accent="green" />
      <UiStatCard label="Courses" :value="loading ? null : (classItem?._count.courses ?? 0)" icon="📘" accent="sky" />
    </div>

    <UiBaseCard>
      <h2 class="mb-3 text-base font-semibold">Students in this class</h2>

      <UiLoadingSkeleton v-if="loading" :lines="4" height="h-8" />

      <UiEmptyState
        v-else-if="students.length === 0"
        title="No students assigned"
        description="Assign students to this class from User Management."
      />

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-700 dark:text-gray-400">
              <th class="px-3 py-2">No</th>
              <th class="px-3 py-2">Name</th>
              <th class="px-3 py-2">Username</th>
              <th class="px-3 py-2">Email</th>
              <th class="px-3 py-2">Face</th>
              <th class="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(s, index) in students"
              :key="s.id"
              class="border-b border-gray-100 last:border-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
            >
              <td class="px-3 py-2 tabular-nums">{{ index + 1 }}</td>
              <td class="px-3 py-2 font-medium">{{ s.firstName }} {{ s.lastName }}</td>
              <td class="px-3 py-2 text-gray-600 dark:text-gray-300">{{ s.username }}</td>
              <td class="px-3 py-2 text-gray-600 dark:text-gray-300">{{ s.email }}</td>
              <td class="px-3 py-2">
                <span
                  class="rounded-full px-2 py-0.5 text-xs font-medium"
                  :class="
                    s._count.faceEmbeddings > 0
                      ? 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300'
                      : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                  "
                >
                  {{ s._count.faceEmbeddings > 0 ? 'Registered' : 'Not registered' }}
                </span>
              </td>
              <td class="px-3 py-2">
                <span
                  class="rounded-full px-2 py-0.5 text-xs font-medium"
                  :class="
                    s.status === 'ACTIVE'
                      ? 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300'
                      : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                  "
                >
                  {{ s.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </UiBaseCard>

    <UiBaseCard>
      <h2 class="mb-3 text-base font-semibold">Attendance History</h2>

      <div class="mb-4 grid gap-3 sm:grid-cols-2">
        <UiBaseInput v-model="from" label="From Date" type="date" />
        <UiBaseInput v-model="to" label="To Date" type="date" />
      </div>

      <UiLoadingSkeleton v-if="historyLoading" :lines="5" height="h-8" />

      <UiEmptyState
        v-else-if="history.length === 0"
        title="No attendance records yet"
        description="Records appear here once scans are taken for this class's courses."
      />

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-700 dark:text-gray-400">
              <th class="px-3 py-2">Date</th>
              <th class="px-3 py-2">Student</th>
              <th class="px-3 py-2">Course</th>
              <th class="px-3 py-2">Status</th>
              <th class="px-3 py-2">Check In</th>
              <th class="px-3 py-2">Check Out</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in history"
              :key="row.id"
              class="border-b border-gray-100 last:border-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
            >
              <td class="px-3 py-2 tabular-nums">{{ formatDate(row.date) }}</td>
              <td class="px-3 py-2 font-medium">{{ row.student.firstName }} {{ row.student.lastName }}</td>
              <td class="px-3 py-2 text-gray-600 dark:text-gray-300">{{ row.course.name }}</td>
              <td class="px-3 py-2">
                <span class="rounded-full px-2 py-0.5 text-xs font-medium" :class="statusStyles[row.status]">
                  {{ row.status }}
                </span>
              </td>
              <td class="px-3 py-2 tabular-nums text-gray-600 dark:text-gray-300">{{ formatTime(row.checkInAt) }}</td>
              <td class="px-3 py-2 tabular-nums text-gray-600 dark:text-gray-300">{{ formatTime(row.checkOutAt) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <UiPaginationBar
        v-if="!historyLoading && total > 0"
        :page="page"
        :total-pages="totalPages"
        :total="total"
        @change="setPage"
      />
    </UiBaseCard>
  </div>
</template>
