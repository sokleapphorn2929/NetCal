<script setup>
import { computed } from 'vue'
import StatusBadge from '../layout/StatusBadge.vue'
import { useI18n } from '../../composables/useI18n'

const props = defineProps({
  plan: {
    type: Object,
    required: true,
  },
})

const { t } = useI18n()

const allocatedSegments = computed(() =>
  props.plan.allocations.filter((a) => a.allocated)
)

const barColorClass = (status) => {
  if (status === 'error') return 'bg-rose-500'
  if (status === 'tight') return 'bg-amber-500'
  return 'bg-emerald-500'
}
</script>

<template>
  <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div>
        <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          {{ t('vlsm.utilizationTitle') }}
        </h3>
        <p class="mt-0.5 text-sm text-zinc-700 dark:text-zinc-300 font-mono tabular-nums">
          {{
            t('vlsm.allocatedOfTotal', {
              allocated: plan.summary.allocatedAddresses.toLocaleString(),
              total: plan.summary.totalBaseAddresses.toLocaleString(),
              pct: plan.summary.utilizationPercent,
            })
          }}
        </p>
      </div>

      <StatusBadge
        :variant="
          plan.summary.overallStatus === 'error'
            ? 'rose'
            : plan.summary.overallStatus === 'tight'
              ? 'amber'
              : 'emerald'
        "
        :label="
          plan.summary.overallStatus === 'error'
            ? t('vlsm.statusSpaceError')
            : plan.summary.overallStatus === 'tight'
              ? t('vlsm.statusTight')
              : t('vlsm.statusOptimal')
        "
      />
    </div>

    <!-- Segmented Allocation Bar -->
    <div class="h-3 w-full overflow-hidden rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950 flex">
      <div
        v-for="seg in allocatedSegments"
        :key="seg.id"
        :style="{
          width: `${Math.max(1, (seg.blockSize / Math.max(1, plan.summary.totalBaseAddresses)) * 100)}%`,
        }"
        :title="`${seg.name}: ${seg.cidr} (${seg.blockSize} IPs)`"
        class="h-full border-r border-white/40 dark:border-zinc-950/60 transition-all"
        :class="barColorClass(seg.status)"
      />
    </div>

    <!-- Remaining Free CIDR Blocks -->
    <div class="mt-3 flex flex-wrap items-center gap-1.5">
      <span class="text-[11px] font-medium text-zinc-500 mr-1">{{ t('vlsm.remainingFreeBlocks') }}</span>
      <template v-if="plan.freeBlocks.length > 0">
        <span
          v-for="block in plan.freeBlocks.slice(0, 6)"
          :key="block.cidr"
          class="inline-flex items-center gap-1 rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:text-zinc-300 tabular-nums"
        >
          {{ block.cidr }}
          <span class="text-zinc-400">({{ block.size.toLocaleString() }})</span>
        </span>
        <span
          v-if="plan.freeBlocks.length > 6"
          class="text-[11px] font-mono text-zinc-500"
        >
          {{ t('vlsm.moreBlocks', { count: plan.freeBlocks.length - 6 }) }}
        </span>
      </template>
      <span v-else class="text-[11px] font-mono text-zinc-500">
        {{ t('vlsm.zeroFreeBlocks') }}
      </span>
    </div>
  </section>
</template>
