import { describe, it, expect } from 'vitest'
import { parseCidr, computeVlsmPlan } from '../useVlsmCalculator'
import { computePoeBudget } from '../usePoeCalculator'
import { translate } from '../useI18n'
import { getTroubleshootingScenarios } from '../../data/troubleshootingScenarios'
import { getDevopsScenarios } from '../../data/devopsScenarios'
import {
  buildVlsm3DScene,
  buildPoe3DScene,
  buildTroubleshoot3DScene,
  buildDevops3DScene,
} from '../useNetwork3DData'
import en from '../../data/locales/en'
import km from '../../data/locales/km'

describe('VLSM Calculator', () => {
  it('parses valid CIDR and normalizes host bits', () => {
    const parsed = parseCidr('10.20.0.5/16')
    expect(parsed.valid).toBe(true)
    expect(parsed.cidrNormalized).toBe('10.20.0.0/16')
    expect(parsed.warning).toContain('Host bits detected')
    expect(parsed.totalAddresses).toBe(65536)
  })

  it('rejects invalid CIDR formats', () => {
    expect(parseCidr('999.1.1.1/24').valid).toBe(false)
    expect(parseCidr('10.0.0.0/31').valid).toBe(false)
    expect(parseCidr('not-an-ip').valid).toBe(false)
  })

  it('allocates VLSM blocks largest-first without overlap', () => {
    const plan = computeVlsmPlan('192.168.10.0/24', [
      { id: '1', name: 'Small', requiredHosts: 10, growthPercent: 0, reservedIps: 2 },
      { id: '2', name: 'Large', requiredHosts: 100, growthPercent: 0, reservedIps: 2 },
      { id: '3', name: 'Medium', requiredHosts: 25, growthPercent: 0, reservedIps: 2 },
    ])

    expect(plan.summary.overlapDetected).toBe(false)
    expect(plan.summary.errorCount).toBe(0)
    expect(plan.allocations[0].name).toBe('Large')
    expect(plan.allocations[0].cidr).toBe('192.168.10.0/25')
    expect(plan.allocations[1].name).toBe('Medium')
    expect(plan.allocations[1].cidr).toBe('192.168.10.128/27')
    expect(plan.allocations[2].name).toBe('Small')
    expect(plan.allocations[2].cidr).toBe('192.168.10.160/28')
  })

  it('flags exhausted address space when segments exceed base CIDR', () => {
    const plan = computeVlsmPlan('192.168.1.0/26', [
      { id: '1', name: 'Too Big', requiredHosts: 80, growthPercent: 0, reservedIps: 2 },
    ])

    expect(plan.summary.overallStatus).toBe('error')
    expect(plan.summary.errorCount).toBe(1)
    expect(plan.allocations[0].overflow).toBe(true)
  })
})

describe('PoE Budget Calculator', () => {
  it('detects healthy headroom below 80% peak', () => {
    const res = computePoeBudget(240, 24, [
      { id: '1', name: 'AP', watts: 15, quantity: 6, surgePercent: 10 },
    ])
    expect(res.totalSteadyWatts).toBe(90)
    expect(res.totalPeakWatts).toBe(99)
    expect(res.status).toBe('healthy')
  })

  it('warns when peak utilization is >= 80% but <= 100%', () => {
    const res = computePoeBudget(120, 8, [
      { id: '1', name: 'AP', watts: 18, quantity: 5, surgePercent: 15 },
    ])
    expect(res.totalSteadyWatts).toBe(90)
    expect(res.totalPeakWatts).toBe(103.5)
    expect(res.status).toBe('warning')
  })

  it('flags surge overload when steady fits but peak exceeds budget', () => {
    const res = computePoeBudget(120, 8, [
      { id: '1', name: 'PTZ Camera', watts: 22, quantity: 5, surgePercent: 20 },
    ])
    expect(res.totalSteadyWatts).toBe(110)
    expect(res.totalPeakWatts).toBe(132)
    expect(res.status).toBe('overload')
    expect(res.statusLabel).toBe('Surge Overload')
  })
})

function collectLeafKeys(obj, prefix = '') {
  const keys = []
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v, path))
    } else {
      keys.push(path)
    }
  }
  return keys.sort()
}

describe('English & Khmer Localization', () => {
  it('has complete key parity between en and km dictionaries', () => {
    expect(collectLeafKeys(km)).toEqual(collectLeafKeys(en))
  })

  it('translates calculator validation and PoE warnings in Khmer', () => {
    const invalid = parseCidr('bad-cidr', 'km')
    expect(invalid.valid).toBe(false)
    expect(invalid.error).toBe(translate('km', 'vlsm.errCidrFormat'))

    const poeOverload = computePoeBudget(120, 8, [
      { id: '1', name: 'PTZ', watts: 22, quantity: 5, surgePercent: 20 },
    ], 'km')
    expect(poeOverload.statusLabel).toBe(translate('km', 'poe.statusSurgeOverload'))
  })

  it('returns all 5 troubleshooting scenarios localized in Khmer', () => {
    const kmScenarios = getTroubleshootingScenarios('km')
    expect(kmScenarios).toHaveLength(5)
    for (const s of kmScenarios) {
      expect(s.title.length).toBeGreaterThan(0)
      expect(s.userSymptom.length).toBeGreaterThan(0)
      expect(s.rootCauseOptions).toHaveLength(4)
      expect(s.remediationOptions).toHaveLength(4)
      expect(s.debrief.systematicOrder.length).toBeGreaterThan(0)
    }
  })
})

describe('3D Scene Builders', () => {
  it('builds VLSM 3D scene with core router and subnet islands', () => {
    const plan = computeVlsmPlan('10.20.0.0/16', [
      { id: 'lan', name: 'LAN', requiredHosts: 100, growthPercent: 0, reservedIps: 2 },
      { id: 'wifi', name: 'Wi-Fi', requiredHosts: 300, growthPercent: 0, reservedIps: 2 },
    ])
    const scene = buildVlsm3DScene(plan, '10.20.0.0/16', (k) => translate('en', k), 'en')
    expect(scene.nodes.length).toBe(3)
    expect(scene.links.length).toBe(2)
    expect(scene.nodes[1].radius).toBeGreaterThan(scene.nodes[2].radius)
  })

  it('builds PoE 3D scene and marks overloaded links as fault', () => {
    const summary = computePoeBudget(120, 8, [
      { id: '1', name: 'AP', watts: 20, quantity: 3, surgePercent: 0 },
      { id: '2', name: 'PTZ Camera', watts: 25, quantity: 4, surgePercent: 0 },
    ])
    const scene = buildPoe3DScene(summary, '120W Switch', (k) => translate('en', k), 'en')
    expect(scene.nodes[0].status).toBe('fault')
    expect(scene.links.some((l) => l.status === 'fault')).toBe(true)
  })

  it('builds fault and fixed 3D topologies for all 5 tickets in EN and KM', () => {
    const scenarios = getTroubleshootingScenarios('km')
    for (const sc of scenarios) {
      const faultScene = buildTroubleshoot3DScene(sc.id, false, (k) => translate('km', k), 'km')
      const fixedScene = buildTroubleshoot3DScene(sc.id, true, (k) => translate('km', k), 'km')
      expect(faultScene.nodes.length).toBeGreaterThan(2)
      expect(fixedScene.links.every((l) => l.status === 'healthy')).toBe(true)
    }
  })

  it('builds localized DevOps labs and fault/fixed 3D scenes', () => {
    const kmLabs = getDevopsScenarios('km')
    expect(kmLabs).toHaveLength(4)
    for (const lab of kmLabs) {
      expect(lab.commands.length).toBeGreaterThanOrEqual(3)
      const faultScene = buildDevops3DScene(lab.id, false, (k) => translate('km', k), 'km')
      const fixedScene = buildDevops3DScene(lab.id, true, (k) => translate('km', k), 'km')
      expect(faultScene.nodes.length).toBeGreaterThanOrEqual(3)
      expect(fixedScene.links.every((l) => l.status === 'healthy')).toBe(true)
    }
  })
})
