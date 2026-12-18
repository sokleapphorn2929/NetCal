<script setup>
import { computed } from 'vue'
import { Network, Zap, Terminal, Layers, Container } from 'lucide-vue-next'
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

const navItems = computed(() => [
  {
    id: 'vlsm',
    label: t('nav.vlsmTitle'),
    subtitle: t('nav.vlsmSub'),
    icon: Network,
  },
  {
    id: 'poe',
    label: t('nav.poeTitle'),
    subtitle: t('nav.poeSub'),
    icon: Zap,
  },
  {
    id: 'troubleshoot',
    label: t('nav.troubleshootTitle'),
    subtitle: t('nav.troubleshootSub'),
    icon: Terminal,
  },
  {
    id: 'devops',
    label: t('nav.devopsTitle'),
    subtitle: t('nav.devopsSub'),
    icon: Container,
  },
])
</script>

<template>
  <aside
    class="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60"
  >
    <div class="p-3 lg:p-4">
      <div class="mb-2 hidden lg:flex items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        <span>{{ t('nav.workspaces') }}</span>
        <Layers class="h-3.5 w-3.5" />
      </div>

      <nav class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5" aria-label="Main navigation">
        <button
          v-for="item in navItems"
          :key="item.id"
          type="button"
          @click="emit('select', item.id)"
          class="group flex items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-all cursor-pointer"
          :class="
            activeTab === item.id
              ? 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs'
              : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-900/50 hover:text-zinc-900 dark:hover:text-zinc-200'
          "
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <component
              :is="item.icon"
              class="h-4 w-4 shrink-0"
              :class="activeTab === item.id ? 'text-emerald-500' : 'text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300'"
            />
            <div class="min-w-0">
              <div class="text-xs sm:text-sm font-medium truncate">{{ item.label }}</div>
              <div class="hidden lg:block text-[11px] text-zinc-500 truncate">{{ item.subtitle }}</div>
            </div>
          </div>

          <span
            v-if="item.id === 'vlsm'"
            class="hidden sm:inline-block h-2 w-2 rounded-full shrink-0"
            :class="{
              'bg-emerald-500': vlsmStatus === 'valid',
              'bg-amber-500': vlsmStatus === 'tight',
              'bg-rose-500': vlsmStatus === 'error',
            }"
          />
          <span
            v-else-if="item.id === 'poe'"
            class="hidden sm:inline-block h-2 w-2 rounded-full shrink-0"
            :class="{
              'bg-emerald-500': poeStatus === 'healthy',
              'bg-amber-500': poeStatus === 'warning',
              'bg-rose-500': poeStatus === 'overload',
            }"
          />
          <span
            v-else-if="item.id === 'troubleshoot'"
            class="hidden sm:inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] font-medium bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
          >
            {{ solvedCount }}/{{ totalTickets }}
          </span>
          <span
            v-else-if="item.id === 'devops'"
            class="hidden sm:inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] font-medium bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
          >
            {{ devopsCompletedCount }}/{{ totalDevopsLabs }}
          </span>
        </button>
      </nav>

      <div class="mt-6 hidden lg:block rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/50 p-3">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
          {{ t('nav.statelessTitle') }}
        </div>
        <p class="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {{ t('nav.statelessDesc') }}
        </p>
      </div>
    </div>
  </aside>
</template>
