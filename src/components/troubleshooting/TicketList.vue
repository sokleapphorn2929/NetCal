<script setup>
import { CheckCircle2, Circle } from 'lucide-vue-next'
import StatusBadge from '../layout/StatusBadge.vue'
import { useI18n } from '../../composables/useI18n'

defineProps({
  scenarios: {
    type: Array,
    required: true,
  },
  selectedId: {
    type: String,
    required: true,
  },
  solvedIds: {
    type: Array,
    required: true,
  },
})

const emit = defineEmits(['select'])
const { t } = useI18n()

function severityVariant(sev) {
  if (sev === 'critical') return 'rose'
  if (sev === 'high') return 'amber'
  return 'neutral'
}
</script>

<template>
  <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 space-y-2">
    <div class="px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
      {{ t('troubleshoot.incidentQueue', { count: scenarios.length }) }}
    </div>

    <div class="space-y-1.5">
      <button
        v-for="ticket in scenarios"
        :key="ticket.id"
        type="button"
        @click="emit('select', ticket.id)"
        class="w-full rounded-lg border p-2.5 text-left transition-all cursor-pointer"
        :class="
          selectedId === ticket.id
            ? 'border-emerald-500/50 bg-emerald-500/5 dark:bg-emerald-500/10'
            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 hover:bg-zinc-100 dark:hover:bg-zinc-800/50'
        "
      >
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="font-mono text-[11px] font-semibold text-zinc-500">
            {{ ticket.code }}
          </span>
          <div class="flex items-center gap-1.5">
            <StatusBadge
              :variant="severityVariant(ticket.severity)"
              :label="t(`troubleshoot.severity.${ticket.severity}`)"
              :dot="false"
            />
            <CheckCircle2
              v-if="solvedIds.includes(ticket.id)"
              class="h-4 w-4 text-emerald-500 shrink-0"
            />
            <Circle v-else class="h-4 w-4 text-zinc-300 dark:text-zinc-700 shrink-0" />
          </div>
        </div>
        <div class="text-xs font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
          {{ ticket.title }}
        </div>
      </button>
    </div>
  </section>
</template>
