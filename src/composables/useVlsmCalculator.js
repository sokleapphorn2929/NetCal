import { ref, computed, watch } from 'vue'
import { useI18n, translate } from './useI18n'

const STORAGE_KEY = 'netcal:vlsm-state'

export const VLSM_PRESETS = [
  {
    id: 'campus',
    label: 'Campus Office (/16)',
    baseCidr: '10.20.0.0/16',
    segments: [
      { id: 'seg-lan', name: 'Corporate LAN', requiredHosts: 220, growthPercent: 20, reservedIps: 10 },
      { id: 'seg-wifi', name: 'Staff Wi-Fi', requiredHosts: 350, growthPercent: 25, reservedIps: 5 },
      { id: 'seg-cctv', name: 'CCTV & Security', requiredHosts: 48, growthPercent: 15, reservedIps: 4 },
      { id: 'seg-srv', name: 'Servers & Infra', requiredHosts: 28, growthPercent: 20, reservedIps: 6 },
      { id: 'seg-guest', name: 'Guest Wi-Fi', requiredHosts: 120, growthPercent: 10, reservedIps: 2 },
    ],
  },
  {
    id: 'branch',
    label: 'Branch Office (/24)',
    baseCidr: '192.168.10.0/24',
    segments: [
      { id: 'seg-lan', name: 'Workstations', requiredHosts: 55, growthPercent: 15, reservedIps: 5 },
      { id: 'seg-wifi', name: 'Office Wi-Fi', requiredHosts: 40, growthPercent: 20, reservedIps: 2 },
      { id: 'seg-voice', name: 'VoIP Phones', requiredHosts: 24, growthPercent: 10, reservedIps: 2 },
      { id: 'seg-mgmt', name: 'Network Mgmt', requiredHosts: 10, growthPercent: 0, reservedIps: 2 },
    ],
  },
  {
    id: 'tight-lab',
    label: 'Tight Lab (/25)',
    baseCidr: '172.16.40.0/25',
    segments: [
      { id: 'seg-a', name: 'Lab Pod A', requiredHosts: 50, growthPercent: 10, reservedIps: 2 },
      { id: 'seg-b', name: 'Lab Pod B', requiredHosts: 25, growthPercent: 10, reservedIps: 2 },
      { id: 'seg-c', name: 'DMZ Services', requiredHosts: 12, growthPercent: 0, reservedIps: 2 },
    ],
  },
]

export function ipToInt(ipStr) {
  if (typeof ipStr !== 'string') return null
  const parts = ipStr.trim().split('.')
  if (parts.length !== 4) return null
  let result = 0
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null
    const num = Number(part)
    if (num < 0 || num > 255) return null
    result = result * 256 + num
  }
  return result >>> 0
}

export function intToIp(intVal) {
  const n = intVal >>> 0
  return [
    (n >>> 24) & 255,
    (n >>> 16) & 255,
    (n >>> 8) & 255,
    n & 255,
  ].join('.')
}

export function prefixToMaskInt(prefix) {
  if (prefix <= 0) return 0
  if (prefix >= 32) return 0xffffffff >>> 0
  return (0xffffffff << (32 - prefix)) >>> 0
}

export function parseCidr(cidrStr, lang = 'en') {
  if (typeof cidrStr !== 'string' || !cidrStr.trim()) {
    return { valid: false, error: translate(lang, 'vlsm.errEnterBaseCidr') }
  }
  const parts = cidrStr.trim().split('/')
  if (parts.length !== 2) {
    return { valid: false, error: translate(lang, 'vlsm.errCidrFormat') }
  }
  const [ipPart, prefixPart] = parts
  const ipInt = ipToInt(ipPart)
  if (ipInt === null) {
    return { valid: false, error: translate(lang, 'vlsm.errInvalidIp') }
  }
  if (!/^\d{1,2}$/.test(prefixPart)) {
    return { valid: false, error: translate(lang, 'vlsm.errPrefixNumber') }
  }
  const prefix = Number(prefixPart)
  if (prefix < 0 || prefix > 32) {
    return { valid: false, error: translate(lang, 'vlsm.errPrefixRange') }
  }
  if (prefix > 30) {
    return { valid: false, error: translate(lang, 'vlsm.errPrefixTooSmall', { prefix }) }
  }

  const maskInt = prefixToMaskInt(prefix)
  const wildcardInt = (~maskInt) >>> 0
  const networkInt = (ipInt & maskInt) >>> 0
  const broadcastInt = (networkInt | wildcardInt) >>> 0
  const totalAddresses = 2 ** (32 - prefix)
  const hasHostBits = ipInt !== networkInt

  let warning = null
  if (hasHostBits) {
    warning = translate(lang, 'vlsm.warnHostBits', { cidr: `${intToIp(networkInt)}/${prefix}` })
  } else if (prefix < 8) {
    warning = translate(lang, 'vlsm.warnLargeSupernet', { prefix })
  }

  return {
    valid: true,
    error: null,
    warning,
    prefix,
    ipInt,
    networkInt,
    broadcastInt,
    maskInt,
    wildcardInt,
    networkIp: intToIp(networkInt),
    broadcastIp: intToIp(broadcastInt),
    subnetMask: intToIp(maskInt),
    totalAddresses,
    cidrNormalized: `${intToIp(networkInt)}/${prefix}`,
  }
}

export function summarizeRangeToCidrs(startInt, endInt) {
  const blocks = []
  let current = startInt
  while (current <= endInt) {
    let maxPrefix = 32
    while (maxPrefix > 0) {
      const size = 2 ** (32 - (maxPrefix - 1))
      if (current % size !== 0 || current + size - 1 > endInt) {
        break
      }
      maxPrefix -= 1
    }
    const blockSize = 2 ** (32 - maxPrefix)
    blocks.push({
      cidr: `${intToIp(current)}/${maxPrefix}`,
      startInt: current,
      endInt: current + blockSize - 1,
      size: blockSize,
    })
    current += blockSize
  }
  return blocks
}

export function computeVlsmPlan(baseCidrStr, rawSegments, lang = 'en') {
  const base = parseCidr(baseCidrStr, lang)
  if (!base.valid) {
    return {
      base,
      allocations: [],
      freeBlocks: [],
      summary: {
        totalBaseAddresses: 0,
        allocatedAddresses: 0,
        remainingAddresses: 0,
        utilizationPercent: 0,
        overallStatus: 'error',
        errorCount: 1,
        tightCount: 0,
        overlapDetected: false,
      },
    }
  }

  const normalizedSegments = (rawSegments || []).map((seg, idx) => {
    const requiredHosts = Math.max(0, Math.floor(Number(seg.requiredHosts) || 0))
    const growthPercent = Math.max(0, Number(seg.growthPercent) || 0)
    const reservedIps = Math.max(0, Math.floor(Number(seg.reservedIps) || 0))
    const grownHosts = requiredHosts > 0 ? Math.ceil(requiredHosts * (1 + growthPercent / 100)) : 0
    const totalNeededIps = grownHosts + reservedIps + 2

    let prefix = 30
    if (requiredHosts > 0) {
      const bitsNeeded = Math.ceil(Math.log2(Math.max(4, totalNeededIps)))
      prefix = Math.max(0, 32 - bitsNeeded)
    }
    const blockSize = 2 ** (32 - prefix)

    return {
      id: seg.id || `seg-${idx}`,
      name: (seg.name || `Segment ${idx + 1}`).trim(),
      originalIndex: idx,
      requiredHosts,
      growthPercent,
      reservedIps,
      grownHosts,
      totalNeededIps,
      prefix,
      blockSize,
      inputError: requiredHosts <= 0 ? translate(lang, 'vlsm.errSegmentHosts') : null,
    }
  })

  // Sort largest block first (standard VLSM), preserving input order on ties
  const sorted = [...normalizedSegments].sort((a, b) => {
    if (a.inputError && !b.inputError) return 1
    if (!a.inputError && b.inputError) return -1
    if (b.blockSize !== a.blockSize) return b.blockSize - a.blockSize
    return a.originalIndex - b.originalIndex
  })

  let cursor = base.networkInt
  const allocations = []
  const occupiedRanges = []

  for (const seg of sorted) {
    if (seg.inputError) {
      allocations.push({
        ...seg,
        allocated: false,
        overflow: false,
        status: 'error',
        statusReason: seg.inputError,
        cidr: '—',
        networkIp: '—',
        broadcastIp: '—',
        subnetMask: '—',
        firstUsableIp: '—',
        lastUsableIp: '—',
        gatewaySuggestion: '—',
        dhcpPoolRange: '—',
        usableHosts: 0,
        headroomHosts: 0,
        utilizationPct: 0,
      })
      continue
    }

    const alignedStart = Math.ceil(cursor / seg.blockSize) * seg.blockSize
    const endInt = alignedStart + seg.blockSize - 1

    if (endInt > base.broadcastInt) {
      allocations.push({
        ...seg,
        allocated: false,
        overflow: true,
        status: 'error',
        statusReason: translate(lang, 'vlsm.errSegmentOverflow', {
          cidr: base.cidrNormalized,
          prefix: seg.prefix,
          size: seg.blockSize,
        }),
        cidr: translate(lang, 'vlsm.overflowCidr', { prefix: seg.prefix }),
        networkIp: '—',
        broadcastIp: '—',
        subnetMask: intToIp(prefixToMaskInt(seg.prefix)),
        firstUsableIp: '—',
        lastUsableIp: '—',
        gatewaySuggestion: '—',
        dhcpPoolRange: '—',
        usableHosts: seg.blockSize - 2,
        headroomHosts: 0,
        utilizationPct: 100,
      })
      continue
    }

    const usableHosts = seg.blockSize - 2
    const demandWithReserved = seg.grownHosts + seg.reservedIps
    const headroomHosts = usableHosts - demandWithReserved
    const utilizationPct = usableHosts > 0 ? Math.min(100, Math.round((demandWithReserved / usableHosts) * 100)) : 100

    let status = 'valid'
    let statusReason = translate(lang, 'vlsm.statusSpare', { count: headroomHosts })
    if (utilizationPct >= 85 || headroomHosts <= 2) {
      status = 'tight'
      statusReason =
        headroomHosts === 0
          ? translate(lang, 'vlsm.statusZeroSpare')
          : translate(lang, 'vlsm.statusTightMargin', { count: headroomHosts })
    }

    const firstUsableInt = alignedStart + 1
    const lastUsableInt = endInt - 1
    const dhcpStartInt = firstUsableInt + Math.max(1, seg.reservedIps)
    const dhcpPoolRange =
      dhcpStartInt <= lastUsableInt
        ? `${intToIp(dhcpStartInt)} – ${intToIp(lastUsableInt)}`
        : translate(lang, 'vlsm.dhcpExhausted')

    allocations.push({
      ...seg,
      allocated: true,
      overflow: false,
      status,
      statusReason,
      startInt: alignedStart,
      endInt,
      cidr: `${intToIp(alignedStart)}/${seg.prefix}`,
      networkIp: intToIp(alignedStart),
      broadcastIp: intToIp(endInt),
      subnetMask: intToIp(prefixToMaskInt(seg.prefix)),
      firstUsableIp: intToIp(firstUsableInt),
      lastUsableIp: intToIp(lastUsableInt),
      gatewaySuggestion: intToIp(firstUsableInt),
      dhcpPoolRange,
      usableHosts,
      headroomHosts,
      utilizationPct,
    })

    occupiedRanges.push({ startInt: alignedStart, endInt })
    cursor = endInt + 1
  }

  // Verify zero overlaps across occupied ranges
  const sortedRanges = [...occupiedRanges].sort((a, b) => a.startInt - b.startInt)
  let overlapDetected = false
  for (let i = 1; i < sortedRanges.length; i += 1) {
    if (sortedRanges[i].startInt <= sortedRanges[i - 1].endInt) {
      overlapDetected = true
      break
    }
  }

  // Compute remaining free CIDR blocks
  const freeBlocks = []
  let freeCursor = base.networkInt
  for (const r of sortedRanges) {
    if (r.startInt > freeCursor) {
      freeBlocks.push(...summarizeRangeToCidrs(freeCursor, r.startInt - 1))
    }
    freeCursor = Math.max(freeCursor, r.endInt + 1)
  }
  if (freeCursor <= base.broadcastInt) {
    freeBlocks.push(...summarizeRangeToCidrs(freeCursor, base.broadcastInt))
  }

  const allocatedAddresses = occupiedRanges.reduce((sum, r) => sum + (r.endInt - r.startInt + 1), 0)
  const remainingAddresses = Math.max(0, base.totalAddresses - allocatedAddresses)
  const utilizationPercent = base.totalAddresses > 0
    ? Math.round((allocatedAddresses / base.totalAddresses) * 1000) / 10
    : 0

  const errorCount = allocations.filter((a) => a.status === 'error').length
  const tightCount = allocations.filter((a) => a.status === 'tight').length

  let overallStatus = 'valid'
  if (errorCount > 0 || overlapDetected) {
    overallStatus = 'error'
  } else if (tightCount > 0 || utilizationPercent >= 85) {
    overallStatus = 'tight'
  }

  return {
    base,
    allocations,
    freeBlocks,
    summary: {
      totalBaseAddresses: base.totalAddresses,
      allocatedAddresses,
      remainingAddresses,
      utilizationPercent,
      overallStatus,
      errorCount,
      tightCount,
      overlapDetected,
    },
  }
}

export function useVlsmCalculator() {
  const { locale } = useI18n()
  const defaultPreset = VLSM_PRESETS[0]

  function loadInitialState() {
    if (typeof localStorage === 'undefined') return null
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }

  const saved = loadInitialState()
  const baseCidr = ref(saved?.baseCidr || defaultPreset.baseCidr)
  const segments = ref(
    Array.isArray(saved?.segments) && saved.segments.length > 0
      ? saved.segments
      : defaultPreset.segments.map((s) => ({ ...s }))
  )

  watch(
    [baseCidr, segments],
    ([cidrVal, segVal]) => {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ baseCidr: cidrVal, segments: segVal })
        )
      }
    },
    { deep: true }
  )

  const plan = computed(() => computeVlsmPlan(baseCidr.value, segments.value, locale.value))

  function addSegment() {
    const nextIdx = segments.value.length + 1
    segments.value.push({
      id: `seg-${Date.now()}-${nextIdx}`,
      name: `Segment ${nextIdx}`,
      requiredHosts: 30,
      growthPercent: 15,
      reservedIps: 2,
    })
  }

  function removeSegment(id) {
    if (segments.value.length <= 1) return
    segments.value = segments.value.filter((s) => s.id !== id)
  }

  function applyPreset(presetId) {
    const preset = VLSM_PRESETS.find((p) => p.id === presetId)
    if (!preset) return
    baseCidr.value = preset.baseCidr
    segments.value = preset.segments.map((s) => ({ ...s }))
  }

  function reset() {
    applyPreset(VLSM_PRESETS[0].id)
  }

  function toMarkdown() {
    const p = plan.value
    const lang = locale.value
    const cidr = p.base.cidrNormalized || baseCidr.value
    const lines = [
      translate(lang, 'vlsm.mdTitle', { cidr }),
      '',
      translate(lang, 'vlsm.mdBaseBlock', {
        cidr,
        total: p.summary.totalBaseAddresses.toLocaleString(),
      }),
      translate(lang, 'vlsm.mdAllocated', {
        allocated: p.summary.allocatedAddresses.toLocaleString(),
        pct: p.summary.utilizationPercent,
      }),
      translate(lang, 'vlsm.mdRemaining', {
        remaining: p.summary.remainingAddresses.toLocaleString(),
      }),
      '',
      '| Segment | Req + Growth | Subnet CIDR | Mask | Usable Range | Gateway | Broadcast | Status |',
      '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ]
    for (const a of p.allocations) {
      lines.push(
        `| ${a.name} | ${a.requiredHosts} (+${a.growthPercent}%) | \`${a.cidr}\` | \`${a.subnetMask}\` | \`${a.firstUsableIp} - ${a.lastUsableIp}\` | \`${a.gatewaySuggestion}\` | \`${a.broadcastIp}\` | ${a.status.toUpperCase()} |`
      )
    }
    if (p.freeBlocks.length > 0) {
      lines.push('', translate(lang, 'vlsm.mdFreeHeading'), '')
      lines.push(p.freeBlocks.map((b) => `- \`${b.cidr}\` (${b.size.toLocaleString()} IPs)`).join('\n'))
    }
    return lines.join('\n')
  }

  function toJson() {
    return JSON.stringify(
      {
        baseCidr: baseCidr.value,
        summary: plan.value.summary,
        allocations: plan.value.allocations,
        freeBlocks: plan.value.freeBlocks,
      },
      null,
      2
    )
  }

  return {
    baseCidr,
    segments,
    plan,
    presets: VLSM_PRESETS,
    addSegment,
    removeSegment,
    applyPreset,
    reset,
    toMarkdown,
    toJson,
  }
}
