<script setup>
import { computed } from 'vue'

const props = defineProps({
  variant: {
    type: String,
    default: 'neutral', // 'emerald' | 'amber' | 'rose' | 'neutral'
  },
  label: {
    type: String,
    required: true,
  },
  dot: {
    type: Boolean,
    default: true,
  },
})

const styles = computed(() => {
  switch (props.variant) {
    case 'emerald':
      return {
        badge: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        dot: 'bg-emerald-500',
      }
    case 'amber':
      return {
        badge: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
        dot: 'bg-amber-500',
      }
    case 'rose':
      return {
        badge: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
        dot: 'bg-rose-500',
      }
    default:
      return {
        badge: 'border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 text-zinc-700 dark:text-zinc-300',
        dot: 'bg-zinc-400',
      }
  }
})
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight"
    :class="styles.badge"
  >
    <span v-if="dot" class="h-1.5 w-1.5 rounded-full" :class="styles.dot" />
    <span>{{ label }}</span>
  </span>
</template>
