import { ref, computed, watch } from 'vue'
import { SWITCH_PRESETS, DEVICE_CATALOG, POE_SCENARIO_PRESETS } from '../data/poePresets'
import { useI18n, translate } from './useI18n'

const STORAGE_KEY = 'netcal:poe-state'

export function computePoeBudget(budgetWattsRaw, maxPortsRaw, rawDevices, lang = 'en') {
  const budgetWatts = Math.max(0, Number(budgetWattsRaw) || 0)
  const maxPorts = Math.max(1, Math.floor(Number(maxPortsRaw) || 24))

  const rows = (rawDevices || []).map((dev, idx) => {
    const watts = Math.max(0, Number(dev.watts) || 0)
    const quantity = Math.max(0, Math.floor(Number(dev.quantity) || 0))
    const surgePercent = Math.max(0, Number(dev.surgePercent) || 0)
    const steadyWatts = Math.round(watts * quantity * 100) / 100
    const peakWatts = Math.round(steadyWatts * (1 + surgePercent / 100) * 100) / 100

    return {
      id: dev.id || `dev-${idx}`,
      name: (dev.name || `Endpoint ${idx + 1}`).trim(),
      category: dev.category || 'Endpoint',
      watts,
      quantity,
      surgePercent,
      steadyWatts,
      peakWatts,
      invalid: watts <= 0 || quantity <= 0,
    }
  })

  const totalSteadyWatts = Math.round(rows.reduce((sum, r) => sum + r.steadyWatts, 0) * 100) / 100
  const totalPeakWatts = Math.round(rows.reduce((sum, r) => sum + r.peakWatts, 0) * 100) / 100
  const totalPortsUsed = rows.reduce((sum, r) => sum + r.quantity, 0)

  const remainingSteadyWatts = Math.round((budgetWatts - totalSteadyWatts) * 100) / 100
  const remainingPeakWatts = Math.round((budgetWatts - totalPeakWatts) * 100) / 100

  const steadyUtilizationPct = budgetWatts > 0 ? Math.round((totalSteadyWatts / budgetWatts) * 1000) / 10 : 0
  const peakUtilizationPct = budgetWatts > 0 ? Math.round((totalPeakWatts / budgetWatts) * 1000) / 10 : 0
  const portOverload = totalPortsUsed > maxPorts

  let status = 'healthy'
  let statusLabel = translate(lang, 'poe.statusHealthy')
  const warnings = []

  if (budgetWatts <= 0) {
    status = 'overload'
    statusLabel = translate(lang, 'poe.statusInvalid')
    warnings.push(translate(lang, 'poe.warnBudgetZero'))
  } else if (totalSteadyWatts > budgetWatts) {
    status = 'overload'
    statusLabel = translate(lang, 'poe.statusSteadyOverload')
    warnings.push(
      translate(lang, 'poe.warnSteadyOverload', {
        steady: totalSteadyWatts,
        budget: budgetWatts,
        over: (totalSteadyWatts - budgetWatts).toFixed(1),
      })
    )
  } else if (totalPeakWatts > budgetWatts) {
    status = 'overload'
    statusLabel = translate(lang, 'poe.statusSurgeOverload')
    warnings.push(
      translate(lang, 'poe.warnSurgeOverload', {
        pct: steadyUtilizationPct,
        peak: totalPeakWatts,
        budget: budgetWatts,
        over: (totalPeakWatts - budgetWatts).toFixed(1),
      })
    )
  } else if (peakUtilizationPct >= 80) {
    status = 'warning'
    statusLabel = translate(lang, 'poe.statusNearCapacity')
    warnings.push(translate(lang, 'poe.warnNearCapacity', { pct: peakUtilizationPct }))
  }

  if (portOverload) {
    warnings.push(translate(lang, 'poe.warnPortOverload', { used: totalPortsUsed, max: maxPorts }))
    if (status === 'healthy') {
      status = 'warning'
      statusLabel = translate(lang, 'poe.statusPortLimit')
    }
  }

  return {
    budgetWatts,
    maxPorts,
    rows,
    totalSteadyWatts,
    totalPeakWatts,
    totalPortsUsed,
    remainingSteadyWatts,
    remainingPeakWatts,
    steadyUtilizationPct,
    peakUtilizationPct,
    portOverload,
    status,
    statusLabel,
    warnings,
  }
}

export function usePoeCalculator() {
  const { locale } = useI18n()
  const defaultScenario = POE_SCENARIO_PRESETS[0]

  function loadInitial() {
    if (typeof localStorage === 'undefined') return null
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }

  const saved = loadInitial()
  const selectedPresetId = ref(saved?.selectedPresetId || defaultScenario.switchPresetId)
  const customWatts = ref(saved?.customWatts ?? defaultScenario.customWatts)
  const customPorts = ref(saved?.customPorts ?? 24)
  const devices = ref(
    Array.isArray(saved?.devices) && saved.devices.length > 0
      ? saved.devices
      : defaultScenario.devices.map((d) => ({ ...d }))
  )

  watch(
    [selectedPresetId, customWatts, customPorts, devices],
    ([pid, cw, cp, devs]) => {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ selectedPresetId: pid, customWatts: cw, customPorts: cp, devices: devs })
        )
      }
    },
    { deep: true }
  )

  const activeSwitchPreset = computed(() => {
    return SWITCH_PRESETS.find((p) => p.id === selectedPresetId.value) || SWITCH_PRESETS[1]
  })

  const effectiveBudgetWatts = computed(() => {
    return selectedPresetId.value === 'custom' ? customWatts.value : activeSwitchPreset.value.watts
  })

  const effectiveMaxPorts = computed(() => {
    return selectedPresetId.value === 'custom' ? customPorts.value : activeSwitchPreset.value.ports
  })

  const summary = computed(() =>
    computePoeBudget(effectiveBudgetWatts.value, effectiveMaxPorts.value, devices.value, locale.value)
  )

  function selectSwitchPreset(presetId) {
    selectedPresetId.value = presetId
    const found = SWITCH_PRESETS.find((p) => p.id === presetId)
    if (found && presetId !== 'custom') {
      customWatts.value = found.watts
      customPorts.value = found.ports
    }
  }

  function addDevice(catalogItem = null) {
    const template = catalogItem || DEVICE_CATALOG[0]
    const localizedName = translate(locale.value, `poe.catalog.${template.id}`)
    devices.value.push({
      id: `dev-${Date.now()}-${devices.value.length + 1}`,
      name: localizedName || template.name,
      category: template.category,
      watts: template.watts,
      quantity: 1,
      surgePercent: template.surgePercent,
    })
  }

  function removeDevice(id) {
    if (devices.value.length <= 1) return
    devices.value = devices.value.filter((d) => d.id !== id)
  }

  function applyScenario(scenarioId) {
    const scenario = POE_SCENARIO_PRESETS.find((s) => s.id === scenarioId)
    if (!scenario) return
    selectedPresetId.value = scenario.switchPresetId
    customWatts.value = scenario.customWatts
    devices.value = scenario.devices.map((d) => ({ ...d }))
  }

  function reset() {
    applyScenario(POE_SCENARIO_PRESETS[0].id)
  }

  function toMarkdown() {
    const s = summary.value
    const lang = locale.value
    const modelName = translate(lang, `poe.switchPresets.${activeSwitchPreset.value.id}.model`)
    const lines = [
      `# ${translate(lang, 'poe.title')} — ${modelName}`,
      '',
      `- **${translate(lang, 'poe.switchBudgetCard')}:** ${s.budgetWatts}W (${translate(lang, 'poe.portsUsage', { used: s.totalPortsUsed, max: s.maxPorts })})`,
      `- **${translate(lang, 'poe.steadyDrawCard')}:** ${s.totalSteadyWatts}W (${s.steadyUtilizationPct}%)`,
      `- **${translate(lang, 'poe.peakSurgeCard')}:** ${s.totalPeakWatts}W (${s.peakUtilizationPct}%)`,
      `- **${translate(lang, 'poe.peakHeadroomCard')}:** ${s.remainingPeakWatts}W`,
      `- **${translate(lang, 'vlsm.colStatus')}:** ${s.statusLabel}`,
      '',
      '| Device | Qty | Per-Port (W) | Surge (%) | Steady (W) | Peak (W) |',
      '| --- | --- | --- | --- | --- | --- |',
    ]
    for (const r of s.rows) {
      lines.push(`| ${r.name} | ${r.quantity} | ${r.watts}W | +${r.surgePercent}% | ${r.steadyWatts}W | ${r.peakWatts}W |`)
    }
    return lines.join('\n')
  }

  function toJson() {
    return JSON.stringify(
      {
        switchPreset: activeSwitchPreset.value,
        summary: summary.value,
      },
      null,
      2
    )
  }

  return {
    switchPresets: SWITCH_PRESETS,
    deviceCatalog: DEVICE_CATALOG,
    scenarioPresets: POE_SCENARIO_PRESETS,
    selectedPresetId,
    customWatts,
    customPorts,
    devices,
    activeSwitchPreset,
    summary,
    selectSwitchPreset,
    addDevice,
    removeDevice,
    applyScenario,
    reset,
    toMarkdown,
    toJson,
  }
}
