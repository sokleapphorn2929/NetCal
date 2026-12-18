<script setup>
import { ref, watch } from 'vue'
import { Terminal, Lightbulb, FileCode2, Play, Trash2 } from 'lucide-vue-next'
import { useI18n } from '../../composables/useI18n'

const props = defineProps({
  lab: {
    type: Object,
    required: true,
  },
  showHint: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['toggle-hint'])
const { t } = useI18n()

const commandInput = ref('')
const historyMap = ref({})

function getHistory() {
  return historyMap.value[props.lab.id] || []
}

function appendEntry(cmdText, outputText, isError = false) {
  const prev = getHistory()
  historyMap.value = {
    ...historyMap.value,
    [props.lab.id]: [...prev, { cmd: cmdText, output: outputText, isError }],
  }
}

function runCommand(rawCmd) {
  const trimmed = (rawCmd || '').trim()
  if (!trimmed) return

  const normalized = trimmed.toLowerCase()
  if (normalized === 'clear' || normalized === 'cls') {
    historyMap.value = { ...historyMap.value, [props.lab.id]: [] }
    commandInput.value = ''
    return
  }

  if (normalized === 'help' || normalized === '?') {
    const lines = [
      t('devops.helpHeader'),
      ...props.lab.commands.map((c) => `  ${c.cmd}  —  ${c.description}`),
      '  clear  —  Clear terminal output',
    ]
    appendEntry(trimmed, lines.join('\n'), false)
    commandInput.value = ''
    return
  }

  const match = props.lab.commands.find(
    (c) =>
      c.cmd.toLowerCase() === normalized ||
      (c.aliases || []).some((a) => a.toLowerCase() === normalized)
  )

  if (match) {
    appendEntry(trimmed, match.output, false)
  } else {
    appendEntry(trimmed, t('devops.unknownCmd'), true)
  }
  commandInput.value = ''
}

function clearTerminal() {
  historyMap.value = { ...historyMap.value, [props.lab.id]: [] }
}

watch(
  () => props.lab.id,
  () => {
    commandInput.value = ''
  }
)
</script>

<template>
  <div class="space-y-4">
    <!-- Lab Context, Architecture & Config -->
    <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div class="flex items-center gap-2 text-xs font-mono text-zinc-500">
            <span>{{ lab.code }}</span>
            <span>•</span>
            <span>{{ t('devops.domain') }}: {{ lab.track }}</span>
          </div>
          <h2 class="mt-1 text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {{ lab.title }}
          </h2>
        </div>

        <button
          type="button"
          @click="emit('toggle-hint')"
          class="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
        >
          <Lightbulb class="h-3.5 w-3.5" />
          {{ showHint ? t('devops.hideHint') : t('devops.revealHint') }}
        </button>
      </div>

      <blockquote class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs italic text-zinc-700 dark:text-zinc-300">
        {{ lab.userSymptom }}
      </blockquote>

      <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
          {{ t('devops.architectureSummary') }}
        </div>
        <div class="font-mono text-xs text-zinc-800 dark:text-zinc-200 break-words">
          {{ lab.architectureSummary }}
        </div>
      </div>

      <div
        v-if="showHint"
        class="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200"
      >
        <strong class="font-semibold">{{ t('devops.coachHint') }}</strong> {{ lab.hint }}
      </div>

      <!-- Config / Manifest Snippet -->
      <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div class="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2">
          <div class="flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <FileCode2 class="h-3.5 w-3.5 text-emerald-500" />
            <span>{{ t('devops.configSnippetTitle') }}</span>
          </div>
          <code class="font-mono text-[11px] text-zinc-500">{{ lab.configSnippet.filename }}</code>
        </div>
        <pre class="bg-zinc-950 p-3 font-mono text-[11px] leading-relaxed text-zinc-200 overflow-x-auto">{{ lab.configSnippet.code }}</pre>
      </div>
    </section>

    <!-- Interactive CLI Practice Terminal -->
    <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
            <Terminal class="h-3.5 w-3.5 text-emerald-500" />
            {{ t('devops.cliTitle') }}
          </h3>
          <p class="text-xs text-zinc-500 mt-0.5">
            {{ t('devops.cliHint') }}
          </p>
        </div>

        <button
          v-if="getHistory().length > 0"
          type="button"
          @click="clearTerminal"
          class="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
        >
          <Trash2 class="h-3 w-3" />
          {{ t('devops.clearBtn') }}
        </button>
      </div>

      <!-- Suggested Command Chips -->
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="item in lab.commands"
          :key="item.cmd"
          type="button"
          @click="runCommand(item.cmd)"
          :title="item.description"
          class="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1 font-mono text-[11px] text-zinc-800 dark:text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
        >
          <Play class="h-2.5 w-2.5 text-emerald-500" />
          {{ item.cmd }}
        </button>
      </div>

      <!-- Terminal Output Screen -->
      <div class="rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-[11px] leading-relaxed text-zinc-200 space-y-3 min-h-[150px] max-h-[280px] overflow-y-auto">
        <div v-if="getHistory().length === 0" class="text-zinc-500">
          devops@netcal-lab:~/{{ lab.code.toLowerCase() }}$ # {{ t('devops.cliHint') }}
        </div>

        <div v-for="(entry, idx) in getHistory()" :key="idx" class="space-y-1">
          <div class="text-emerald-400">
            <span class="text-zinc-500">devops@netcal-lab:~$</span> {{ entry.cmd }}
          </div>
          <pre
            class="whitespace-pre-wrap break-words"
            :class="entry.isError ? 'text-amber-400' : 'text-zinc-200'"
          >{{ entry.output }}</pre>
        </div>
      </div>

      <!-- Command Prompt Input -->
      <form @submit.prevent="runCommand(commandInput)" class="flex gap-2">
        <div class="relative flex-1">
          <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-emerald-500">
            $
          </span>
          <input
            v-model="commandInput"
            type="text"
            :placeholder="t('devops.cliPlaceholder')"
            class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 pl-7 pr-3 py-2 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer shrink-0"
        >
          {{ t('devops.runBtn') }}
        </button>
      </form>
    </section>
  </div>
</template>
