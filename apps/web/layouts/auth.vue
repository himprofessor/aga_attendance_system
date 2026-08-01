<template>
  <div class="flex min-h-screen items-center justify-center bg-brand-blue px-4 dark:bg-gray-950">
    <div class="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl dark:bg-gray-900">
      <div class="mb-6 flex flex-col items-center gap-2">
        <span
          class="flex h-14 w-14 items-center justify-center rounded-full bg-brand-blue text-2xl font-bold text-white"
          aria-hidden="true"
          >A</span
        >
        <h1 class="text-xl font-bold tracking-tight">Attendance System</h1>
        <p class="text-xs text-gray-500 dark:text-gray-400">Face Recognition Attendance System</p>
      </div>
      <slot />
    </div>
  </div>
</template>
