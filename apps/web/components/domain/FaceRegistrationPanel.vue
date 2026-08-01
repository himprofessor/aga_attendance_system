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

async function onFileSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  uploading.value = true
  try {
    const form = new FormData()
    form.append('image', file)
    await api.post(`/students/${props.studentId}/face`, form)
    toast.success('Face registered')
    await fetchFaces()
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    uploading.value = false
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
      <UiBaseButton variant="secondary" :loading="uploading" @click="fileInput?.click()">Upload Photo</UiBaseButton>
      <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="onFileSelected" />
    </template>

    <p class="mb-3 text-xs text-gray-500 dark:text-gray-400">
      Upload one or more clear, front-facing photos. Multiple photos from different angles improve recognition accuracy.
    </p>

    <UiLoadingSkeleton v-if="loading" :lines="2" />

    <UiEmptyState
      v-else-if="faces.length === 0"
      title="No face registered yet"
      description="This student cannot be recognized by the scanner until a face photo is registered."
    />

    <ul v-else class="space-y-2">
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
