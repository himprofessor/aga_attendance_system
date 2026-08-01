<script setup lang="ts">
withDefaults(defineProps<{ lines?: number; height?: string }>(), { lines: 3, height: 'h-4' })
</script>

<template>
  <div class="space-y-3" role="status" aria-label="Loading">
    <div
      v-for="line in lines"
      :key="line"
      class="animate-pulse rounded bg-gray-200 dark:bg-gray-800"
      :class="[height, line === lines ? 'w-2/3' : 'w-full']"
    />
  </div>
</template>
