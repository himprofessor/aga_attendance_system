<script setup lang="ts">
import type { ClassItem } from '~/types/api'

const props = defineProps<{
  classItem?: ClassItem
  submitting: boolean
}>()

const emit = defineEmits<{ submit: [payload: Record<string, unknown>] }>()

const form = reactive({
  name: props.classItem?.name ?? '',
  startTime: props.classItem?.startTime ?? '08:00',
  endTime: props.classItem?.endTime ?? '09:00',
  roomText: props.classItem?.roomText ?? '',
})

const errorText = ref('')

function onSubmit() {
  errorText.value = ''
  if (!form.name) {
    errorText.value = 'Name is required'
    return
  }
  if (form.startTime >= form.endTime) {
    errorText.value = 'End time must be after start time'
    return
  }

  emit('submit', {
    name: form.name,
    startTime: form.startTime,
    endTime: form.endTime,
    ...(form.roomText ? { roomText: form.roomText } : {}),
  })
}
</script>

<template>
  <form class="space-y-5" @submit.prevent="onSubmit">
    <UiBaseInput v-model="form.name" label="Name" required placeholder="e.g. A01" />

    <div class="grid gap-4 sm:grid-cols-2">
      <UiBaseInput v-model="form.startTime" label="Start Time" type="time" required />
      <UiBaseInput v-model="form.endTime" label="End Time" type="time" required />
    </div>

    <UiBaseInput v-model="form.roomText" label="Room" placeholder="e.g. Room 101" />

    <p v-if="errorText" class="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
      {{ errorText }}
    </p>

    <div class="flex justify-end gap-2">
      <UiBaseButton variant="secondary" @click="navigateTo('/classes')">Cancel</UiBaseButton>
      <UiBaseButton type="submit" :loading="submitting">{{ classItem ? 'Save Changes' : 'Create' }}</UiBaseButton>
    </div>
  </form>
</template>
