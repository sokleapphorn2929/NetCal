export function createVlsmTerminalConfig(vlsm) {
  return {
    key: 'vlsm',
    quickCommands: [
      'show plan',
      'set cidr 192.168.10.0/24',
      'add segment IoT 45',
      'preset branch',
      'preset campus',
    ],
    execute(rawCmd) {
      const trimmed = rawCmd.trim()
      const lower = trimmed.toLowerCase()

      if (lower === 'help' || lower === '?') {
        return {
          output: [
            'VLSM 3D Config Commands:',
            '  show plan                 — Print allocated CIDR blocks',
            '  set cidr <ip/prefix>      — Change base network (e.g. set cidr 192.168.10.0/24)',
            '  add segment <name> <qty>  — Add a subnet island (e.g. add segment IoT 45)',
            '  preset <campus|branch|tight-lab> — Load preset topology',
            '  reset                     — Reset to default campus /16',
          ].join('\n'),
        }
      }

      if (lower === 'show plan' || lower === 'show subnets') {
        const p = vlsm.plan.value
        if (!p.base.valid) {
          return { output: `Base CIDR Error: ${p.base.error}`, isError: true }
        }
        const rows = p.allocations.map(
          (a) => `  ${a.name.padEnd(18)} ${a.cidr.padEnd(18)} GW:${a.gatewaySuggestion} (${a.status})`
        )
        return {
          output: `Base: ${p.base.cidrNormalized} (${p.summary.utilizationPercent}% used)\n` + rows.join('\n'),
        }
      }

      if (lower.startsWith('set cidr ')) {
        const nextCidr = trimmed.slice(9).trim()
        vlsm.baseCidr.value = nextCidr
        const p = vlsm.plan.value
        if (!p.base.valid) {
          return { output: `Updated CIDR to "${nextCidr}" — Warning: ${p.base.error}`, isError: true }
        }
        return {
          output: `Base CIDR updated to ${p.base.cidrNormalized} (${p.summary.totalBaseAddresses.toLocaleString()} IPs). 3D topology updated.`,
        }
      }

      if (lower.startsWith('add segment ')) {
        const rest = trimmed.slice(12).trim().split(/\s+/)
        const qty = Number(rest[rest.length - 1])
        const name = rest.length > 1 && Number.isFinite(qty) ? rest.slice(0, -1).join(' ') : rest.join(' ')
        const hosts = Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 30
        if (!name) {
          return { output: 'Usage: add segment <name> <hosts> (e.g. add segment IoT 45)', isError: true }
        }
        vlsm.segments.value.push({
          id: `seg-${Date.now()}`,
          name,
          requiredHosts: hosts,
          growthPercent: 15,
          reservedIps: 2,
        })
        return { output: `Added segment "${name}" (${hosts} hosts). 3D subnet island added.` }
      }

      if (lower.startsWith('preset ')) {
        const id = lower.slice(7).trim()
        const found = vlsm.presets.find((p) => p.id === id)
        if (!found) {
          return { output: `Unknown preset "${id}". Try: campus, branch, tight-lab`, isError: true }
        }
        vlsm.applyPreset(found.id)
        return { output: `Loaded preset "${found.label}" (${found.baseCidr}).` }
      }

      if (lower === 'reset') {
        vlsm.reset()
        return { output: 'VLSM planner reset to default Campus (/16) preset.' }
      }

      return null
    },
  }
}

export function createPoeTerminalConfig(poe) {
  return {
    key: 'poe',
    quickCommands: [
      'show power',
      'set budget 120',
      'set budget 370',
      'add ap 4',
      'add camera 2',
      'preset security-overload',
    ],
    execute(rawCmd) {
      const trimmed = rawCmd.trim()
      const lower = trimmed.toLowerCase()

      if (lower === 'help' || lower === '?') {
        return {
          output: [
            'PoE 3D Config Commands:',
            '  show power               — Print switch wattage & port usage',
            '  set budget <watts>       — Set switch watts (120, 240, 370, 740, or custom)',
            '  add ap [qty]             — Add Wi-Fi 6 APs (18.5W each)',
            '  add camera [qty]         — Add PTZ IR Cameras (24W each)',
            '  add phone [qty]          — Add VoIP Phones (6.5W each)',
            '  preset <floor-access|security-overload> — Load scenario preset',
            '  reset                    — Reset PoE budget calculator',
          ].join('\n'),
        }
      }

      if (lower === 'show power' || lower === 'show power inline') {
        const s = poe.summary.value
        const lines = [
          `Switch Budget: ${s.budgetWatts}W (${s.totalPortsUsed}/${s.maxPorts} ports)`,
          `Steady Draw:   ${s.totalSteadyWatts}W (${s.steadyUtilizationPct}%)`,
          `Peak w/ Surge: ${s.totalPeakWatts}W (${s.peakUtilizationPct}%) — Status: ${s.statusLabel}`,
          ...s.rows.map((r) => `  ${r.quantity}x ${r.name}: ${r.steadyWatts}W steady / ${r.peakWatts}W peak`),
        ]
        return { output: lines.join('\n'), isError: s.status === 'overload' }
      }

      if (lower.startsWith('set budget ')) {
        const watts = Number(lower.slice(11).trim())
        if (!Number.isFinite(watts) || watts <= 0) {
          return { output: 'Usage: set budget <watts> (must be > 0)', isError: true }
        }
        const presetMatch = poe.switchPresets.find((p) => p.watts === watts && p.id !== 'custom')
        if (presetMatch) {
          poe.selectSwitchPreset(presetMatch.id)
        } else {
          poe.selectSwitchPreset('custom')
          poe.customWatts.value = watts
        }
        const s = poe.summary.value
        return {
          output: `Switch PoE budget set to ${s.budgetWatts}W. Status: ${s.statusLabel} (${s.peakUtilizationPct}% peak).`,
          isError: s.status === 'overload',
        }
      }

      if (lower.startsWith('add ')) {
        const parts = lower.slice(4).trim().split(/\s+/)
        const kind = parts[0]
        const qty = Math.max(1, Math.floor(Number(parts[1]) || 1))
        const catalogId =
          kind === 'ap'
            ? 'ap-wifi6'
            : kind === 'camera' || kind === 'cam'
              ? 'cam-ptz'
              : kind === 'phone' || kind === 'voip'
                ? 'phone-voip'
                : null

        if (!catalogId) {
          return { output: 'Unknown device type. Try: add ap 2, add camera 3, or add phone 4', isError: true }
        }
        const item = poe.deviceCatalog.find((d) => d.id === catalogId)
        poe.addDevice(item)
        const added = poe.devices.value[poe.devices.value.length - 1]
        if (added) added.quantity = qty
        return {
          output: `Added ${qty}x ${item.name} (${item.watts}W each). Peak total is now ${poe.summary.value.totalPeakWatts}W.`,
        }
      }

      if (lower.startsWith('preset ')) {
        const id = lower.slice(7).trim()
        const found = poe.scenarioPresets.find((s) => s.id === id)
        if (!found) {
          return { output: `Unknown preset "${id}". Try: floor-access, security-overload`, isError: true }
        }
        poe.applyScenario(found.id)
        return { output: `Loaded PoE scenario "${found.label}".` }
      }

      if (lower === 'reset') {
        poe.reset()
        return { output: 'PoE budget calculator reset to Floor 2 Access Switch.' }
      }

      return null
    },
  }
}

export function createTroubleshootTerminalConfig(ticketRef, onRevealStep, onSetPreviewFixed) {
  return {
    key: () => ticketRef.value?.id || 'troubleshoot',
    quickCommands: () => {
      const steps = ticketRef.value?.evidenceSteps || []
      return [
        ...steps.map((s) => s.commandOrCheck.split('(')[0].trim()),
        'hint',
        'fix',
        'fault',
      ]
    },
    execute(rawCmd) {
      const ticket = ticketRef.value
      if (!ticket) return null
      const trimmed = rawCmd.trim()
      const lower = trimmed.toLowerCase()

      if (lower === 'help' || lower === '?') {
        return {
          output: [
            `OSI Diagnostics (${ticket.code}):`,
            ...ticket.evidenceSteps.map((s) => `  ${s.commandOrCheck.split('(')[0].trim()}  —  ${s.layerLabel}`),
            '  hint   — Show coach hint',
            '  fix    — Preview fixed 3D topology',
            '  fault  — Preview fault 3D topology',
          ].join('\n'),
        }
      }

      if (lower === 'hint') {
        return { output: `Hint: ${ticket.hint}` }
      }

      if (lower === 'fix' || lower === 'apply fix') {
        onSetPreviewFixed(true)
        return { output: `[3D] Switched ${ticket.code} topology to FIXED / healthy state.` }
      }

      if (lower === 'fault' || lower === 'break') {
        onSetPreviewFixed(false)
        return { output: `[3D] Switched ${ticket.code} topology to FAULT state.` }
      }

      const matched = ticket.evidenceSteps.find((s) => {
        const cleanCmd = s.commandOrCheck.split('(')[0].trim().toLowerCase()
        return cleanCmd === lower || cleanCmd.startsWith(lower) || lower.startsWith(cleanCmd.split(' ')[0] + ' ' + (cleanCmd.split(' ')[1] || ''))
      })

      if (matched) {
        onRevealStep(matched.id)
        return { output: matched.output }
      }

      return null
    },
  }
}

export function createDevopsTerminalConfig(labRef, onSetPreviewFixed) {
  return {
    key: () => labRef.value?.id || 'devops',
    quickCommands: () => {
      const cmds = labRef.value?.commands || []
      return [...cmds.map((c) => c.cmd), 'show config', 'hint', 'fix', 'fault']
    },
    execute(rawCmd) {
      const lab = labRef.value
      if (!lab) return null
      const trimmed = rawCmd.trim()
      const lower = trimmed.toLowerCase()

      if (lower === 'help' || lower === '?') {
        return {
          output: [
            `DevOps Lab Commands (${lab.code}):`,
            ...lab.commands.map((c) => `  ${c.cmd}  —  ${c.description}`),
            '  show config  — Print config / manifest snippet',
            '  hint         — Show DevOps coach hint',
            '  fix          — Preview fixed 3D architecture',
            '  fault        — Preview broken 3D architecture',
          ].join('\n'),
        }
      }

      if (lower === 'show config' || lower === 'cat config') {
        return { output: `# ${lab.configSnippet.filename}\n${lab.configSnippet.code}` }
      }

      if (lower === 'hint') {
        return { output: `Hint: ${lab.hint}` }
      }

      if (lower === 'fix' || lower === 'apply fix') {
        onSetPreviewFixed(true)
        return { output: `[3D] Applied fix preview to ${lab.code} stack.` }
      }

      if (lower === 'fault') {
        onSetPreviewFixed(false)
        return { output: `[3D] Switched ${lab.code} stack back to fault state.` }
      }

      const match = lab.commands.find(
        (c) =>
          c.cmd.toLowerCase() === lower ||
          (c.aliases || []).some((a) => a.toLowerCase() === lower)
      )

      if (match) {
        return { output: match.output }
      }

      return null
    },
  }
}
