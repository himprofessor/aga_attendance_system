<script setup lang="ts">
import type { ApiEnvelope, ClassItem, CourseItem, PaginatedResult, UserProfile } from '~/types/api'
import type { SelectOption } from '~/components/ui/BaseSelect.vue'

const props = defineProps<{
  course?: CourseItem
  submitting: boolean
}>()

const emit = defineEmits<{ submit: [payload: Record<string, unknown>] }>()

const auth = useAuthStore()
const api = useApi()

const form = reactive({
  name: props.course?.name ?? '',
  classId: props.course?.classId ?? '',
  teacherId: props.course?.teacherId ?? '',
  status: props.course?.status ?? 'ACTIVE',
})

const errorText = ref('')
const classOptions = ref<SelectOption[]>([])
const teacherOptions = ref<SelectOption[]>([])

onMounted(async () => {
  try {
    const { data } = await api.get<ApiEnvelope<PaginatedResult<ClassItem>>>('/classes', { params: { limit: 100 } })
    classOptions.value = data.data.items.map((c) => ({ value: c.id, label: c.name }))
  } catch {
    // Handled by the required-field validation below.
  }

  // Only admins can list users; professors are auto-assigned as teacher by the backend.
  if (auth.isAdmin) {
    try {
      const { data } = await api.get<ApiEnvelope<PaginatedResult<UserProfile>>>('/users', {
        params: { role: 'PROFESSOR', limit: 100 },
      })
      teacherOptions.value = data.data.items.map((u) => ({ value: u.id, label: `${u.firstName} ${u.lastName}` }))
    } catch {
      // Teacher stays optional.
    }
  }
})

const statusOptions: SelectOption[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'ARCHIVED', label: 'Archived' },
]

function onSubmit() {
  errorText.value = ''
  if (!form.name || !form.classId) {
    errorText.value = 'Name and class are required'
    return
  }

  emit('submit', {
    name: form.name,
    classId: form.classId,
    status: form.status,
    ...(auth.isAdmin && form.teacherId ? { teacherId: form.teacherId } : {}),
  })
}
</script>

<template>
  <form class="space-y-5" @submit.prevent="onSubmit">
    <UiBaseInput v-model="form.name" label="Name" required placeholder="e.g. Web Full Stack" />

    <div class="grid gap-4 sm:grid-cols-2">
      <UiBaseSelect v-model="form.classId" label="Class" :options="classOptions" placeholder="Select class" required />
      <UiBaseSelect v-model="form.status" label="Status" :options="statusOptions" />
    </div>

    <UiBaseSelect
      v-if="auth.isAdmin"
      v-model="form.teacherId"
      label="Teacher"
      :options="teacherOptions"
      placeholder="Assign a professor (optional)"
    />
    <p v-else class="text-xs text-gray-500 dark:text-gray-400">You will be assigned as the teacher of this course.</p>

    <p v-if="errorText" class="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
      {{ errorText }}
    </p>

    <div class="flex justify-end gap-2">
      <UiBaseButton variant="secondary" @click="navigateTo('/courses')">Cancel</UiBaseButton>
      <UiBaseButton type="submit" :loading="submitting">{{ course ? 'Save Changes' : 'Create' }}</UiBaseButton>
    </div>
  </form>
</template>
