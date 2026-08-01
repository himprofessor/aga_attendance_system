<script setup lang="ts">
const { toasts, dismiss } = useToast()

const styles: Record<string, string> = {
  success: 'bg-brand-green text-white',
  error: 'bg-red-600 text-white',
  info: 'bg-brand-blue text-white',
}
</script>

<template>
  <div class="fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2" role="status" aria-live="polite">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="flex items-start justify-between gap-3 rounded-lg px-4 py-3 shadow-lg"
        :class="styles[toast.type]"
      >
        <p class="text-sm">{{ toast.message }}</p>
        <button class="text-white/80 hover:text-white" aria-label="Dismiss" @click="dismiss(toast.id)">✕</button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.25s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
