<script setup lang="ts">
definePageMeta({ middleware: 'role', roles: ['ADMIN'] })

const api = useApi()
const toast = useToast()
const submitting = ref(false)

async function onSubmit(payload: Record<string, unknown>) {
  submitting.value = true
  try {
    await api.post('/users', payload)
    toast.success('User created')
    await navigateTo('/users')
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-4">
    <h1 class="text-xl font-bold">Create New User</h1>
    <UiBaseCard>
      <DomainUserForm :submitting="submitting" @submit="onSubmit" />
    </UiBaseCard>
  </div>
</template>
