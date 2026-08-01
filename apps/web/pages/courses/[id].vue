<script setup lang="ts">
import type { ApiEnvelope, CourseItem } from '~/types/api'

definePageMeta({ middleware: 'role', roles: ['ADMIN', 'PROFESSOR'] })

const route = useRoute()
const api = useApi()
const toast = useToast()

const course = ref<CourseItem | null>(null)
const loading = ref(true)
const submitting = ref(false)

onMounted(async () => {
  try {
    const { data } = await api.get<ApiEnvelope<CourseItem>>(`/courses/${route.params.id}`)
    course.value = data.data
  } catch (error) {
    toast.error(extractApiError(error))
    await navigateTo('/courses')
  } finally {
    loading.value = false
  }
})

async function onSubmit(payload: Record<string, unknown>) {
  submitting.value = true
  try {
    await api.patch(`/courses/${route.params.id}`, payload)
    toast.success('Course updated')
    await navigateTo('/courses')
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-xl space-y-4">
    <h1 class="text-xl font-bold">Edit Course</h1>
    <UiBaseCard>
      <UiLoadingSkeleton v-if="loading" :lines="4" height="h-8" />
      <DomainCourseForm v-else-if="course" :course="course" :submitting="submitting" @submit="onSubmit" />
    </UiBaseCard>
  </div>
</template>
