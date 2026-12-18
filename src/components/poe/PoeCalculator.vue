<script setup>
import { ref, computed, defineAsyncComponent } from 'vue'
import { Copy, Check, Download, RotateCcw, Box } from 'lucide-vue-next'
import { useClipboardExport } from '../../composables/useClipboardExport'
import { useI18n } from '../../composables/useI18n'
import { buildPoe3DScene } from '../../composables/useNetwork3DData'
import PoeBudgetGauge from './PoeBudgetGauge.vue'
import PoeDeviceList from './PoeDeviceList.vue'

const NetworkScene3D = defineAsyncComponent(() => import('../three/NetworkScene3D.vue'))

const props = defineProps({
  poe: {
    type: Object,
    required: true,
  },
})

const { copiedKey, copyText, downloadFile } = useClipboardExport()
const { t, locale } = useI18n()
const show3d = ref(true)

const scene3dData = computed(() =>
  buildPoe3DScene(
    props.poe.summary.value,
    t(`poe.switchPresets.${props.poe.activeSwitchPreset.value.id}.model`),
    t,
    locale.value
  )
)
</script>

<template>
  <div class="space-y-4">
    <!-- Header & Actions -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-lg font-semibold tracking-tight">{{ t('poe.title') }}</h1>
        <p class="text-xs text-zinc-500">
          {{ t('poe.subtitle') }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          v-for="sc in poe.scenarioPresets"
          :key="sc.id"
          type="button"
          @click="poe.applyScenario(sc.id)"
          class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          {{ t(`poe.scenarios.${sc.id}`) }}
        </button>

        <button
          type="button"
          @click="copyText(poe.toMarkdown(), 'poe-md')"
          class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <Check v-if="copiedKey === 'poe-md'" class="h-3.5 w-3.5 text-emerald-500" />
          <Copy v-else class="h-3.5 w-3.5" />
          {{ copiedKey === 'poe-md' ? t('common.copiedMd') : t('common.copySummary') }}
        </button>

        <button
          type="button"
          @click="downloadFile(poe.toJson(), 'poe-budget.json', 'application/json')"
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
          @click="poe.reset()"
          class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          {{ t('common.reset') }}
        </button>
      </div>
    </div>

    <!-- Switch Preset & KPI Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div class="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3">
        <div class="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          {{ t('poe.presetTitle') }}
        </div>

        <div class="grid grid-cols-5 gap-1.5">
          <button
            v-for="preset in poe.switchPresets"
            :key="preset.id"
            type="button"
            @click="poe.selectSwitchPreset(preset.id)"
            class="rounded-lg border px-1.5 py-2 font-mono text-xs font-semibold transition-colors cursor-pointer truncate"
            :class="
              poe.selectedPresetId.value === preset.id
                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            "
          >
            {{ t(`poe.switchPresets.${preset.id}.label`) }}
          </button>
        </div>

        <div v-if="poe.selectedPresetId.value === 'custom'" class="grid grid-cols-2 gap-2.5 pt-1">
          <div>
            <label class="block text-[11px] font-medium text-zinc-500 mb-1">{{ t('poe.customBudgetLabel') }}</label>
            <input
              v-model.number="poe.customWatts.value"
              type="number"
              min="1"
              class="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label class="block text-[11px] font-medium text-zinc-500 mb-1">{{ t('poe.switchPortsLabel') }}</label>
            <input
              v-model.number="poe.customPorts.value"
              type="number"
              min="1"
              class="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div class="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5">
          <div class="text-[11px] font-medium text-zinc-500">{{ t('poe.switchBudgetCard') }}</div>
          <div class="mt-1 font-mono text-lg font-semibold tabular-nums">
            {{ poe.summary.value.budgetWatts }}W
          </div>
          <div class="text-[11px] text-zinc-500 font-mono tabular-nums">
            {{ t('poe.portsUsage', { used: poe.summary.value.totalPortsUsed, max: poe.summary.value.maxPorts }) }}
          </div>
        </div>

        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5">
          <div class="text-[11px] font-medium text-zinc-500">{{ t('poe.steadyDrawCard') }}</div>
          <div class="mt-1 font-mono text-lg font-semibold tabular-nums">
            {{ poe.summary.value.totalSteadyWatts }}W
          </div>
          <div class="text-[11px] text-zinc-500 font-mono tabular-nums">
            {{ t('poe.ofBudget', { pct: poe.summary.value.steadyUtilizationPct }) }}
          </div>
        </div>

        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5">
          <div class="text-[11px] font-medium text-zinc-500">{{ t('poe.peakSurgeCard') }}</div>
          <div
            class="mt-1 font-mono text-lg font-semibold tabular-nums"
            :class="{
              'text-emerald-500': poe.summary.value.status === 'healthy',
              'text-amber-500': poe.summary.value.status === 'warning',
              'text-rose-500': poe.summary.value.status === 'overload',
            }"
          >
            {{ poe.summary.value.totalPeakWatts }}W
          </div>
          <div class="text-[11px] text-zinc-500 font-mono tabular-nums">
            {{ t('poe.pctPeak', { pct: poe.summary.value.peakUtilizationPct }) }}
          </div>
        </div>

        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5">
          <div class="text-[11px] font-medium text-zinc-500">{{ t('poe.peakHeadroomCard') }}</div>
          <div
            class="mt-1 font-mono text-lg font-semibold tabular-nums"
            :class="poe.summary.value.remainingPeakWatts < 0 ? 'text-rose-500' : 'text-emerald-500'"
          >
            {{ poe.summary.value.remainingPeakWatts }}W
          </div>
          <div class="text-[11px] text-zinc-500">{{ t('poe.remainingMargin') }}</div>
        </div>
      </div>
    </div>

    <PoeBudgetGauge
      :summary="poe.summary.value"
      :switch-model="t(`poe.switchPresets.${poe.activeSwitchPreset.value.id}.model`)"
    />

    <NetworkScene3D
      v-if="show3d"
      :title="t('scene3d.titlePoe')"
      :subtitle="t('scene3d.subtitlePoe')"
      :scene-data="scene3dData"
    />

    <PoeDeviceList
      :devices="poe.devices.value"
      :summary-rows="poe.summary.value.rows"
      :catalog="poe.deviceCatalog"
      @add="poe.addDevice($event)"
      @remove="poe.removeDevice($event)"
    />
  </div>
</template>
