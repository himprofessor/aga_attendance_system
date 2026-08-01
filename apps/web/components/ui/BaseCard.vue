<script setup lang="ts">
defineProps<{ title?: string }>()
</script>

<template>
  <section class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
    <header v-if="title || $slots.actions" class="mb-4 flex items-center justify-between gap-3">
      <h2 v-if="title" class="text-sm font-semibold text-gray-700 dark:text-gray-200">{{ title }}</h2>
      <div v-if="$slots.actions" class="flex items-center gap-2">
        <slot name="actions" />
      </div>
    </header>
    <slot />
  </section>
</template>
