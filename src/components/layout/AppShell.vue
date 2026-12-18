<script setup>
import { Activity } from 'lucide-vue-next'
import ThemeToggle from './ThemeToggle.vue'
import LanguageToggle from './LanguageToggle.vue'
import NavSidebar from './NavSidebar.vue'
import StatusBadge from './StatusBadge.vue'
import { useI18n } from '../../composables/useI18n'

defineProps({
  activeTab: {
    type: String,
    required: true,
  },
  vlsmStatus: {
    type: String,
    default: 'valid',
  },
  poeStatus: {
    type: String,
    default: 'healthy',
  },
  solvedCount: {
    type: Number,
    default: 0,
  },
  totalTickets: {
    type: Number,
    default: 5,
  },
  devopsCompletedCount: {
    type: Number,
    default: 0,
  },
  totalDevopsLabs: {
    type: Number,
    default: 4,
  },
})

const emit = defineEmits(['select'])
const { t } = useI18n()
</script>

<template>
  <div class="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
    <!-- Compact Top Header -->
    <header class="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md">
      <div class="mx-auto flex h-14 max-w-[1600px] items-center justify-between px-4 sm:px-6">
        <div class="flex items-center gap-3 min-w-0">
          <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900">
            <Activity class="h-4 w-4 text-emerald-500" />
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-sm font-semibold tracking-tight">{{ t('app.name') }}</span>
              <span class="hidden sm:inline-block rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
                {{ t('app.badge') }}
              </span>
            </div>
            <p class="hidden md:block text-[11px] text-zinc-500 truncate">
              {{ t('app.subtitle') }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <StatusBadge variant="emerald" :label="t('app.offlineReady')" class="hidden md:inline-flex" />
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>

    <!-- Main Workspace Shell -->
    <div class="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:flex-row">
      <NavSidebar
        :active-tab="activeTab"
        :vlsm-status="vlsmStatus"
        :poe-status="poeStatus"
        :solved-count="solvedCount"
        :total-tickets="totalTickets"
        :devops-completed-count="devopsCompletedCount"
        :total-devops-labs="totalDevopsLabs"
        @select="emit('select', $event)"
      />

      <main class="flex-1 min-w-0 p-4 sm:p-6">
        <slot />
      </main>
    </div>
  </div>
</template>
