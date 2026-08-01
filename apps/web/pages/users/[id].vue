<script setup lang="ts">
import type { ApiEnvelope, UserProfile } from '~/types/api'

definePageMeta({ middleware: 'role', roles: ['ADMIN'] })

const route = useRoute()
const api = useApi()
const toast = useToast()

const user = ref<UserProfile | null>(null)
const loading = ref(true)
const submitting = ref(false)

onMounted(async () => {
  try {
    const { data } = await api.get<ApiEnvelope<UserProfile>>(`/users/${route.params.id}`)
    user.value = data.data
  } catch (error) {
    toast.error(extractApiError(error))
    await navigateTo('/users')
  } finally {
    loading.value = false
  }
})

async function onSubmit(payload: Record<string, unknown>) {
  submitting.value = true
  try {
    // Username is immutable in the form; strip it from the update payload.
    const { username: _username, ...rest } = payload
    await api.patch(`/users/${route.params.id}`, rest)
    toast.success('User updated')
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
    <h1 class="text-xl font-bold">Edit User</h1>
    <UiBaseCard>
      <UiLoadingSkeleton v-if="loading" :lines="8" height="h-8" />
      <DomainUserForm v-else-if="user" :user="user" :submitting="submitting" @submit="onSubmit" />
    </UiBaseCard>

    <DomainFaceRegistrationPanel v-if="user?.role === 'STUDENT'" :student-id="user.id" />
  </div>
</template>
