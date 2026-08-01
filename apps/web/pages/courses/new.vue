<script setup lang="ts">
definePageMeta({ middleware: 'role', roles: ['ADMIN', 'PROFESSOR'] })

const api = useApi()
const toast = useToast()
const submitting = ref(false)

async function onSubmit(payload: Record<string, unknown>) {
  submitting.value = true
  try {
    await api.post('/courses', payload)
    toast.success('Course created')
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
    <h1 class="text-xl font-bold">Create Course</h1>
    <UiBaseCard>
      <DomainCourseForm :submitting="submitting" @submit="onSubmit" />
    </UiBaseCard>
  </div>
</template>
