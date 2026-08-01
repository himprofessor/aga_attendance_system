<script setup lang="ts">
import type { ClassAttendanceBar } from '~/types/api'

const props = defineProps<{ bars: ClassAttendanceBar[] }>()

// Single series: no legend needed - the card title names it (dataviz rule).
const BAR_COLOR = '#0284c7'

const W = 640
const H = 240
const PAD = { top: 12, right: 12, bottom: 28, left: 36 }

const maxValue = computed(() => Math.max(5, ...props.bars.map((b) => b.count)))

const slotWidth = computed(() => (W - PAD.left - PAD.right) / Math.max(1, props.bars.length))
const barWidth = computed(() => Math.min(48, slotWidth.value * 0.6))

const xCenter = (i: number) => PAD.left + slotWidth.value * i + slotWidth.value / 2
const y = (v: number) => H - PAD.bottom - (v / maxValue.value) * (H - PAD.top - PAD.bottom)

/** Rounded corners at the data end only; square against the baseline. */
function barPath(i: number, value: number): string {
  const half = barWidth.value / 2
  const left = xCenter(i) - half
  const right = xCenter(i) + half
  const top = y(value)
  const bottom = H - PAD.bottom
  const r = Math.min(4, (bottom - top) / 2, half)
  return [
    `M${left},${bottom}`,
    `L${left},${top + r}`,
    `Q${left},${top} ${left + r},${top}`,
    `L${right - r},${top}`,
    `Q${right},${top} ${right},${top + r}`,
    `L${right},${bottom}`,
    'Z',
  ].join(' ')
}

const yTicks = computed(() => {
  const step = Math.ceil(maxValue.value / 4)
  return [0, step, step * 2, step * 3, step * 4].filter((t) => t <= maxValue.value)
})

const hoverIndex = ref<number | null>(null)
</script>

<template>
  <div class="relative">
    <svg :viewBox="`0 0 ${W} ${H}`" class="w-full" role="img" aria-label="Attendance per class" @mouseleave="hoverIndex = null">
      <g>
        <line
          v-for="t in yTicks"
          :key="t"
          :x1="PAD.left"
          :x2="W - PAD.right"
          :y1="y(t)"
          :y2="y(t)"
          class="stroke-gray-200 dark:stroke-gray-800"
          stroke-width="1"
        />
      </g>

      <g class="fill-gray-400 dark:fill-gray-500" font-size="10">
        <text v-for="t in yTicks" :key="t" :x="PAD.left - 6" :y="y(t) + 3" text-anchor="end">{{ t }}</text>
        <text v-for="(b, i) in bars" :key="b.className" :x="xCenter(i)" :y="H - PAD.bottom + 14" text-anchor="middle">
          {{ b.className }}
        </text>
      </g>

      <g v-for="(b, i) in bars" :key="b.className">
        <path
          :d="barPath(i, b.count)"
          :fill="BAR_COLOR"
          :opacity="hoverIndex === null || hoverIndex === i ? 1 : 0.45"
          class="transition-opacity"
        />
        <!-- hit target wider than the mark -->
        <rect
          :x="xCenter(i) - slotWidth / 2"
          :y="PAD.top"
          :width="slotWidth"
          :height="H - PAD.top - PAD.bottom"
          fill="transparent"
          @mouseenter="hoverIndex = i"
        />
      </g>
    </svg>

    <div
      v-if="hoverIndex !== null && bars[hoverIndex]"
      class="pointer-events-none absolute rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-gray-700 dark:bg-gray-900"
      :style="{
        left: `${(xCenter(hoverIndex) / W) * 100}%`,
        top: '0.5rem',
        transform: xCenter(hoverIndex) > W / 2 ? 'translateX(-110%)' : 'translateX(10%)',
      }"
    >
      <p class="font-semibold text-gray-700 dark:text-gray-200">Class {{ bars[hoverIndex].className }}</p>
      <p class="text-gray-600 dark:text-gray-300">
        Attended: <span class="font-medium tabular-nums">{{ bars[hoverIndex].count }}</span>
      </p>
    </div>
  </div>
</template>
