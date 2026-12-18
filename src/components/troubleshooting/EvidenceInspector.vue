<script setup>
import { Terminal, Lightbulb, Eye, ChevronRight } from 'lucide-vue-next'
import { useI18n } from '../../composables/useI18n'

defineProps({
  ticket: {
    type: Object,
    required: true,
  },
  revealedSteps: {
    type: Array,
    required: true,
  },
  showHint: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['reveal-step', 'reveal-all', 'toggle-hint'])
const { t } = useI18n()
</script>

<template>
  <div class="space-y-4">
    <!-- Ticket Context & Topology -->
    <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div class="flex items-center gap-2 text-xs font-mono text-zinc-500">
            <span>{{ ticket.code }}</span>
            <span>•</span>
            <span>{{ t('troubleshoot.reportedBy', { name: ticket.reportedBy }) }}</span>
          </div>
          <h2 class="mt-1 text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {{ ticket.title }}
          </h2>
        </div>

        <button
          type="button"
          @click="emit('toggle-hint')"
          class="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
        >
          <Lightbulb class="h-3.5 w-3.5" />
          {{ showHint ? t('troubleshoot.hideHint') : t('troubleshoot.revealHint') }}
        </button>
      </div>

      <blockquote class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs italic text-zinc-700 dark:text-zinc-300">
        {{ ticket.userSymptom }}
      </blockquote>

      <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
          {{ t('troubleshoot.topologySummary') }}
        </div>
        <div class="font-mono text-xs text-zinc-800 dark:text-zinc-200 break-words">
          {{ ticket.topologySummary }}
        </div>
      </div>

      <div
        v-if="showHint"
        class="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200"
      >
        <strong class="font-semibold">{{ t('troubleshoot.coachHint') }}</strong> {{ ticket.hint }}
      </div>
    </section>

    <!-- Diagnostic Evidence Step-by-Step -->
    <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            {{
              t('troubleshoot.diagnosticEvidence', {
                revealed: revealedSteps.length,
                total: ticket.evidenceSteps.length,
              })
            }}
          </h3>
          <p class="text-xs text-zinc-500 mt-0.5">
            {{ t('troubleshoot.diagnosticHint') }}
          </p>
        </div>

        <button
          v-if="revealedSteps.length < ticket.evidenceSteps.length"
          type="button"
          @click="emit('reveal-all')"
          class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
        >
          <Eye class="h-3.5 w-3.5" />
          {{ t('troubleshoot.inspectAll') }}
        </button>
      </div>

      <div class="space-y-2.5">
        <div
          v-for="step in ticket.evidenceSteps"
          :key="step.id"
          class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/70 overflow-hidden"
        >
          <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
                  {{ step.layerLabel }}
                </span>
                <code class="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {{ step.commandOrCheck }}
                </code>
              </div>
              <p class="mt-1 text-xs text-zinc-500">{{ step.summary }}</p>
            </div>

            <button
              v-if="!revealedSteps.includes(step.id)"
              type="button"
              @click="emit('reveal-step', step.id)"
              class="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
            >
              <Terminal class="h-3 w-3" />
              {{ t('troubleshoot.runCheck') }}
              <ChevronRight class="h-3 w-3" />
            </button>
          </div>

          <div
            v-if="revealedSteps.includes(step.id)"
            class="border-t border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3 font-mono text-[11px] leading-relaxed text-zinc-200 overflow-x-auto"
          >
            <pre class="whitespace-pre">{{ step.output }}</pre>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
