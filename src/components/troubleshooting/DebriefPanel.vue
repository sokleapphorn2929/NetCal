<script setup>
import { computed } from 'vue'
import { CheckCircle2, XCircle, RotateCcw } from 'lucide-vue-next'
import StatusBadge from '../layout/StatusBadge.vue'
import { useI18n } from '../../composables/useI18n'

const props = defineProps({
  ticket: {
    type: Object,
    required: true,
  },
  selectedRootCause: {
    type: String,
    default: '',
  },
  selectedRemediation: {
    type: String,
    default: '',
  },
  submitted: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits([
  'update:selectedRootCause',
  'update:selectedRemediation',
  'submit',
  'retry',
])

const { t } = useI18n()

const isRootCorrect = computed(() => {
  const found = props.ticket.rootCauseOptions.find((o) => o.id === props.selectedRootCause)
  return Boolean(found?.correct)
})

const isRemCorrect = computed(() => {
  const found = props.ticket.remediationOptions.find((o) => o.id === props.selectedRemediation)
  return Boolean(found?.correct)
})

const fullyCorrect = computed(() => props.submitted && isRootCorrect.value && isRemCorrect.value)
</script>

<template>
  <section class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          {{ t('troubleshoot.diagnosisTitle') }}
        </h3>
        <p class="text-xs text-zinc-500 mt-0.5">
          {{ t('troubleshoot.diagnosisHint') }}
        </p>
      </div>

      <StatusBadge
        v-if="submitted"
        :variant="fullyCorrect ? 'emerald' : 'rose'"
        :label="fullyCorrect ? t('troubleshoot.resolvedCorrectly') : t('troubleshoot.needsReview')"
      />
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <!-- Root Cause Selection -->
      <div class="space-y-2">
        <div class="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
          {{ t('troubleshoot.rootCausePrompt') }}
        </div>
        <label
          v-for="opt in ticket.rootCauseOptions"
          :key="opt.id"
          class="flex items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors cursor-pointer"
          :class="
            submitted
              ? opt.correct
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                : selectedRootCause === opt.id
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-900 dark:text-rose-200'
                  : 'border-zinc-200 dark:border-zinc-800 opacity-60'
              : selectedRootCause === opt.id
                ? 'border-emerald-500 bg-emerald-500/5'
                : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
          "
        >
          <input
            type="radio"
            :name="`rc-${ticket.id}`"
            :value="opt.id"
            :checked="selectedRootCause === opt.id"
            :disabled="submitted"
            @change="emit('update:selectedRootCause', opt.id)"
            class="mt-0.5 accent-emerald-500"
          />
          <span>{{ opt.label }}</span>
        </label>
      </div>

      <!-- Remediation Selection -->
      <div class="space-y-2">
        <div class="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
          {{ t('troubleshoot.remediationPrompt') }}
        </div>
        <label
          v-for="opt in ticket.remediationOptions"
          :key="opt.id"
          class="flex items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors cursor-pointer"
          :class="
            submitted
              ? opt.correct
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                : selectedRemediation === opt.id
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-900 dark:text-rose-200'
                  : 'border-zinc-200 dark:border-zinc-800 opacity-60'
              : selectedRemediation === opt.id
                ? 'border-emerald-500 bg-emerald-500/5'
                : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
          "
        >
          <input
            type="radio"
            :name="`rem-${ticket.id}`"
            :value="opt.id"
            :checked="selectedRemediation === opt.id"
            :disabled="submitted"
            @change="emit('update:selectedRemediation', opt.id)"
            class="mt-0.5 accent-emerald-500"
          />
          <span>{{ opt.label }}</span>
        </label>
      </div>
    </div>

    <div class="flex items-center justify-end gap-2">
      <button
        v-if="submitted"
        type="button"
        @click="emit('retry')"
        class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
      >
        <RotateCcw class="h-3.5 w-3.5" />
        {{ t('troubleshoot.tryAgain') }}
      </button>

      <button
        v-else
        type="button"
        :disabled="!selectedRootCause || !selectedRemediation"
        @click="emit('submit')"
        class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
      >
        {{ t('troubleshoot.submitDiagnosis') }}
      </button>
    </div>

    <!-- Instant Debrief -->
    <div
      v-if="submitted"
      class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 space-y-3"
    >
      <div class="flex items-center gap-2">
        <CheckCircle2 v-if="fullyCorrect" class="h-4 w-4 text-emerald-500" />
        <XCircle v-else class="h-4 w-4 text-rose-500" />
        <span class="text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-200">
          {{ t('troubleshoot.debriefHeading', { layer: ticket.osiLayer }) }}
        </span>
      </div>

      <p class="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
        <strong>{{ t('troubleshoot.keyTakeaway') }}</strong> {{ ticket.debrief.takeaway }}
      </p>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
          <div class="font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5">{{ t('troubleshoot.systematicOrder') }}</div>
          <ul class="space-y-1 text-zinc-600 dark:text-zinc-400 list-disc pl-4">
            <li v-for="(item, i) in ticket.debrief.systematicOrder" :key="i">{{ item }}</li>
          </ul>
        </div>

        <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
          <div class="font-semibold text-emerald-600 dark:text-emerald-400 mb-1.5">{{ t('troubleshoot.keyClues') }}</div>
          <ul class="space-y-1 text-zinc-600 dark:text-zinc-400 list-disc pl-4">
            <li v-for="(item, i) in ticket.debrief.keyClues" :key="i">{{ item }}</li>
          </ul>
        </div>

        <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
          <div class="font-semibold text-amber-600 dark:text-amber-400 mb-1.5">{{ t('troubleshoot.commonPitfalls') }}</div>
          <ul class="space-y-1 text-zinc-600 dark:text-zinc-400 list-disc pl-4">
            <li v-for="(item, i) in ticket.debrief.commonPitfalls" :key="i">{{ item }}</li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>
