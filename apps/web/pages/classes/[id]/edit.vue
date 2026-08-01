<script setup lang="ts">
import type { ApiEnvelope, ClassItem } from '~/types/api'

definePageMeta({ middleware: 'role', roles: ['ADMIN'] })

const route = useRoute()
const api = useApi()
const toast = useToast()

const classItem = ref<ClassItem | null>(null)
const loading = ref(true)
const submitting = ref(false)

onMounted(async () => {
  try {
    const { data } = await api.get<ApiEnvelope<ClassItem>>(`/classes/${route.params.id}`)
    classItem.value = data.data
  } catch (error) {
    toast.error(extractApiError(error))
    await navigateTo('/classes')
  } finally {
    loading.value = false
  }
})

async function onSubmit(payload: Record<string, unknown>) {
  submitting.value = true
  try {
    await api.patch(`/classes/${route.params.id}`, payload)
    toast.success('Class updated')
    await navigateTo(`/classes/${route.params.id}`)
  } catch (error) {
    toast.error(extractApiError(error))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-xl space-y-4">
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-xl font-bold">Edit Class</h1>
      <UiBaseButton variant="secondary" @click="navigateTo(`/classes/${route.params.id}`)">← Back</UiBaseButton>
    </div>
    <UiBaseCard>
      <UiLoadingSkeleton v-if="loading" :lines="4" height="h-8" />
      <DomainClassForm v-else-if="classItem" :class-item="classItem" :submitting="submitting" @submit="onSubmit" />
    </UiBaseCard>
  </div>
</template>
