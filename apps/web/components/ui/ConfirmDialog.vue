<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    danger?: boolean
    loading?: boolean
  }>(),
  { confirmLabel: 'Confirm', danger: false, loading: false },
)

const emit = defineEmits<{ confirm: []; cancel: [] }>()

watch(
  () => props.open,
  (open) => {
    if (open) {
      document.addEventListener('keydown', onKeydown)
    } else {
      document.removeEventListener('keydown', onKeydown)
    }
  },
)

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('cancel')
}

onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div class="absolute inset-0 bg-black/50" aria-hidden="true" @click="emit('cancel')" />
      <div
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        class="relative w-full max-w-sm rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900"
      >
        <h2 class="text-base font-semibold">{{ title }}</h2>
        <p class="mt-2 text-sm text-gray-600 dark:text-gray-300">{{ message }}</p>
        <div class="mt-5 flex justify-end gap-2">
          <UiBaseButton variant="secondary" :disabled="loading" @click="emit('cancel')">Cancel</UiBaseButton>
          <UiBaseButton :variant="danger ? 'danger' : 'primary'" :loading="loading" @click="emit('confirm')">
            {{ confirmLabel }}
          </UiBaseButton>
        </div>
      </div>
    </div>
  </Teleport>
</template>
