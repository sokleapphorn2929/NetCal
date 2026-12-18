<script setup>
import { Plus, Trash2 } from 'lucide-vue-next'
import { useI18n } from '../../composables/useI18n'

defineProps({
  segments: {
    type: Array,
    required: true,
  },
})

const emit = defineEmits(['add', 'remove'])
const { t } = useI18n()
</script>

<template>
  <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
    <div class="flex items-center justify-between gap-2 mb-3">
      <div>
        <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          {{ t('vlsm.segmentsTitle') }}
        </h3>
        <p class="text-xs text-zinc-500 mt-0.5">
          {{ t('vlsm.segmentsHint') }}
        </p>
      </div>
      <button
        type="button"
        @click="emit('add')"
        class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors cursor-pointer shrink-0"
      >
        <Plus class="h-3.5 w-3.5 text-emerald-500" />
        {{ t('vlsm.addSegment') }}
      </button>
    </div>

    <div class="space-y-2.5">
      <div
        v-for="seg in segments"
        :key="seg.id"
        class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 p-3"
      >
        <div class="sm:col-span-4">
          <label class="block text-[11px] font-medium text-zinc-500 mb-1">{{ t('vlsm.segmentName') }}</label>
          <input
            v-model="seg.name"
            type="text"
            :placeholder="t('vlsm.segmentPlaceholder')"
            class="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div class="grid grid-cols-3 sm:col-span-7 gap-2">
          <div>
            <label class="block text-[11px] font-medium text-zinc-500 mb-1">{{ t('vlsm.hosts') }}</label>
            <input
              v-model.number="seg.requiredHosts"
              type="number"
              min="1"
              class="w-full rounded-md border px-2 py-1.5 font-mono text-xs tabular-nums bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none"
              :class="
                !seg.requiredHosts || seg.requiredHosts < 1
                  ? 'border-rose-500 focus:border-rose-500'
                  : 'border-zinc-300 dark:border-zinc-700 focus:border-emerald-500'
              "
            />
          </div>

          <div>
            <label class="block text-[11px] font-medium text-zinc-500 mb-1">{{ t('vlsm.growthPct') }}</label>
            <input
              v-model.number="seg.growthPercent"
              type="number"
              min="0"
              max="500"
              class="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1.5 font-mono text-xs tabular-nums text-zinc-900 dark:text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-[11px] font-medium text-zinc-500 mb-1">{{ t('vlsm.reserved') }}</label>
            <input
              v-model.number="seg.reservedIps"
              type="number"
              min="0"
              class="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1.5 font-mono text-xs tabular-nums text-zinc-900 dark:text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div class="sm:col-span-1 flex justify-end">
          <button
            type="button"
            :disabled="segments.length <= 1"
            @click="emit('remove', seg.id)"
            :title="t('vlsm.removeSegment')"
            class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Trash2 class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
