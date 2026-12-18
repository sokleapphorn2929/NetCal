<script setup>
import { ref, computed, defineAsyncComponent } from 'vue'
import { Copy, Check, Download, RotateCcw, AlertTriangle, Box } from 'lucide-vue-next'
import { useClipboardExport } from '../../composables/useClipboardExport'
import { useI18n } from '../../composables/useI18n'
import { buildVlsm3DScene } from '../../composables/useNetwork3DData'
import SubnetSegmentForm from './SubnetSegmentForm.vue'
import SubnetAllocationTable from './SubnetAllocationTable.vue'
import AddressSpaceBar from './AddressSpaceBar.vue'

const NetworkScene3D = defineAsyncComponent(() => import('../three/NetworkScene3D.vue'))

const props = defineProps({
  vlsm: {
    type: Object,
    required: true,
  },
})

const { copiedKey, copyText, downloadFile } = useClipboardExport()
const { t, locale } = useI18n()
const show3d = ref(true)

const scene3dData = computed(() =>
  buildVlsm3DScene(props.vlsm.plan.value, props.vlsm.baseCidr.value, t, locale.value)
)
</script>

<template>
  <div class="space-y-4">
    <!-- Header & Quick Actions -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-lg font-semibold tracking-tight">{{ t('vlsm.title') }}</h1>
        <p class="text-xs text-zinc-500">
          {{ t('vlsm.subtitle') }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          v-for="preset in vlsm.presets"
          :key="preset.id"
          type="button"
          @click="vlsm.applyPreset(preset.id)"
          class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          {{ t(`vlsm.presets.${preset.id}`) }}
        </button>

        <button
          type="button"
          @click="copyText(vlsm.toMarkdown(), 'vlsm-md')"
          class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <Check v-if="copiedKey === 'vlsm-md'" class="h-3.5 w-3.5 text-emerald-500" />
          <Copy v-else class="h-3.5 w-3.5" />
          {{ copiedKey === 'vlsm-md' ? t('common.copiedMd') : t('common.copySummary') }}
        </button>

        <button
          type="button"
          @click="downloadFile(vlsm.toJson(), 'vlsm-plan.json', 'application/json')"
          class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <Download class="h-3.5 w-3.5" />
          {{ t('common.json') }}
        </button>

        <button
          type="button"
          @click="show3d = !show3d"
          class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
          :class="
            show3d
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          "
        >
          <Box class="h-3.5 w-3.5" />
          {{ show3d ? t('scene3d.hide3d') : t('scene3d.show3d') }}
        </button>

        <button
          type="button"
          @click="vlsm.reset()"
          class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          {{ t('common.reset') }}
        </button>
      </div>
    </div>

    <!-- Bento Top Row: Base CIDR Input + KPI Cards -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div class="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <label class="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
          {{ t('vlsm.baseCidrLabel') }}
        </label>
        <input
          v-model="vlsm.baseCidr.value"
          type="text"
          placeholder="10.20.0.0/16"
          class="w-full rounded-lg border px-3 py-2 font-mono text-sm tabular-nums bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none"
          :class="
            !vlsm.plan.value.base.valid
              ? 'border-rose-500 focus:border-rose-500'
              : 'border-zinc-300 dark:border-zinc-700 focus:border-emerald-500'
          "
        />

        <p
          v-if="!vlsm.plan.value.base.valid"
          class="mt-2 flex items-center gap-1.5 text-xs text-rose-500"
        >
          <AlertTriangle class="h-3.5 w-3.5 shrink-0" />
          {{ vlsm.plan.value.base.error }}
        </p>
        <p
          v-else-if="vlsm.plan.value.base.warning"
          class="mt-2 flex items-center gap-1.5 text-xs text-amber-500"
        >
          <AlertTriangle class="h-3.5 w-3.5 shrink-0" />
          {{ vlsm.plan.value.base.warning }}
        </p>
        <div
          v-else
          class="mt-2.5 grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums text-zinc-500"
        >
          <div>{{ t('vlsm.netPrefix') }}: <span class="text-zinc-800 dark:text-zinc-200">{{ vlsm.plan.value.base.networkIp }}</span></div>
          <div>{{ t('vlsm.maskPrefix') }}: <span class="text-zinc-800 dark:text-zinc-200">{{ vlsm.plan.value.base.subnetMask }}</span></div>
        </div>
      </div>

      <div class="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5">
          <div class="text-[11px] font-medium text-zinc-500">{{ t('vlsm.totalPool') }}</div>
          <div class="mt-1 font-mono text-lg font-semibold tabular-nums">
            {{ vlsm.plan.value.summary.totalBaseAddresses.toLocaleString() }}
          </div>
          <div class="text-[11px] text-zinc-500">{{ t('vlsm.ipv4Addresses') }}</div>
        </div>

        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5">
          <div class="text-[11px] font-medium text-zinc-500">{{ t('vlsm.allocated') }}</div>
          <div class="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-500">
            {{ vlsm.plan.value.summary.allocatedAddresses.toLocaleString() }}
          </div>
          <div class="text-[11px] text-zinc-500 font-mono tabular-nums">
            {{ t('vlsm.percentUsed', { pct: vlsm.plan.value.summary.utilizationPercent }) }}
          </div>
        </div>

        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5">
          <div class="text-[11px] font-medium text-zinc-500">{{ t('vlsm.remaining') }}</div>
          <div class="mt-1 font-mono text-lg font-semibold tabular-nums">
            {{ vlsm.plan.value.summary.remainingAddresses.toLocaleString() }}
          </div>
          <div class="text-[11px] text-zinc-500">{{ t('vlsm.freeAddresses') }}</div>
        </div>

        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5">
          <div class="text-[11px] font-medium text-zinc-500">{{ t('vlsm.validation') }}</div>
          <div
            class="mt-1 font-mono text-lg font-semibold tabular-nums"
            :class="{
              'text-emerald-500': vlsm.plan.value.summary.overallStatus === 'valid',
              'text-amber-500': vlsm.plan.value.summary.overallStatus === 'tight',
              'text-rose-500': vlsm.plan.value.summary.overallStatus === 'error',
            }"
          >
            {{
              vlsm.plan.value.summary.errorCount > 0
                ? t('vlsm.errCount', { count: vlsm.plan.value.summary.errorCount })
                : vlsm.plan.value.summary.tightCount > 0
                  ? t('vlsm.tightCount', { count: vlsm.plan.value.summary.tightCount })
                  : t('vlsm.pass')
            }}
          </div>
          <div class="text-[11px] text-zinc-500">{{ t('vlsm.zeroOverlaps') }}</div>
        </div>
      </div>
    </div>

    <!-- Address Space Bar -->
    <AddressSpaceBar :plan="vlsm.plan.value" />

    <!-- 3D Topology Map for Visual Learners -->
    <NetworkScene3D
      v-if="show3d"
      :title="t('scene3d.titleVlsm')"
      :subtitle="t('scene3d.subtitleVlsm')"
      :scene-data="scene3dData"
    />

    <!-- Segments Input + Allocation Table -->
    <SubnetSegmentForm
      :segments="vlsm.segments.value"
      @add="vlsm.addSegment()"
      @remove="vlsm.removeSegment($event)"
    />

    <SubnetAllocationTable :allocations="vlsm.plan.value.allocations" />
  </div>
</template>
