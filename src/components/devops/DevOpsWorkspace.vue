<script setup>
import { ref, computed, watch, defineAsyncComponent } from 'vue'
import { RotateCcw, Box } from 'lucide-vue-next'
import { useI18n } from '../../composables/useI18n'
import { buildDevops3DScene } from '../../composables/useNetwork3DData'
import DevOpsLabList from './DevOpsLabList.vue'
import DevOpsTerminalSim from './DevOpsTerminalSim.vue'
import DevOpsDebriefPanel from './DevOpsDebriefPanel.vue'

const NetworkScene3D = defineAsyncComponent(() => import('../three/NetworkScene3D.vue'))

const props = defineProps({
  labs: {
    type: Array,
    required: true,
  },
  completedIds: {
    type: Array,
    required: true,
  },
})

const emit = defineEmits(['mark-completed', 'reset-progress'])
const { t, locale } = useI18n()

const selectedId = ref(props.labs[0]?.id || '')
const hintMap = ref({})
const rootCauseMap = ref({})
const remediationMap = ref({})
const submittedMap = ref({})
const show3d = ref(true)
const previewFixed = ref(false)

const activeLab = computed(
  () => props.labs.find((l) => l.id === selectedId.value) || props.labs[0]
)

const isCurrentCompleted = computed(() => props.completedIds.includes(selectedId.value))
const showHint = computed(() => Boolean(hintMap.value[selectedId.value]))

const scene3dData = computed(() =>
  buildDevops3DScene(selectedId.value, previewFixed.value, t, locale.value)
)

function selectLab(id) {
  selectedId.value = id
  previewFixed.value = props.completedIds.includes(id)
}

function toggleHint() {
  hintMap.value = {
    ...hintMap.value,
    [selectedId.value]: !hintMap.value[selectedId.value],
  }
}

function submitDiagnosis() {
  const id = selectedId.value
  submittedMap.value = { ...submittedMap.value, [id]: true }
  const rc = activeLab.value.rootCauseOptions.find((o) => o.id === rootCauseMap.value[id])
  const rem = activeLab.value.remediationOptions.find((o) => o.id === remediationMap.value[id])
  if (rc?.correct && rem?.correct) {
    previewFixed.value = true
    emit('mark-completed', id)
  }
}

function retryLab() {
  const id = selectedId.value
  previewFixed.value = false
  submittedMap.value = { ...submittedMap.value, [id]: false }
  rootCauseMap.value = { ...rootCauseMap.value, [id]: '' }
  remediationMap.value = { ...remediationMap.value, [id]: '' }
}

function resetAll() {
  hintMap.value = {}
  rootCauseMap.value = {}
  remediationMap.value = {}
  submittedMap.value = {}
  previewFixed.value = false
  emit('reset-progress')
}

watch(
  () => props.labs,
  (list) => {
    if (list.length > 0 && !list.some((l) => l.id === selectedId.value)) {
      selectedId.value = list[0].id
    }
  }
)
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-lg font-semibold tracking-tight">{{ t('devops.title') }}</h1>
        <p class="text-xs text-zinc-500">
          {{ t('devops.subtitle') }}
        </p>
      </div>

      <div class="flex items-center gap-2">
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

        <span class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 font-mono text-xs tabular-nums">
          {{ t('devops.completed') }} <strong>{{ completedIds.length }}</strong> / {{ labs.length }}
        </span>

        <button
          type="button"
          @click="resetAll"
          class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          {{ t('devops.resetLab') }}
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      <div class="xl:col-span-4">
        <DevOpsLabList
          :labs="labs"
          :selected-id="selectedId"
          :completed-ids="completedIds"
          @select="selectLab"
        />
      </div>

      <div class="xl:col-span-8 space-y-4">
        <NetworkScene3D
          v-if="show3d"
          :title="t('devops.title3d')"
          :subtitle="t('devops.subtitle3d')"
          :scene-data="scene3dData"
          :allow-fixed-preview="Boolean(submittedMap[selectedId]) || isCurrentCompleted"
          v-model:preview-fixed="previewFixed"
        />

        <DevOpsTerminalSim
          :lab="activeLab"
          :show-hint="showHint"
          @toggle-hint="toggleHint"
        />

        <DevOpsDebriefPanel
          :lab="activeLab"
          :selected-root-cause="rootCauseMap[selectedId] || ''"
          :selected-remediation="remediationMap[selectedId] || ''"
          :submitted="Boolean(submittedMap[selectedId])"
          @update:selected-root-cause="rootCauseMap = { ...rootCauseMap, [selectedId]: $event }"
          @update:selected-remediation="remediationMap = { ...remediationMap, [selectedId]: $event }"
          @submit="submitDiagnosis"
          @retry="retryLab"
        />
      </div>
    </div>
  </div>
</template>
