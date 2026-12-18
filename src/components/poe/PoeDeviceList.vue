<script setup>
import { Plus, Trash2 } from 'lucide-vue-next'
import { useI18n } from '../../composables/useI18n'

defineProps({
  devices: {
    type: Array,
    required: true,
  },
  summaryRows: {
    type: Array,
    required: true,
  },
  catalog: {
    type: Array,
    required: true,
  },
})

const emit = defineEmits(['add', 'remove'])
const { t } = useI18n()
</script>

<template>
  <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          {{ t('poe.devicesTitle') }}
        </h3>
        <p class="text-xs text-zinc-500 mt-0.5">
          {{ t('poe.devicesHint') }}
        </p>
      </div>
      <button
        type="button"
        @click="emit('add', null)"
        class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors cursor-pointer shrink-0"
      >
        <Plus class="h-3.5 w-3.5 text-emerald-500" />
        {{ t('poe.addEndpoint') }}
      </button>
    </div>

    <!-- Quick Catalog Pills -->
    <div class="flex flex-wrap items-center gap-1.5">
      <span class="text-[11px] font-medium text-zinc-500 mr-1">{{ t('poe.quickAdd') }}</span>
      <button
        v-for="item in catalog"
        :key="item.id"
        type="button"
        @click="emit('add', item)"
        class="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-1 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
      >
        <Plus class="h-3 w-3" />
        {{ t(`poe.catalog.${item.id}`) }}
        <span class="font-mono text-zinc-400">({{ item.watts }}W)</span>
      </button>
    </div>

    <!-- Device Rows -->
    <div class="space-y-2.5">
      <div
        v-for="(dev, idx) in devices"
        :key="dev.id"
        class="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-end rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 p-3"
      >
        <div class="lg:col-span-4">
          <label class="block text-[11px] font-medium text-zinc-500 mb-1">{{ t('poe.endpointLabel') }}</label>
          <input
            v-model="dev.name"
            type="text"
            class="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div class="grid grid-cols-3 lg:col-span-5 gap-2">
          <div>
            <label class="block text-[11px] font-medium text-zinc-500 mb-1">{{ t('poe.wattsPerPort') }}</label>
            <input
              v-model.number="dev.watts"
              type="number"
              min="0.5"
              step="0.5"
              class="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1.5 font-mono text-xs tabular-nums text-zinc-900 dark:text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label class="block text-[11px] font-medium text-zinc-500 mb-1">{{ t('poe.quantity') }}</label>
            <input
              v-model.number="dev.quantity"
              type="number"
              min="1"
              class="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1.5 font-mono text-xs tabular-nums text-zinc-900 dark:text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label class="block text-[11px] font-medium text-zinc-500 mb-1">{{ t('poe.surgePct') }}</label>
            <input
              v-model.number="dev.surgePercent"
              type="number"
              min="0"
              max="100"
              class="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1.5 font-mono text-xs tabular-nums text-zinc-900 dark:text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div class="lg:col-span-2 flex items-center justify-between lg:justify-end gap-3 font-mono text-xs tabular-nums">
          <div class="text-right">
            <div class="text-zinc-900 dark:text-zinc-100 font-semibold">
              {{ summaryRows[idx]?.steadyWatts ?? 0 }}W
            </div>
            <div class="text-[11px] text-zinc-500">
              {{ t('poe.peakPrefix') }} {{ summaryRows[idx]?.peakWatts ?? 0 }}W
            </div>
          </div>
        </div>

        <div class="lg:col-span-1 flex justify-end">
          <button
            type="button"
            :disabled="devices.length <= 1"
            @click="emit('remove', dev.id)"
            :title="t('poe.removeEndpoint')"
            class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Trash2 class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
