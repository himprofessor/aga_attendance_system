<script setup lang="ts">
import type {
  ApiEnvelope,
  AttendanceRecordRow,
  CourseItem,
  PaginatedResult,
  ScanResult,
} from '~/types/api'
import type { SelectOption } from '~/components/ui/BaseSelect.vue'

definePageMeta({ middleware: 'role', roles: ['ADMIN', 'PROFESSOR'] })

const api = useApi()
const toast = useToast()
const camera = useFaceCamera()
// Top-level alias so the template's ref="videoRef" binds to the composable's ref.
const videoRef = camera.videoRef

const SCAN_INTERVAL_MS = 2500

const courseId = ref('')
const courseOptions = ref<SelectOption[]>([])
const scanning = ref(false)
const lastResult = ref<ScanResult | null>(null)
// Set when the backend reports the course roster has no registered faces (otherwise invisible to the operator).
const rosterWarning = ref('')
const records = ref<AttendanceRecordRow[]>([])
const recordsLoading = ref(false)

let scanTimer: ReturnType<typeof setTimeout> | null = null
let inFlight = false

onMounted(async () => {
  try {
    const { data } = await api.get<ApiEnvelope<PaginatedResult<CourseItem>>>('/courses', {
      params: { limit: 100, status: 'ACTIVE' },
    })
    courseOptions.value = data.data.items.map((c) => ({ value: c.id, label: `${c.name} (${c.class.name})` }))
  } catch (error) {
    toast.error(extractApiError(error))
  }
})

watch(courseId, () => {
  lastResult.value = null
  if (courseId.value) fetchRecords()
})

async function fetchRecords() {
  if (!courseId.value) return
  recordsLoading.value = true
  try {
    const { data } = await api.get<ApiEnvelope<AttendanceRecordRow[]>>('/attendance/records', {
      params: { courseId: courseId.value },
    })
    records.value = data.data
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    recordsLoading.value = false
  }
}

async function startScanning() {
  if (!courseId.value) {
    toast.error('Select a course first')
    return
  }
  await camera.start()
  if (!camera.active.value) return

  rosterWarning.value = ''
  scanning.value = true
  scheduleNextScan(500)
}

function stopScanning() {
  scanning.value = false
  if (scanTimer) clearTimeout(scanTimer)
  scanTimer = null
  camera.stop()
}

function scheduleNextScan(delay = SCAN_INTERVAL_MS) {
  if (!scanning.value) return
  scanTimer = setTimeout(runScan, delay)
}

async function runScan() {
  if (!scanning.value || inFlight) {
    scheduleNextScan()
    return
  }

  const frame = await camera.captureFrame()
  if (!frame) {
    scheduleNextScan()
    return
  }

  inFlight = true
  try {
    const form = new FormData()
    form.append('courseId', courseId.value)
    form.append('image', frame, 'frame.jpg')

    const { data } = await api.post<ApiEnvelope<ScanResult>>('/attendance/scan', form)
    const result = data.data

    // Keep the last identification on screen; transient "no face" frames don't wipe it.
    if (result.outcome !== 'no_face') {
      lastResult.value = result
      rosterWarning.value = ''
    } else if (/registered face/i.test(result.message)) {
      rosterWarning.value = result.message
    }

    if (result.outcome === 'marked_present' || result.outcome === 'marked_late') {
      toast.success(result.message)
      await fetchRecords()
    } else if (result.outcome === 'unknown_face') {
      toast.error('Unrecognized face - logged for admin review')
    }
  } catch (error) {
    toast.error(extractApiError(error))
    stopScanning()
  } finally {
    inFlight = false
    scheduleNextScan()
  }
}

onUnmounted(stopScanning)

const outcomeStyles: Record<string, string> = {
  marked_present: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
  marked_late: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  already_marked: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  unknown_face: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
}

const statusStyles: Record<string, string> = {
  PRESENT: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
  LATE: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  ABSENT: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  LEAVE: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
}

function formatTime(value: string | null): string {
  return value ? new Date(value).toLocaleTimeString() : '—'
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-xl font-bold">Scan Attendant</h1>
      <div class="w-64">
        <UiBaseSelect v-model="courseId" :options="courseOptions" placeholder="Select course" :disabled="scanning" />
      </div>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Camera panel -->
      <UiBaseCard title="Camera">
        <div class="relative overflow-hidden rounded-lg bg-gray-900" style="aspect-ratio: 4 / 3">
          <video ref="videoRef" class="h-full w-full object-cover" playsinline muted />
          <div
            v-if="!camera.active.value"
            class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-gray-400"
          >
            <span class="text-4xl" aria-hidden="true">📷</span>
            <p class="text-sm">Camera is off</p>
          </div>
          <div
            v-if="scanning"
            class="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-xs font-medium text-white"
          >
            <span class="h-2 w-2 animate-pulse rounded-full bg-white" aria-hidden="true" />
            Scanning
          </div>
        </div>

        <p v-if="camera.error.value" class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
          {{ camera.error.value }}
        </p>

        <p v-if="rosterWarning" class="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-950 dark:text-amber-300">
          {{ rosterWarning }} Register faces in Manage Users → student → Registered Faces.
        </p>

        <div class="mt-4 flex flex-col items-center gap-2">
          <UiBaseButton v-if="!scanning" :disabled="!courseId" @click="startScanning">Start Scanning</UiBaseButton>
          <UiBaseButton v-else variant="danger" @click="stopScanning">Stop Scanning</UiBaseButton>
          <p v-if="!courseId" class="text-xs text-gray-500 dark:text-gray-400">
            Select a course (top right) to enable scanning
          </p>
        </div>
      </UiBaseCard>

      <!-- Identification panel (wireframe: User ID / Name / Position) -->
      <UiBaseCard title="Identification">
        <div v-if="lastResult" class="space-y-3">
          <span class="inline-block rounded-full px-3 py-1 text-xs font-medium" :class="outcomeStyles[lastResult.outcome]">
            {{ lastResult.message }}
          </span>

          <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt class="font-medium text-gray-500 dark:text-gray-400">User ID</dt>
            <dd class="font-mono text-xs leading-5">{{ lastResult.studentId ?? '—' }}</dd>
            <dt class="font-medium text-gray-500 dark:text-gray-400">Name</dt>
            <dd>{{ lastResult.studentName ?? 'Unknown' }}</dd>
            <dt class="font-medium text-gray-500 dark:text-gray-400">Position</dt>
            <dd>Student</dd>
            <dt class="font-medium text-gray-500 dark:text-gray-400">Confidence</dt>
            <dd class="tabular-nums">
              {{ lastResult.confidence !== undefined ? `${(lastResult.confidence * 100).toFixed(0)}%` : '—' }}
            </dd>
          </dl>
        </div>

        <UiEmptyState
          v-else
          title="No one identified yet"
          description="Select a course and start scanning - recognized students appear here."
        />
      </UiBaseCard>
    </div>

    <!-- Today's records (wireframe table) -->
    <UiBaseCard title="Today's attendance">
      <template #actions>
        <UiBaseButton variant="secondary" :disabled="!courseId || recordsLoading" @click="fetchRecords">Refresh</UiBaseButton>
      </template>

      <UiLoadingSkeleton v-if="recordsLoading && records.length === 0" :lines="4" height="h-8" />

      <UiEmptyState
        v-else-if="!courseId"
        title="Select a course"
        description="Today's check-ins for the selected course appear here."
      />

      <UiEmptyState v-else-if="records.length === 0" title="No attendance recorded today" />

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-700 dark:text-gray-400">
              <th class="px-3 py-2">No</th>
              <th class="px-3 py-2">Username</th>
              <th class="px-3 py-2">Name</th>
              <th class="px-3 py-2">Status</th>
              <th class="px-3 py-2">Check In</th>
              <th class="px-3 py-2">Check Out</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(record, index) in records"
              :key="record.id"
              class="border-b border-gray-100 last:border-0 dark:border-gray-800"
            >
              <td class="px-3 py-2 tabular-nums">{{ index + 1 }}</td>
              <td class="px-3 py-2 font-medium">{{ record.student.username }}</td>
              <td class="px-3 py-2">{{ record.student.firstName }} {{ record.student.lastName }}</td>
              <td class="px-3 py-2">
                <span class="rounded-full px-2 py-0.5 text-xs font-medium" :class="statusStyles[record.status]">
                  {{ record.status }}
                </span>
              </td>
              <td class="px-3 py-2 tabular-nums text-brand-blue">{{ formatTime(record.checkInAt) }}</td>
              <td class="px-3 py-2 tabular-nums text-brand-blue">{{ formatTime(record.checkOutAt) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </UiBaseCard>
  </div>
</template>
