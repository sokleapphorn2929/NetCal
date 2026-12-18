<script setup>
import StatusBadge from '../layout/StatusBadge.vue'
import { useI18n } from '../../composables/useI18n'

defineProps({
  allocations: {
    type: Array,
    required: true,
  },
})

const { t } = useI18n()

function badgeVariant(status) {
  if (status === 'error') return 'rose'
  if (status === 'tight') return 'amber'
  return 'emerald'
}
</script>

<template>
  <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3">
      <div>
        <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          {{ t('vlsm.tableTitle') }}
        </h3>
        <p class="text-xs text-zinc-500 mt-0.5">
          {{ t('vlsm.tableHint') }}
        </p>
      </div>
      <span class="font-mono text-xs text-zinc-500 tabular-nums">
        {{
          allocations.length === 1
            ? t('vlsm.segmentCountSingular')
            : t('vlsm.segmentCountPlural', { count: allocations.length })
        }}
      </span>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            <th class="px-4 py-2.5">{{ t('vlsm.colSegment') }}</th>
            <th class="px-3 py-2.5">{{ t('vlsm.colDemand') }}</th>
            <th class="px-3 py-2.5">{{ t('vlsm.colCidr') }}</th>
            <th class="px-3 py-2.5">{{ t('vlsm.colMask') }}</th>
            <th class="px-3 py-2.5">{{ t('vlsm.colRange') }}</th>
            <th class="px-3 py-2.5">{{ t('vlsm.colGwBroadcast') }}</th>
            <th class="px-3 py-2.5">{{ t('vlsm.colHeadroom') }}</th>
            <th class="px-4 py-2.5 text-right">{{ t('vlsm.colStatus') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
          <tr
            v-for="row in allocations"
            :key="row.id"
            class="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition-colors"
          >
            <td class="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
              <div>{{ row.name }}</div>
              <div class="text-[11px] text-zinc-500 font-normal">
                DHCP: <span class="font-mono">{{ row.dhcpPoolRange }}</span>
              </div>
            </td>
            <td class="px-3 py-3 font-mono tabular-nums text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
              <div>{{ t('vlsm.hostsUnit', { count: row.grownHosts }) }}</div>
              <div class="text-[11px] text-zinc-500">
                {{ row.requiredHosts }} + {{ row.growthPercent }}% • {{ row.reservedIps }} {{ t('vlsm.rsvShort') }}
              </div>
            </td>
            <td class="px-3 py-3 font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
              {{ row.cidr }}
            </td>
            <td class="px-3 py-3 font-mono tabular-nums text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
              {{ row.subnetMask }}
            </td>
            <td class="px-3 py-3 font-mono tabular-nums text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
              {{ row.firstUsableIp }} – {{ row.lastUsableIp }}
            </td>
            <td class="px-3 py-3 font-mono tabular-nums whitespace-nowrap">
              <div class="text-zinc-800 dark:text-zinc-200">GW: {{ row.gatewaySuggestion }}</div>
              <div class="text-[11px] text-zinc-500">BC: {{ row.broadcastIp }}</div>
            </td>
            <td class="px-3 py-3 font-mono tabular-nums whitespace-nowrap">
              <div class="text-zinc-800 dark:text-zinc-200">{{ t('vlsm.usableUnit', { count: row.usableHosts }) }}</div>
              <div class="text-[11px] text-zinc-500">{{ t('vlsm.percentUsed', { pct: row.utilizationPct }) }}</div>
            </td>
            <td class="px-4 py-3 text-right whitespace-nowrap">
              <StatusBadge :variant="badgeVariant(row.status)" :label="row.statusReason" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
