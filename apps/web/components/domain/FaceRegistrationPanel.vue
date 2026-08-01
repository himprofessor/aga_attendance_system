<script setup lang="ts">
import type { ApiEnvelope, FaceSummary } from '~/types/api'

const props = defineProps<{ studentId: string }>()

const api = useApi()
const toast = useToast()

const faces = ref<FaceSummary[]>([])
const loading = ref(true)
const uploading = ref(false)
const deleting = ref<FaceSummary | null>(null)
const deleteLoading = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

const MAX_FACES = 30
const progress = reactive({ done: 0, total: 0, added: 0, duplicate: 0, noFace: 0, full: false })

async function fetchFaces() {
  loading.value = true
  try {
    const { data } = await api.get<ApiEnvelope<FaceSummary[]>>(`/students/${props.studentId}/face`)
    faces.value = data.data
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    loading.value = false
  }
}

onMounted(fetchFaces)

/**
 * Uploads one at a time rather than in parallel: each photo runs face detection
 * on the AI service, and a burst of concurrent requests just queues up there
 * while making failures harder to attribute to a specific file.
 */
async function onFileSelected(event: Event) {
  const selected = Array.from((event.target as HTMLInputElement).files ?? [])
  if (selected.length === 0) return

  uploading.value = true
  Object.assign(progress, { done: 0, total: selected.length, added: 0, duplicate: 0, noFace: 0, full: false })

  try {
    for (const file of selected) {
      try {
        const form = new FormData()
        form.append('image', file)
        await api.post(`/students/${props.studentId}/face`, form)
        progress.added++
      } catch (error) {
        const message = extractApiError(error)
        if (/maximum of/i.test(message)) {
          progress.full = true
          break // every remaining photo would fail the same way
        } else if (/nearly identical/i.test(message)) {
          progress.duplicate++
        } else {
          progress.noFace++
        }
      } finally {
        progress.done++
      }
    }

    await fetchFaces()

    const parts = [`${progress.added} added`]
    if (progress.duplicate) parts.push(`${progress.duplicate} duplicate`)
    if (progress.noFace) parts.push(`${progress.noFace} without a usable face`)
    const summary = parts.join(', ')

    if (progress.full) {
      toast.success(`${summary} - stopped at the ${MAX_FACES}-photo limit`)
    } else if (progress.added > 0) {
      toast.success(summary)
    } else {
      toast.error(`No photos registered (${summary})`)
    }
  } finally {
    uploading.value = false
    progress.total = 0
    if (fileInput.value) fileInput.value.value = ''
  }
}

async function confirmDelete() {
  if (!deleting.value) return
  deleteLoading.value = true
  try {
    await api.delete(`/students/${props.studentId}/face/${deleting.value.id}`)
    toast.success('Registered face removed')
    deleting.value = null
    await fetchFaces()
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    deleteLoading.value = false
  }
}
</script>

<template>
  <UiBaseCard title="Registered Faces">
    <template #actions>
      <UiBaseButton
        variant="secondary"
        :loading="uploading"
        :disabled="uploading || faces.length >= MAX_FACES"
        @click="fileInput?.click()"
      >
        {{ uploading ? `Uploading ${progress.done}/${progress.total}` : 'Upload Photos' }}
      </UiBaseButton>
      <input
        ref="fileInput"
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        class="hidden"
        @change="onFileSelected"
      />
    </template>

    <p class="mb-3 text-xs text-gray-500 dark:text-gray-400">
      Select as many clear, front-facing photos as you like - varied angles and lighting help most. Near-identical
      photos are skipped automatically, and up to {{ MAX_FACES }} are kept per student ({{ faces.length }} registered).
    </p>

    <div v-if="uploading" class="mb-3">
      <div class="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
        <div
          class="h-full rounded-full bg-brand-blue transition-all"
          :style="{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }"
        />
      </div>
      <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
        {{ progress.done }} of {{ progress.total }} processed - {{ progress.added }} added,
        {{ progress.duplicate }} duplicate, {{ progress.noFace }} unusable
      </p>
    </div>

    <UiLoadingSkeleton v-if="loading" :lines="2" />

    <UiEmptyState
      v-else-if="faces.length === 0"
      title="No face registered yet"
      description="This student cannot be recognized by the scanner until a face photo is registered."
    />

    <ul v-else class="max-h-72 space-y-2 overflow-y-auto pr-1">
      <li
        v-for="face in faces"
        :key="face.id"
        class="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700"
      >
        <div class="flex items-center gap-2">
          <span aria-hidden="true">🧑‍🦱</span>
          <span class="text-gray-600 dark:text-gray-300">
            Registered {{ new Date(face.createdAt).toLocaleString() }}
          </span>
        </div>
        <UiBaseButton variant="ghost" aria-label="Remove this registered face" @click="deleting = face">🗑️</UiBaseButton>
      </li>
    </ul>

    <UiConfirmDialog
      :open="Boolean(deleting)"
      title="Remove registered face"
      message="Remove this registered face image and its embedding? The student may no longer be recognized."
      confirm-label="Remove"
      danger
      :loading="deleteLoading"
      @confirm="confirmDelete"
      @cancel="deleting = null"
    />
  </UiBaseCard>
</template>
