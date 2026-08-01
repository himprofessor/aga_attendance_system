<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-2 py-10 text-center">
    <span class="text-3xl" aria-hidden="true">🗂️</span>
    <p class="text-sm font-medium text-gray-700 dark:text-gray-300">{{ title }}</p>
    <p v-if="description" class="max-w-sm text-xs text-gray-500 dark:text-gray-400">{{ description }}</p>
    <slot />
  </div>
</template>
