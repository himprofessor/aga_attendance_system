<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label?: string
    type?: string
    placeholder?: string
    error?: string
    required?: boolean
    autocomplete?: string
    disabled?: boolean
  }>(),
  { type: 'text', required: false, disabled: false },
)

const model = defineModel<string>({ default: '' })
const id = useId()
</script>

<template>
  <div class="space-y-1">
    <label v-if="label" :for="id" class="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {{ label }}<span v-if="required" class="text-red-500"> *</span>
    </label>
    <input
      :id="id"
      v-model="model"
      :type="type"
      :placeholder="placeholder"
      :required="required"
      :autocomplete="autocomplete"
      :disabled="disabled"
      class="block w-full rounded-lg border px-3 py-2 text-sm shadow-sm transition focus:outline-none focus:ring-2 disabled:opacity-60 dark:bg-gray-900 dark:text-gray-100"
      :class="
        error
          ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
          : 'border-gray-300 focus:border-brand-blue focus:ring-blue-200 dark:border-gray-700'
      "
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? `${id}-error` : undefined"
    />
    <p v-if="error" :id="`${id}-error`" class="text-xs text-red-600 dark:text-red-400">{{ error }}</p>
  </div>
</template>
