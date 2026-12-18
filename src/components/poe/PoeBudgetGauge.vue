<script setup>
import { computed } from 'vue'
import { AlertTriangle, CheckCircle2 } from 'lucide-vue-next'
import StatusBadge from '../layout/StatusBadge.vue'
import { useI18n } from '../../composables/useI18n'

const props = defineProps({
  summary: {
    type: Object,
    required: true,
  },
  switchModel: {
    type: String,
    default: '',
  },
})

const { t } = useI18n()

const badgeVariant = computed(() => {
  if (props.summary.status === 'overload') return 'rose'
  if (props.summary.status === 'warning') return 'amber'
  return 'emerald'
})

const steadyBarWidth = computed(() => Math.min(100, props.summary.steadyUtilizationPct))
const peakExtraWidth = computed(() =>
  Math.max(0, Math.min(100 - steadyBarWidth.value, props.summary.peakUtilizationPct - steadyBarWidth.value))
)
</script>

<template>
  <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          {{ t('poe.gaugeTitle') }}
        </h3>
        <p class="text-xs text-zinc-500 mt-0.5">{{ switchModel }}</p>
      </div>
      <StatusBadge :variant="badgeVariant" :label="summary.statusLabel" />
    </div>

    <!-- Dual-layer Utilization Bar (Steady + Peak Surge) -->
    <div>
      <div class="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
        <span class="text-zinc-600 dark:text-zinc-400">
          {{ t('poe.steadyLabel') }} <strong class="text-zinc-900 dark:text-zinc-100">{{ summary.totalSteadyWatts }}W</strong>
          ({{ summary.steadyUtilizationPct }}%)
        </span>
        <span class="text-zinc-600 dark:text-zinc-400">
          {{ t('poe.peakWithSurgeLabel') }} <strong class="text-zinc-900 dark:text-zinc-100">{{ summary.totalPeakWatts }}W</strong>
          / {{ summary.budgetWatts }}W
        </span>
      </div>

      <div class="relative h-4 w-full overflow-hidden rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950 flex">
        <div
          class="h-full transition-all duration-300"
          :class="{
            'bg-emerald-500': summary.status === 'healthy',
            'bg-amber-500': summary.status === 'warning',
            'bg-rose-500': summary.status === 'overload',
          }"
          :style="{ width: `${steadyBarWidth}%` }"
        />
        <div
          v-if="peakExtraWidth > 0"
          class="h-full transition-all duration-300 opacity-50"
          :class="{
            'bg-emerald-400': summary.status === 'healthy',
            'bg-amber-400': summary.status === 'warning',
            'bg-rose-400': summary.status === 'overload',
          }"
          :style="{ width: `${peakExtraWidth}%` }"
        />
      </div>

      <div class="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-zinc-500">
        <div class="flex items-center gap-3">
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2 w-2 rounded-full bg-emerald-500" />
            {{ t('poe.legendSteady') }}
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2 w-2 rounded-full bg-emerald-500/50" />
            {{ t('poe.legendSurge') }}
          </span>
        </div>
        <span>{{ t('poe.recommendedCeiling', { watts: (summary.budgetWatts * 0.8).toFixed(0) }) }}</span>
      </div>
    </div>

    <!-- Warnings or Healthy Banner -->
    <div v-if="summary.warnings.length > 0" class="space-y-2">
      <div
        v-for="(warn, idx) in summary.warnings"
        :key="idx"
        class="flex items-start gap-2 rounded-lg border px-3 py-2 text-xs"
        :class="
          summary.status === 'overload'
            ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
            : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
        "
      >
        <AlertTriangle class="h-4 w-4 shrink-0 mt-0.5" />
        <span>{{ warn }}</span>
      </div>
    </div>

    <div
      v-else
      class="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300"
    >
      <CheckCircle2 class="h-4 w-4 shrink-0" />
      <span>
        {{
          t('poe.healthySummary', {
            watts: summary.remainingPeakWatts,
            ports: summary.maxPorts - summary.totalPortsUsed,
          })
        }}
      </span>
    </div>
  </section>
</template>
