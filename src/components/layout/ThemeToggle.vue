<script setup>
import { Sun, Moon } from 'lucide-vue-next'
import { useTheme } from '../../composables/useTheme'
import { useI18n } from '../../composables/useI18n'

const { isDark, toggleTheme } = useTheme()
const { t } = useI18n()
</script>

<template>
  <button
    type="button"
    @click="toggleTheme"
    :title="isDark ? t('app.switchToLight') : t('app.switchToDark')"
    class="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
  >
    <Sun v-if="isDark" class="h-3.5 w-3.5 text-amber-400" />
    <Moon v-else class="h-3.5 w-3.5 text-zinc-600" />
    <span class="hidden sm:inline">{{ isDark ? t('app.themeDark') : t('app.themeLight') }}</span>
  </button>
</template>
