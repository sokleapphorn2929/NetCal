<script setup>
import { CheckCircle2, Circle } from 'lucide-vue-next'
import StatusBadge from '../layout/StatusBadge.vue'
import { useI18n } from '../../composables/useI18n'

defineProps({
  labs: {
    type: Array,
    required: true,
  },
  selectedId: {
    type: String,
    required: true,
  },
  completedIds: {
    type: Array,
    required: true,
  },
})

const emit = defineEmits(['select'])
const { t } = useI18n()

function difficultyVariant(diff) {
  return diff === 'intermediate' ? 'amber' : 'emerald'
}
</script>

<template>
  <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 space-y-2">
    <div class="px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
      {{ t('devops.labQueue', { count: labs.length }) }}
    </div>

    <div class="space-y-1.5">
      <button
        v-for="lab in labs"
        :key="lab.id"
        type="button"
        @click="emit('select', lab.id)"
        class="w-full rounded-lg border p-2.5 text-left transition-all cursor-pointer"
        :class="
          selectedId === lab.id
            ? 'border-emerald-500/50 bg-emerald-500/5 dark:bg-emerald-500/10'
            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 hover:bg-zinc-100 dark:hover:bg-zinc-800/50'
        "
      >
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="font-mono text-[11px] font-semibold text-zinc-500">
            {{ lab.code }}
          </span>
          <div class="flex items-center gap-1.5">
            <StatusBadge
              :variant="difficultyVariant(lab.difficulty)"
              :label="t(`devops.difficulty.${lab.difficulty}`)"
              :dot="false"
            />
            <CheckCircle2
              v-if="completedIds.includes(lab.id)"
              class="h-4 w-4 text-emerald-500 shrink-0"
            />
            <Circle v-else class="h-4 w-4 text-zinc-300 dark:text-zinc-700 shrink-0" />
          </div>
        </div>
        <div class="text-xs font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
          {{ lab.title }}
        </div>
        <div class="mt-1 text-[11px] text-zinc-500 truncate">
          {{ lab.track }}
        </div>
      </button>
    </div>
  </section>
</template>
