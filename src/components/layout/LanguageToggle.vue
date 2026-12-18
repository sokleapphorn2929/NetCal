<script setup>
import { Languages } from 'lucide-vue-next'
import { useI18n } from '../../composables/useI18n'

const { locale, setLocale } = useI18n()
</script>

<template>
  <div
    class="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5"
    role="group"
    aria-label="Language switcher"
  >
    <Languages class="h-3.5 w-3.5 text-zinc-500 ml-1.5 mr-1 hidden sm:inline" />
    <button
      type="button"
      @click="setLocale('en')"
      class="rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer"
      :class="
        locale === 'en'
          ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
      "
    >
      EN
    </button>
    <button
      type="button"
      @click="setLocale('km')"
      class="rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer"
      :class="
        locale === 'km'
          ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
      "
    >
      ខ្មែរ
    </button>
  </div>
</template>
