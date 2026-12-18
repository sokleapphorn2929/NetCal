<script setup>
import { ref, computed, watch } from 'vue'
import AppShell from './components/layout/AppShell.vue'
import VlsmPlanner from './components/vlsm/VlsmPlanner.vue'
import PoeCalculator from './components/poe/PoeCalculator.vue'
import TroubleshootWorkspace from './components/troubleshooting/TroubleshootWorkspace.vue'
import DevOpsWorkspace from './components/devops/DevOpsWorkspace.vue'
import { useVlsmCalculator } from './composables/useVlsmCalculator'
import { usePoeCalculator } from './composables/usePoeCalculator'
import { useI18n } from './composables/useI18n'
import { getTroubleshootingScenarios } from './data/troubleshootingScenarios'
import { getDevopsScenarios } from './data/devopsScenarios'

const TAB_STORAGE_KEY = 'netcal:active-tab'
const SOLVED_STORAGE_KEY = 'netcal:solved-tickets'
const DEVOPS_STORAGE_KEY = 'netcal:completed-devops-labs'

const activeTab = ref(
  (typeof localStorage !== 'undefined' && localStorage.getItem(TAB_STORAGE_KEY)) || 'vlsm'
)

const solvedTicketIds = ref(loadIds(SOLVED_STORAGE_KEY))
const completedDevopsIds = ref(loadIds(DEVOPS_STORAGE_KEY))

function loadIds(key) {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

watch(activeTab, (tab) => {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(TAB_STORAGE_KEY, tab)
  }
})

watch(
  solvedTicketIds,
  (ids) => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SOLVED_STORAGE_KEY, JSON.stringify(ids))
    }
  },
  { deep: true }
)

watch(
  completedDevopsIds,
  (ids) => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DEVOPS_STORAGE_KEY, JSON.stringify(ids))
    }
  },
  { deep: true }
)

const { locale } = useI18n()
const vlsm = useVlsmCalculator()
const poe = usePoeCalculator()
const scenarios = computed(() => getTroubleshootingScenarios(locale.value))
const devopsLabs = computed(() => getDevopsScenarios(locale.value))

function markSolved(ticketId) {
  if (!solvedTicketIds.value.includes(ticketId)) {
    solvedTicketIds.value = [...solvedTicketIds.value, ticketId]
  }
}

function resetTroubleshootingProgress() {
  solvedTicketIds.value = []
}

function markDevopsCompleted(labId) {
  if (!completedDevopsIds.value.includes(labId)) {
    completedDevopsIds.value = [...completedDevopsIds.value, labId]
  }
}

function resetDevopsProgress() {
  completedDevopsIds.value = []
}
</script>

<template>
  <AppShell
    :active-tab="activeTab"
    :vlsm-status="vlsm.plan.value.summary.overallStatus"
    :poe-status="poe.summary.value.status"
    :solved-count="solvedTicketIds.length"
    :total-tickets="scenarios.length"
    :devops-completed-count="completedDevopsIds.length"
    :total-devops-labs="devopsLabs.length"
    @select="activeTab = $event"
  >
    <VlsmPlanner v-if="activeTab === 'vlsm'" :vlsm="vlsm" />
    <PoeCalculator v-else-if="activeTab === 'poe'" :poe="poe" />
    <TroubleshootWorkspace
      v-else-if="activeTab === 'troubleshoot'"
      :scenarios="scenarios"
      :solved-ids="solvedTicketIds"
      @mark-solved="markSolved"
      @reset-progress="resetTroubleshootingProgress"
    />
    <DevOpsWorkspace
      v-else
      :labs="devopsLabs"
      :completed-ids="completedDevopsIds"
      @mark-completed="markDevopsCompleted"
      @reset-progress="resetDevopsProgress"
    />
  </AppShell>
</template>
