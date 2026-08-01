<script setup lang="ts">
definePageMeta({ middleware: 'role', roles: ['ADMIN'] })

const api = useApi()
const toast = useToast()
const submitting = ref(false)

async function onSubmit(payload: Record<string, unknown>) {
  submitting.value = true
  try {
    await api.post('/classes', payload)
    toast.success('Class created')
    await navigateTo('/classes')
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-xl space-y-4">
    <h1 class="text-xl font-bold">Create Class</h1>
    <UiBaseCard>
      <DomainClassForm :submitting="submitting" @submit="onSubmit" />
    </UiBaseCard>
  </div>
</template>
