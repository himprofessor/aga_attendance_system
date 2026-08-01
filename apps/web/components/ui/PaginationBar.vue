<script setup lang="ts">
defineProps<{
  page: number
  totalPages: number
  total: number
}>()

const emit = defineEmits<{ change: [page: number] }>()
</script>

<template>
  <div class="flex items-center justify-between pt-4 text-sm text-gray-600 dark:text-gray-300">
    <p>{{ total }} record{{ total === 1 ? '' : 's' }}</p>
    <div class="flex items-center gap-2">
      <UiBaseButton variant="secondary" :disabled="page <= 1" @click="emit('change', page - 1)">
        ‹ Previous
      </UiBaseButton>
      <span class="tabular-nums">Page {{ page }} / {{ totalPages }}</span>
      <UiBaseButton variant="secondary" :disabled="page >= totalPages" @click="emit('change', page + 1)">
        Next ›
      </UiBaseButton>
    </div>
  </div>
</template>
