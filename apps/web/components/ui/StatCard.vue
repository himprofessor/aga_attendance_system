<script setup lang="ts">
defineProps<{
  label: string
  value: number | null
  icon: string
  accent: 'blue' | 'green' | 'sky' | 'amber'
}>()

const accents = {
  blue: 'bg-blue-600',
  green: 'bg-brand-green',
  sky: 'bg-sky-500',
  amber: 'bg-amber-500',
}
</script>

<template>
  <div class="flex items-center gap-4 rounded-xl p-4 text-white shadow-sm" :class="accents[accent]">
    <span class="text-2xl" aria-hidden="true">{{ icon }}</span>
    <div class="min-w-0">
      <p class="truncate text-xs font-medium text-white/85">{{ label }}</p>
      <p class="text-2xl font-bold tabular-nums">
        <span v-if="value !== null">{{ value.toLocaleString() }}</span>
        <span v-else class="inline-block h-7 w-12 animate-pulse rounded bg-white/30" />
      </p>
    </div>
  </div>
</template>
