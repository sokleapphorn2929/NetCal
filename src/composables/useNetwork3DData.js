function p(lang, en, km) {
  return lang === 'km' ? km : en
}

export function buildVlsm3DScene(plan, baseCidr, t, lang = 'en') {
  const allocations = plan?.allocations || []
  const baseStatus =
    plan?.summary?.overallStatus === 'error'
      ? 'fault'
      : plan?.summary?.overallStatus === 'tight'
        ? 'warning'
        : 'healthy'

  const nodes = [
    {
      id: 'core-router',
      type: 'router',
      position: [0, 0, 0],
      label: p(lang, 'Core Gateway Router', 'Core Router ចម្បង'),
      sublabel: plan?.base?.valid ? plan.base.cidrNormalized : baseCidr,
      status: baseStatus,
      statusText: plan?.base?.valid ? `${plan.summary.utilizationPercent}%` : p(lang, 'Error', 'កំហុស'),
      roleTitle: t('scene3d.roles.router.role'),
      roleDesc: t('scene3d.roles.router.desc'),
      learnerTip: t('scene3d.roles.router.tip'),
      liveStatusDetail: plan?.base?.valid
        ? t('vlsm.allocatedOfTotal', {
            allocated: plan.summary.allocatedAddresses.toLocaleString(),
            total: plan.summary.totalBaseAddresses.toLocaleString(),
            pct: plan.summary.utilizationPercent,
          })
        : plan?.base?.error || '',
    },
  ]

  const links = []
  const count = allocations.length
  const ringRadius = Math.max(4.4, Math.min(7.2, 3.6 + count * 0.45))

  allocations.forEach((seg, idx) => {
    const angle = (idx / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2
    const x = Math.cos(angle) * ringRadius
    const z = Math.sin(angle) * ringRadius
    const segStatus =
      seg.status === 'error' ? 'fault' : seg.status === 'tight' ? 'warning' : 'healthy'

    const radius = Math.max(0.9, Math.min(2.0, 0.72 + Math.log2(Math.max(4, seg.blockSize)) * 0.12))
    const miniHostCount = Math.max(1, Math.min(6, Math.round(Math.log2(Math.max(4, seg.blockSize)) - 1)))

    const nodeId = `subnet-${seg.id}`
    nodes.push({
      id: nodeId,
      type: 'subnet',
      position: [x, 0, z],
      radius,
      miniHostCount,
      label: seg.name,
      sublabel: seg.cidr,
      status: segStatus,
      statusText: seg.allocated ? `/${seg.prefix}` : p(lang, 'Overflow', 'លើសទំហំ'),
      roleTitle: t('scene3d.roles.subnet.role'),
      roleDesc: t('scene3d.roles.subnet.desc'),
      learnerTip: t('scene3d.roles.subnet.tip'),
      liveStatusDetail: seg.allocated
        ? `GW: ${seg.gatewaySuggestion} | ${seg.firstUsableIp} – ${seg.lastUsableIp} (${seg.statusReason})`
        : seg.statusReason,
    })

    links.push({
      from: 'core-router',
      to: nodeId,
      status: segStatus,
      kind: 'data',
    })
  })

  return {
    cameraKey: 'vlsm',
    cameraPosition: [0, 9.5, 13.5],
    defaultSelectedId: nodes[1]?.id || 'core-router',
    nodes,
    links,
  }
}

function guessPoeNodeType(row) {
  const text = `${row.category || ''} ${row.name || ''}`.toLowerCase()
  if (text.includes('cam') || text.includes('ptz') || text.includes('កាមេរ៉ា')) return 'camera'
  if (text.includes('phone') || text.includes('voip') || text.includes('ទូរស័ព្ទ')) return 'phone'
  if (text.includes('ap') || text.includes('wi-fi') || text.includes('wifi')) return 'ap'
  return 'ap'
}

export function buildPoe3DScene(summary, switchModel, t, lang = 'en') {
  const rows = summary?.rows || []
  const switchStatus =
    summary?.status === 'overload'
      ? 'fault'
      : summary?.status === 'warning'
        ? 'warning'
        : 'healthy'

  const portStatuses = []
  for (let i = 0; i < 8; i += 1) {
    const row = rows[i % Math.max(1, rows.length)]
    if (!row || rows.length === 0) {
      portStatuses.push('neutral')
      continue
    }
    if (summary.status === 'overload' && i >= 5) {
      portStatuses.push('fault')
    } else if (summary.status === 'warning' && i >= 6) {
      portStatuses.push('warning')
    } else {
      portStatuses.push('healthy')
    }
  }

  const nodes = [
    {
      id: 'poe-switch',
      type: 'poeSwitch',
      position: [0, 0, -1.8],
      portStatuses,
      label: `PoE Switch (${summary.budgetWatts}W)`,
      sublabel: `${summary.totalPeakWatts}W / ${summary.budgetWatts}W (${summary.peakUtilizationPct}%)`,
      status: switchStatus,
      statusText: summary.statusLabel,
      roleTitle: t('scene3d.roles.poeSwitch.role'),
      roleDesc: t('scene3d.roles.poeSwitch.desc'),
      learnerTip: t('scene3d.roles.poeSwitch.tip'),
      liveStatusDetail:
        summary.warnings[0] ||
        t('poe.healthySummary', {
          watts: summary.remainingPeakWatts,
          ports: summary.maxPorts - summary.totalPortsUsed,
        }),
    },
  ]

  const links = []
  const count = rows.length
  const spread = Math.min(11, Math.max(5.5, count * 2.8))

  let cumulativePeak = 0
  rows.forEach((row, idx) => {
    cumulativePeak += row.peakWatts
    const x = count === 1 ? 0 : -spread / 2 + (idx / (count - 1)) * spread
    const z = 2.6 + (idx % 2 === 0 ? 0 : 0.7)
    const devType = guessPoeNodeType(row)

    let devStatus = 'healthy'
    if (cumulativePeak > summary.budgetWatts) {
      devStatus = 'fault'
    } else if (summary.status === 'warning' && cumulativePeak >= summary.budgetWatts * 0.8) {
      devStatus = 'warning'
    }

    const roleKey = devType === 'camera' ? 'camera' : devType === 'phone' ? 'phone' : 'ap'
    const nodeId = `poe-dev-${row.id}`
    nodes.push({
      id: nodeId,
      type: devType,
      position: [x, 0, z],
      label: `${row.quantity}× ${row.name}`,
      sublabel: `${row.steadyWatts}W (${t('poe.peakPrefix')} ${row.peakWatts}W)`,
      status: devStatus,
      statusText: devStatus === 'fault' ? p(lang, 'Denied', 'កាត់ផ្តាច់') : `${row.peakWatts}W`,
      roleTitle: t(`scene3d.roles.${roleKey}.role`),
      roleDesc: t(`scene3d.roles.${roleKey}.desc`),
      learnerTip: t(`scene3d.roles.${roleKey}.tip`),
      liveStatusDetail: p(
        lang,
        `${row.quantity} × ${row.watts}W (+${row.surgePercent}% surge) = ${row.peakWatts}W peak on ${switchModel}`,
        `${row.quantity} × ${row.watts}W (+${row.surgePercent}% surge) = ${row.peakWatts}W អតិបរមាលើ ${switchModel}`
      ),
    })

    links.push({
      from: 'poe-switch',
      to: nodeId,
      status: devStatus,
      kind: 'power',
      thick: true,
    })
  })

  return {
    cameraKey: 'poe',
    cameraPosition: [0, 7.5, 11.0],
    defaultSelectedId: 'poe-switch',
    nodes,
    links,
  }
}

export function buildTroubleshoot3DScene(ticketId, previewFixed, t, lang = 'en') {
  const fixed = Boolean(previewFixed)

  switch (ticketId) {
    case 'ticket-poe-drop': {
      const swStatus = fixed ? 'healthy' : 'fault'
      const deniedStatus = fixed ? 'healthy' : 'fault'
      return {
        cameraKey: 'ticket-poe-drop',
        cameraPosition: [0, 8.0, 12.5],
        defaultSelectedId: 'sw-f2',
        nodes: [
          {
            id: 'core-sw',
            type: 'switch',
            position: [0, 0, -4.2],
            label: 'Core-SW1',
            sublabel: '1G Fiber Uplink',
            status: 'healthy',
            statusText: 'UP',
            roleTitle: t('scene3d.roles.switch.role'),
            roleDesc: t('scene3d.roles.switch.desc'),
            learnerTip: t('scene3d.roles.switch.tip'),
            liveStatusDetail: p(
              lang,
              '1G Fiber uplink to Access-SW-F2 is healthy.',
              'ខ្សែ Fiber 1G ទៅកាន់ Access-SW-F2 ដំណើរការធម្មតា។'
            ),
          },
          {
            id: 'sw-f2',
            type: 'poeSwitch',
            position: [0, 0, -0.8],
            portStatuses: fixed
              ? ['healthy', 'healthy', 'healthy', 'healthy', 'healthy', 'healthy', 'healthy', 'healthy']
              : ['healthy', 'healthy', 'fault', 'healthy', 'healthy', 'healthy', 'fault', 'neutral'],
            label: fixed ? 'Access-SW-F2 (240W)' : 'Access-SW-F2 (120W)',
            sublabel: fixed ? '160.9W / 240W OK' : '118.4W / 120W FULL',
            status: swStatus,
            statusText: fixed ? p(lang, 'Healthy', 'ធម្មតា') : p(lang, 'Overload', 'លើសបន្ទុក'),
            roleTitle: t('scene3d.roles.poeSwitch.role'),
            roleDesc: t('scene3d.roles.poeSwitch.desc'),
            learnerTip: t('scene3d.roles.poeSwitch.tip'),
            liveStatusDetail: fixed
              ? p(
                  lang,
                  'Upgraded 240W PoE+ budget powers all 3 APs and 4 IR cameras.',
                  'Switch 240W PoE+ ថ្មីអាចផ្គត់ផ្គង់ភ្លើងដល់ AP ទាំង ៣ និងកាមេរ៉ា IR ទាំង ៤ បានគ្រប់គ្រាន់។'
                )
              : p(
                  lang,
                  '118.4W / 120W used! Gi1/0/3 (AP-03) and Gi1/0/7 (CAM-04) are denied power.',
                  'ប្រើអស់ 118.4W / 120W! រន្ធ Gi1/0/3 (AP-03) និង Gi1/0/7 (CAM-04) ត្រូវបានបដិសេធថាមពល។'
                ),
          },
          {
            id: 'ap-1',
            type: 'ap',
            position: [-4.4, 0, 2.8],
            label: 'AP-FIN-01 & 02',
            sublabel: '2 × 18.5W = 37W',
            status: 'healthy',
            statusText: 'ON',
            roleTitle: t('scene3d.roles.ap.role'),
            roleDesc: t('scene3d.roles.ap.desc'),
            learnerTip: t('scene3d.roles.ap.tip'),
            liveStatusDetail: p(
              lang,
              'Receiving steady PoE+ power on Gi1/0/1–2.',
              'កំពុងទទួលថាមពល PoE+ ធម្មតាលើរន្ធ Gi1/0/1–2។'
            ),
          },
          {
            id: 'ap-3',
            type: 'ap',
            position: [-1.5, 0, 3.2],
            label: 'AP-FIN-03 (Gi1/0/3)',
            sublabel: fixed ? '18.5W ON' : 'power-deny (0W)',
            status: deniedStatus,
            statusText: fixed ? 'ON' : p(lang, 'Denied', 'បិទភ្លើង'),
            roleTitle: t('scene3d.roles.ap.role'),
            roleDesc: t('scene3d.roles.ap.desc'),
            learnerTip: t('scene3d.roles.ap.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Powered on normally with 240W switch.', 'បើកដំណើរការធម្មតាជាមួយ Switch 240W។')
              : p(
                  lang,
                  'Cat6 cable passed TDR, but switch refused 18.5W because only 1.6W remained.',
                  'ខ្សែ Cat6 ល្អធម្មតា ប៉ុន្តែ Switch បដិសេធផ្តល់ 18.5W ព្រោះនៅសល់តែ 1.6W ប៉ុណ្ណោះ។'
                ),
          },
          {
            id: 'cam-1',
            type: 'camera',
            position: [1.6, 0, 3.2],
            label: 'CAM-HALL-01..03',
            sublabel: '3 × 24W (IR ON)',
            status: fixed ? 'healthy' : 'warning',
            statusText: '72W IR',
            roleTitle: t('scene3d.roles.camera.role'),
            roleDesc: t('scene3d.roles.camera.desc'),
            learnerTip: t('scene3d.roles.camera.tip'),
            liveStatusDetail: p(
              lang,
              'Nighttime IR LEDs pull 24W per camera.',
              'អំពូល IR ពេលយប់ទាញភ្លើង 24W ក្នុងកាមេរ៉ានីមួយៗ។'
            ),
          },
          {
            id: 'cam-4',
            type: 'camera',
            position: [4.5, 0, 2.8],
            label: 'CAM-HALL-04 (Gi1/0/7)',
            sublabel: fixed ? '24W ON' : 'err-disable (0W)',
            status: deniedStatus,
            statusText: fixed ? 'ON' : p(lang, 'Rebooting', 'ដាច់បើកៗ'),
            roleTitle: t('scene3d.roles.camera.role'),
            roleDesc: t('scene3d.roles.camera.desc'),
            learnerTip: t('scene3d.roles.camera.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'IR camera receives full 24W without clicking/rebooting.', 'កាមេរ៉ា IR ទទួលភ្លើង 24W ពេញលេញដោយមិនរលត់។')
              : p(
                  lang,
                  'Power budget exceeded — port enters err-disable and reboots repeatedly.',
                  'ថាមពលលើសកំណត់ — រន្ធចូលស្ថានភាព err-disable ហើយចាប់ផ្តើមឡើងវិញដដែលៗ។'
                ),
          },
        ],
        links: [
          { from: 'core-sw', to: 'sw-f2', status: 'healthy', kind: 'data' },
          { from: 'sw-f2', to: 'ap-1', status: 'healthy', kind: 'power' },
          { from: 'sw-f2', to: 'ap-3', status: deniedStatus, kind: 'power' },
          { from: 'sw-f2', to: 'cam-1', status: fixed ? 'healthy' : 'warning', kind: 'power' },
          { from: 'sw-f2', to: 'cam-4', status: deniedStatus, kind: 'power' },
        ],
      }
    }

    case 'ticket-vlan-trunk': {
      const trunkStatus = fixed ? 'healthy' : 'fault'
      const pcStatus = fixed ? 'healthy' : 'warning'
      return {
        cameraKey: 'ticket-vlan-trunk',
        cameraPosition: [0, 8.0, 12.0],
        defaultSelectedId: 'access-sw3',
        nodes: [
          {
            id: 'dhcp-srv',
            type: 'server',
            position: [-3.8, 0, -3.5],
            label: 'DHCP Server',
            sublabel: '10.20.100.10',
            status: 'healthy',
            statusText: p(lang, 'Ready', 'រួចរាល់'),
            roleTitle: t('scene3d.roles.server.role'),
            roleDesc: t('scene3d.roles.server.desc'),
            learnerTip: t('scene3d.roles.server.tip'),
            liveStatusDetail: p(
              lang,
              'DHCP pool for VLAN 30 is online and reachable from Router-GW.',
              'DHCP Pool សម្រាប់ VLAN 30 បើកដំណើរការ និងភ្ជាប់បានពី Router-GW។'
            ),
          },
          {
            id: 'router-gw',
            type: 'router',
            position: [0.5, 0, -3.5],
            label: 'Router-GW',
            sublabel: 'Gi0/0.30 (10.20.30.1)',
            status: 'healthy',
            statusText: 'UP',
            roleTitle: t('scene3d.roles.router.role'),
            roleDesc: t('scene3d.roles.router.desc'),
            learnerTip: t('scene3d.roles.router.tip'),
            liveStatusDetail: p(
              lang,
              'Subinterface for VLAN 30 and DHCP relay are active.',
              'Subinterface សម្រាប់ VLAN 30 និង DHCP Relay កំពុងដំណើរការ។'
            ),
          },
          {
            id: 'access-sw3',
            type: 'switch',
            position: [0.5, 0, 0.2],
            label: 'Access-SW3 (Gi0/1 Trunk)',
            sublabel: fixed ? 'Allowed: 10,20,30' : 'Allowed: 10,20 ONLY!',
            status: trunkStatus,
            statusText: fixed ? 'VLAN 30 OK' : p(lang, 'VLAN 30 Blocked', 'បិទ VLAN 30'),
            roleTitle: t('scene3d.roles.switch.role'),
            roleDesc: t('scene3d.roles.switch.desc'),
            learnerTip: t('scene3d.roles.switch.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Trunk Gi0/1 now forwards VLAN 30 frames to Router-GW.', 'Trunk Gi0/1 បញ្ជូនទិន្នន័យ VLAN 30 ទៅ Router-GW ធម្មតា។')
              : p(
                  lang,
                  'Fa0/12..15 are in VLAN 30, but trunk Gi0/1 drops VLAN 30 tags!',
                  'រន្ធ Fa0/12..15 ស្ថិតក្នុង VLAN 30 ត្រឹមត្រូវ ប៉ុន្តែ Trunk Gi0/1 កាត់ផ្តាច់ VLAN 30 ចោល!'
                ),
          },
          {
            id: 'pc-acct',
            type: 'pc',
            position: [0.5, 0, 3.8],
            label: 'PC-ACCT-04 (Fa0/12)',
            sublabel: fixed ? '10.20.30.44 /24' : '169.254.88.14 (APIPA)',
            status: pcStatus,
            statusText: fixed ? 'DHCP OK' : p(lang, 'No DHCP', 'គ្មាន DHCP'),
            roleTitle: t('scene3d.roles.pc.role'),
            roleDesc: t('scene3d.roles.pc.desc'),
            learnerTip: t('scene3d.roles.pc.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Receives valid 10.20.30.x IP via DHCP.', 'ទទួលបាន IP 10.20.30.x ត្រឹមត្រូវតាម DHCP។')
              : p(
                  lang,
                  'Link is green, but DHCP Discover never crosses trunk Gi0/1, so Windows falls back to 169.254.x.x.',
                  'ភ្លើងខ្សែភ្ជាប់ពណ៌បៃតង ប៉ុន្តែ DHCP Discover មិនអាចឆ្លង Trunk Gi0/1 បាន ទើប Windows ប្រើ 169.254.x.x។'
                ),
          },
        ],
        links: [
          { from: 'dhcp-srv', to: 'router-gw', status: 'healthy', kind: 'data' },
          { from: 'router-gw', to: 'access-sw3', status: trunkStatus, kind: 'data', thick: true },
          { from: 'access-sw3', to: 'pc-acct', status: fixed ? 'healthy' : 'warning', kind: 'data' },
        ],
      }
    }

    case 'ticket-subnet-gw': {
      const gwLinkStatus = fixed ? 'healthy' : 'fault'
      return {
        cameraKey: 'ticket-subnet-gw',
        cameraPosition: [0, 8.0, 12.0],
        defaultSelectedId: 'pc-lab9',
        nodes: [
          {
            id: 'cloud-net',
            type: 'cloud',
            position: [-4.2, 0, -3.2],
            label: p(lang, 'Internet / File Server', 'អ៊ីនធឺណិត / File Server'),
            sublabel: p(lang, 'Off-Subnet', 'ក្រៅបណ្តាញរង'),
            status: fixed ? 'healthy' : 'fault',
            statusText: fixed ? p(lang, 'Reachable', 'ភ្ជាប់បាន') : p(lang, 'Unreachable', 'ភ្ជាប់មិនបាន'),
            roleTitle: t('scene3d.roles.cloud.role'),
            roleDesc: t('scene3d.roles.cloud.desc'),
            learnerTip: t('scene3d.roles.cloud.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Traffic leaves subnet via 192.168.50.1.', 'ទិន្នន័យចេញក្រៅបណ្តាញតាម 192.168.50.1។')
              : p(
                  lang,
                  'PC sends off-subnet traffic to nonexistent .254 instead of .1.',
                  'កុំព្យូទ័រផ្ញើទិន្នន័យចេញក្រៅទៅកាន់ .254 ដែលគ្មានពិត ជំនួសឱ្យ .1។'
                ),
          },
          {
            id: 'core-r1',
            type: 'router',
            position: [0, 0, -3.2],
            label: 'Core-R1 (Real GW)',
            sublabel: '192.168.50.1/25',
            status: 'healthy',
            statusText: '.1/25 UP',
            roleTitle: t('scene3d.roles.router.role'),
            roleDesc: t('scene3d.roles.router.desc'),
            learnerTip: t('scene3d.roles.router.tip'),
            liveStatusDetail: p(
              lang,
              'Real /25 subnet range is 192.168.50.0 – 192.168.50.127.',
              'ចន្លោះបណ្តាញរង /25 ពិតប្រាកដគឺ 192.168.50.0 – 192.168.50.127។'
            ),
          },
          {
            id: 'lab-sw1',
            type: 'switch',
            position: [0, 0, 0.2],
            label: 'Lab-SW1',
            sublabel: 'VLAN 50 • Connected',
            status: 'healthy',
            statusText: 'L2 OK',
            roleTitle: t('scene3d.roles.switch.role'),
            roleDesc: t('scene3d.roles.switch.desc'),
            learnerTip: t('scene3d.roles.switch.tip'),
            liveStatusDetail: p(
              lang,
              'Layer 1 & Layer 2 switching on VLAN 50 is healthy.',
              'ការបញ្ជូនទិន្នន័យស្រទាប់ទី ១ និងទី ២ លើ VLAN 50 ដំណើរការល្អ។'
            ),
          },
          {
            id: 'pc-lab9',
            type: 'pc',
            position: [-2.6, 0, 3.6],
            label: 'PC-Lab-09',
            sublabel: fixed ? '.42/25 GW .1' : '.42/24 GW .254!',
            status: fixed ? 'healthy' : 'warning',
            statusText: fixed ? p(lang, 'Fixed', 'កែរួច') : p(lang, 'Wrong GW', 'Gateway ខុស'),
            roleTitle: t('scene3d.roles.pc.role'),
            roleDesc: t('scene3d.roles.pc.desc'),
            learnerTip: t('scene3d.roles.pc.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Mask 255.255.255.128 (/25) and GW .1 match Core-R1.', 'Mask /25 និង Gateway .1 ត្រូវគ្នានឹង Core-R1។')
              : p(
                  lang,
                  'Static GW 192.168.50.254 is outside the /25 subnet! Local printer works, off-subnet fails.',
                  'Gateway .254 នៅក្រៅបណ្តាញរង /25! ព្រីនធ័រក្នុងបន្ទប់ដើរ តែចេញក្រៅមិនបាន។'
                ),
          },
          {
            id: 'lab-printer',
            type: 'printer',
            position: [2.8, 0, 3.6],
            label: 'Lab-Printer',
            sublabel: '192.168.50.20/25',
            status: 'healthy',
            statusText: p(lang, 'Local OK', 'ក្នុងបណ្តាញ OK'),
            roleTitle: t('scene3d.roles.printer.role'),
            roleDesc: t('scene3d.roles.printer.desc'),
            learnerTip: t('scene3d.roles.printer.tip'),
            liveStatusDetail: p(
              lang,
              'Same subnet (.20) works directly over Layer 2 without needing a gateway.',
              'នៅក្នុងបណ្តាញរងតែមួយ (.20) ទាក់ទងគ្នាផ្ទាល់តាម Layer 2 ដោយមិនចាំបាច់ឆ្លង Gateway ទេ។'
            ),
          },
        ],
        links: [
          { from: 'cloud-net', to: 'core-r1', status: gwLinkStatus, kind: 'data' },
          { from: 'core-r1', to: 'lab-sw1', status: gwLinkStatus, kind: 'data' },
          { from: 'lab-sw1', to: 'pc-lab9', status: 'healthy', kind: 'data' },
          { from: 'lab-sw1', to: 'lab-printer', status: 'healthy', kind: 'data' },
        ],
      }
    }

    case 'ticket-dns-fail': {
      const dnsStatus = fixed ? 'healthy' : 'fault'
      return {
        cameraKey: 'ticket-dns-fail',
        cameraPosition: [0, 8.0, 12.0],
        defaultSelectedId: 'dns-srv',
        nodes: [
          {
            id: 'isp-cloud',
            type: 'cloud',
            position: [0, 0, -4.0],
            label: 'ISP / Internet (8.8.8.8)',
            sublabel: '500Mbps UP • Ping OK',
            status: 'healthy',
            statusText: p(lang, 'Online', 'ដំណើរការ'),
            roleTitle: t('scene3d.roles.cloud.role'),
            roleDesc: t('scene3d.roles.cloud.desc'),
            learnerTip: t('scene3d.roles.cloud.tip'),
            liveStatusDetail: p(
              lang,
              'ping 8.8.8.8 works (0% loss) and existing Teams IP streams stay alive!',
              'ping 8.8.8.8 ដើរធម្មតា (0% loss) ហើយការហៅ Teams ដែលប្រើ IP នៅតែបន្តដើរ!'
            ),
          },
          {
            id: 'branch-fw',
            type: 'firewall',
            position: [0, 0, -0.8],
            label: 'Branch-FW',
            sublabel: '10.30.10.1 • NAT OK',
            status: 'healthy',
            statusText: p(lang, 'Healthy', 'ធម្មតា'),
            roleTitle: t('scene3d.roles.firewall.role'),
            roleDesc: t('scene3d.roles.firewall.desc'),
            learnerTip: t('scene3d.roles.firewall.tip'),
            liveStatusDetail: p(
              lang,
              'WAN link and NAT translations are healthy.',
              'ខ្សែ WAN និងមុខងារ NAT ដំណើរការធម្មតា។'
            ),
          },
          {
            id: 'dns-srv',
            type: 'dns',
            position: [3.6, 0, 2.6],
            label: 'Internal DNS Server',
            sublabel: fixed ? '10.30.10.5:53 UP' : '10.30.10.5:53 CRASHED',
            status: dnsStatus,
            statusText: fixed ? 'Port 53 OK' : p(lang, 'Service Down', 'សេវាគាំង'),
            roleTitle: t('scene3d.roles.dns.role'),
            roleDesc: t('scene3d.roles.dns.desc'),
            learnerTip: t('scene3d.roles.dns.tip'),
            liveStatusDetail: fixed
              ? p(
                  lang,
                  'DNS daemon restarted + secondary DNS configured in DHCP.',
                  'បានបើកសេវា DNS ឡើងវិញ និងបន្ថែម DNS បម្រុងទីពីរក្នុង DHCP។'
                )
              : p(
                  lang,
                  'named service crashed — UDP/TCP port 53 refuses queries, so hostnames cannot resolve.',
                  'សេវា named បានគាំង — ច្រក 53 បដិសេធសំណើ ទើបបកប្រែឈ្មោះវេបសាយមិនបាន។'
                ),
          },
          {
            id: 'sales-pc',
            type: 'pc',
            position: [-3.2, 0, 2.6],
            label: 'Sales Workstations',
            sublabel: fixed ? 'Web & CRM OK' : 'Teams OK / Web Fails',
            status: fixed ? 'healthy' : 'warning',
            statusText: fixed ? 'DNS OK' : p(lang, 'No DNS', 'ខូច DNS'),
            roleTitle: t('scene3d.roles.pc.role'),
            roleDesc: t('scene3d.roles.pc.desc'),
            learnerTip: t('scene3d.roles.pc.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Hostnames resolve normally.', 'ការបកប្រែឈ្មោះគេហទំព័រដំណើរការធម្មតា។')
              : p(
                  lang,
                  'Existing Teams call uses raw IP so it stays up, while browsers fail DNS lookups.',
                  'ការហៅ Teams ប្រើ IP ផ្ទាល់ទើបមិនដាច់ ចំណែកកម្មវិធីរុករកបើកវេបសាយមិនកើតព្រោះខូច DNS។'
                ),
          },
        ],
        links: [
          { from: 'isp-cloud', to: 'branch-fw', status: 'healthy', kind: 'data' },
          { from: 'branch-fw', to: 'sales-pc', status: 'healthy', kind: 'data' },
          { from: 'sales-pc', to: 'dns-srv', status: dnsStatus, kind: 'data', thick: true },
        ],
      }
    }

    case 'ticket-acl-block':
    default: {
      const aclStatus = fixed ? 'healthy' : 'fault'
      return {
        cameraKey: 'ticket-acl-block',
        cameraPosition: [0, 8.0, 12.5],
        defaultSelectedId: 'core-fw',
        nodes: [
          {
            id: 'wifi-ap',
            type: 'ap',
            position: [-4.2, 0, 1.5],
            label: 'Staff-WiFi Clients',
            sublabel: '10.20.40.0/24',
            status: fixed ? 'healthy' : 'warning',
            statusText: fixed ? 'HTTPS OK' : p(lang, '443 Timeout', 'ដាច់ 443'),
            roleTitle: t('scene3d.roles.ap.role'),
            roleDesc: t('scene3d.roles.ap.desc'),
            learnerTip: t('scene3d.roles.ap.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'TCP 443 handshake succeeds to HR-App.', 'ភ្ជាប់ TCP 443 ទៅ HR-App បានជោគជ័យ។')
              : p(
                  lang,
                  'DNS resolves 10.20.100.25, but TCP 443 packets are dropped at Core-FW.',
                  'DNS ស្គាល់ IP 10.20.100.25 ត្រឹមត្រូវ ប៉ុន្តែ Core-FW បិទកញ្ចប់ទិន្នន័យ TCP 443។'
                ),
          },
          {
            id: 'core-fw',
            type: 'firewall',
            position: [0, 0, 0],
            label: 'Core-FW (ACL Policy)',
            sublabel: fixed ? 'Rule 25: Permit 443' : 'Rule 30: Deny Shadows 40!',
            status: aclStatus,
            statusText: fixed ? p(lang, 'Permitted', 'អនុញ្ញាត') : p(lang, 'ACL Denied', 'ACL បិទ'),
            roleTitle: t('scene3d.roles.firewall.role'),
            roleDesc: t('scene3d.roles.firewall.desc'),
            learnerTip: t('scene3d.roles.firewall.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Permit TCP 443 rule sits above the deny rule.', 'វិធាន permit TCP 443 ស្ថិតនៅពីលើវិធាន deny។')
              : p(
                  lang,
                  'Rule 30 (deny ip) matched 318 packets before rule 40 (permit 443) could ever run.',
                  'វិធាន 30 (deny ip) បានបិទ 318 កញ្ចប់ មុនពេលវិធាន 40 (permit 443) អាចដំណើរការ។'
                ),
          },
          {
            id: 'hr-app',
            type: 'server',
            position: [4.2, 0, -1.5],
            label: 'HR-App Server',
            sublabel: '10.20.100.25:443',
            status: 'healthy',
            statusText: p(lang, 'Listening :443', 'បើក :443'),
            roleTitle: t('scene3d.roles.server.role'),
            roleDesc: t('scene3d.roles.server.desc'),
            learnerTip: t('scene3d.roles.server.tip'),
            liveStatusDetail: p(
              lang,
              'Nginx is listening on 0.0.0.0:443 and works from inside the Server VLAN.',
              'Nginx បើកស្តាប់លើច្រក 443 ធម្មតា និងប្រើបានពីក្នុង Server VLAN។'
            ),
          },
        ],
        links: [
          { from: 'wifi-ap', to: 'core-fw', status: aclStatus, kind: 'data', thick: true },
          { from: 'core-fw', to: 'hr-app', status: fixed ? 'healthy' : 'neutral', kind: 'data' },
        ],
      }
    }
  }
}

export function buildDevops3DScene(labId, previewFixed, t, lang = 'en') {
  const fixed = Boolean(previewFixed)

  switch (labId) {
    case 'devops-docker-bridge': {
      const upstreamStatus = fixed ? 'healthy' : 'fault'
      return {
        cameraKey: 'devops-docker-bridge',
        cameraPosition: [0, 7.5, 11.5],
        defaultSelectedId: 'proxy-container',
        nodes: [
          {
            id: 'browser-client',
            type: 'pc',
            position: [-4.2, 0, 1.2],
            label: p(lang, 'Developer Browser', 'កម្មវិធីរុករក'),
            sublabel: 'http://localhost:8080',
            status: fixed ? 'healthy' : 'warning',
            statusText: fixed ? '200 OK' : '502 Bad GW',
            roleTitle: t('scene3d.roles.pc.role'),
            roleDesc: t('scene3d.roles.pc.desc'),
            learnerTip: t('scene3d.roles.pc.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Receives 200 OK JSON from API via Nginx.', 'ទទួលបាន 200 OK JSON ពី API តាមរយៈ Nginx។')
              : p(lang, 'Receives 502 Bad Gateway from netcal_proxy.', 'ទទួលបានកំហុស 502 Bad Gateway ពី netcal_proxy។'),
          },
          {
            id: 'proxy-container',
            type: 'container',
            position: [0, 0, 0],
            label: 'netcal_proxy (Nginx)',
            sublabel: fixed ? 'proxy_pass api:3000' : 'proxy_pass localhost:3000!',
            status: upstreamStatus,
            statusText: fixed ? 'Up • OK' : '502 Upstream',
            roleTitle: t('scene3d.roles.container.role'),
            roleDesc: t('scene3d.roles.container.desc'),
            learnerTip: t('scene3d.roles.container.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Resolves `api` via Docker DNS (172.18.0.3:3000).', 'បកប្រែឈ្មោះ `api` តាម Docker DNS (172.18.0.3:3000)។')
              : p(lang, 'Connects to 127.0.0.1:3000 inside itself and gets Connection Refused.', 'ភ្ជាប់ទៅ 127.0.0.1:3000 ក្នុងខ្លួនឯង ទើបត្រូវបានបដិសេធ។'),
          },
          {
            id: 'api-container',
            type: 'container',
            position: [4.2, 0, -1.2],
            label: 'netcal_api (Node :3000)',
            sublabel: '172.18.0.3 • app-net',
            status: 'healthy',
            statusText: 'Listening :3000',
            roleTitle: t('scene3d.roles.container.role'),
            roleDesc: t('scene3d.roles.container.desc'),
            learnerTip: t('scene3d.roles.container.tip'),
            liveStatusDetail: p(lang, 'Healthy on Docker bridge `app-net` port 3000.', 'ដំណើរការល្អលើ Docker bridge `app-net` ច្រក 3000។'),
          },
        ],
        links: [
          { from: 'browser-client', to: 'proxy-container', status: 'healthy', kind: 'data' },
          { from: 'proxy-container', to: 'api-container', status: upstreamStatus, kind: 'data', thick: true },
        ],
      }
    }

    case 'devops-cicd-pipeline': {
      const stageStatus = fixed ? 'healthy' : 'fault'
      return {
        cameraKey: 'devops-cicd-pipeline',
        cameraPosition: [0, 8.0, 12.5],
        defaultSelectedId: 'ci-runner',
        nodes: [
          {
            id: 'git-repo',
            type: 'pc',
            position: [-4.8, 0, 0.8],
            label: p(lang, 'Git Repository', 'ឃ្លាំងកូដ Git'),
            sublabel: 'branch: main',
            status: fixed ? 'healthy' : 'warning',
            statusText: fixed ? 'Secrets Clean' : 'Secret Exposed!',
            roleTitle: t('scene3d.roles.pc.role'),
            roleDesc: t('scene3d.roles.pc.desc'),
            learnerTip: t('scene3d.roles.pc.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Uses ${{ secrets.API_TOKEN }} safely.', 'ប្រើ ${{ secrets.API_TOKEN }} ដោយសុវត្ថិភាព។')
              : p(lang, 'ci.yml contains hardcoded API_TOKEN in plaintext!', 'ci.yml មាន API_TOKEN សរសេរផ្ទាល់ជាអក្សរធម្មតា!'),
          },
          {
            id: 'ci-runner',
            type: 'pipeline',
            position: [-1.4, 0, -0.4],
            label: 'CI Runner (Ubuntu)',
            sublabel: fixed ? 'Lint ✅ Test ✅' : 'Test ❌ Missing JWT_SECRET',
            status: stageStatus,
            statusText: fixed ? 'Passed' : 'Stage 3 Failed',
            roleTitle: t('scene3d.roles.pipeline.role'),
            roleDesc: t('scene3d.roles.pipeline.desc'),
            learnerTip: t('scene3d.roles.pipeline.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'All unit tests pass and image builds cleanly.', 'Unit tests ទាំងអស់ឆ្លងកាត់ និង Build Image បានជោគជ័យ។')
              : p(lang, 'npm test exited with code 1 due to missing JWT_SECRET.', 'npm test បរាជ័យដោយសារខ្វះអថេរ JWT_SECRET។'),
          },
          {
            id: 'img-registry',
            type: 'registry',
            position: [2.0, 0, -0.4],
            label: 'Container Registry',
            sublabel: fixed ? 'netcal-api:v1.2.0' : 'Build Skipped',
            status: fixed ? 'healthy' : 'neutral',
            statusText: fixed ? 'Pushed' : 'Blocked',
            roleTitle: t('scene3d.roles.registry.role'),
            roleDesc: t('scene3d.roles.registry.desc'),
            learnerTip: t('scene3d.roles.registry.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Versioned image tagged and ready for deploy.', 'Image តាមកំណែត្រូវបានរក្សាទុករួចរាល់។')
              : p(lang, 'Blocked until unit tests pass.', 'ត្រូវបានរាំងស្ទះរហូតដល់ unit tests ឆ្លងកាត់។'),
          },
          {
            id: 'prod-node',
            type: 'server',
            position: [5.0, 0, 0.8],
            label: p(lang, 'Production Server', 'ម៉ាស៊ីនមេផលិតកម្ម'),
            sublabel: fixed ? 'Deployed v1.2.0' : 'Waiting for CI',
            status: fixed ? 'healthy' : 'neutral',
            statusText: fixed ? 'Live' : 'Pending',
            roleTitle: t('scene3d.roles.server.role'),
            roleDesc: t('scene3d.roles.server.desc'),
            learnerTip: t('scene3d.roles.server.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Running verified v1.2.0 build.', 'កំពុងដំណើរការកំណែ v1.2.0 ដែលបានផ្ទៀងផ្ទាត់។')
              : p(lang, 'Deployment halted by failed test stage.', 'ការ Deploy ត្រូវបានផ្អាកដោយសារ Test បរាជ័យ។'),
          },
        ],
        links: [
          { from: 'git-repo', to: 'ci-runner', status: stageStatus, kind: 'data', thick: true },
          { from: 'ci-runner', to: 'img-registry', status: fixed ? 'healthy' : 'fault', kind: 'data' },
          { from: 'img-registry', to: 'prod-node', status: fixed ? 'healthy' : 'neutral', kind: 'data' },
        ],
      }
    }

    case 'devops-k8s-service': {
      const svcStatus = fixed ? 'healthy' : 'fault'
      return {
        cameraKey: 'devops-k8s-service',
        cameraPosition: [0, 8.2, 12.5],
        defaultSelectedId: 'k8s-svc',
        nodes: [
          {
            id: 'k8s-ingress',
            type: 'cloud',
            position: [0, 0, -4.0],
            label: 'K8s Ingress',
            sublabel: 'HTTP :80',
            status: 'healthy',
            statusText: 'UP',
            roleTitle: t('scene3d.roles.cloud.role'),
            roleDesc: t('scene3d.roles.cloud.desc'),
            learnerTip: t('scene3d.roles.cloud.tip'),
            liveStatusDetail: p(lang, 'Forwards cluster requests to `web-svc:80`.', 'បញ្ជូនសំណើក្នុង Cluster ទៅកាន់ `web-svc:80`។'),
          },
          {
            id: 'k8s-svc',
            type: 'switch',
            position: [0, 0, -0.6],
            label: 'Service: web-svc',
            sublabel: fixed ? 'app=web-api • :8080' : 'app=web-frontend • :80!',
            status: svcStatus,
            statusText: fixed ? '3 Endpoints' : '0 Endpoints',
            roleTitle: t('scene3d.roles.switch.role'),
            roleDesc: t('scene3d.roles.switch.desc'),
            learnerTip: t('scene3d.roles.switch.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Selector matches all 3 Pods on targetPort 8080.', 'Selector ត្រូវនឹង Pods ទាំង ៣ លើ targetPort 8080។')
              : p(lang, 'Selector `app=web-frontend` matches 0 Pods, and targetPort 80 != 8080!', 'Selector `app=web-frontend` រក Pod មិនឃើញ និង targetPort 80 ខុសពី 8080!'),
          },
          {
            id: 'pod-1',
            type: 'k8sPod',
            position: [-3.4, 0, 3.0],
            label: 'web-deploy-2x9kp',
            sublabel: 'app=web-api • :8080',
            status: 'healthy',
            statusText: '1/1 Ready',
            roleTitle: t('scene3d.roles.k8sPod.role'),
            roleDesc: t('scene3d.roles.k8sPod.desc'),
            learnerTip: t('scene3d.roles.k8sPod.tip'),
            liveStatusDetail: p(lang, 'Pod is healthy and listening on 8080.', 'Pod ដំណើរការល្អ និងបើកស្តាប់លើ 8080។'),
          },
          {
            id: 'pod-2',
            type: 'k8sPod',
            position: [0, 0, 3.3],
            label: 'web-deploy-8m4lq',
            sublabel: 'app=web-api • :8080',
            status: 'healthy',
            statusText: '1/1 Ready',
            roleTitle: t('scene3d.roles.k8sPod.role'),
            roleDesc: t('scene3d.roles.k8sPod.desc'),
            learnerTip: t('scene3d.roles.k8sPod.tip'),
            liveStatusDetail: p(lang, 'Pod is healthy and listening on 8080.', 'Pod ដំណើរការល្អ និងបើកស្តាប់លើ 8080។'),
          },
          {
            id: 'pod-3',
            type: 'k8sPod',
            position: [3.4, 0, 3.0],
            label: 'web-deploy-q7n1z',
            sublabel: 'app=web-api • :8080',
            status: 'healthy',
            statusText: '1/1 Ready',
            roleTitle: t('scene3d.roles.k8sPod.role'),
            roleDesc: t('scene3d.roles.k8sPod.desc'),
            learnerTip: t('scene3d.roles.k8sPod.tip'),
            liveStatusDetail: p(lang, 'Pod is healthy and listening on 8080.', 'Pod ដំណើរការល្អ និងបើកស្តាប់លើ 8080។'),
          },
        ],
        links: [
          { from: 'k8s-ingress', to: 'k8s-svc', status: 'healthy', kind: 'data' },
          { from: 'k8s-svc', to: 'pod-1', status: svcStatus, kind: 'data' },
          { from: 'k8s-svc', to: 'pod-2', status: svcStatus, kind: 'data' },
          { from: 'k8s-svc', to: 'pod-3', status: svcStatus, kind: 'data' },
        ],
      }
    }

    case 'devops-linux-disk':
    default: {
      const diskStatus = fixed ? 'healthy' : 'fault'
      return {
        cameraKey: 'devops-linux-disk',
        cameraPosition: [0, 7.8, 11.5],
        defaultSelectedId: 'log-disk',
        nodes: [
          {
            id: 'nginx-edge',
            type: 'firewall',
            position: [-4.0, 0, 0.8],
            label: 'Nginx Edge Proxy',
            sublabel: fixed ? '200 OK' : '503 Service Unavail',
            status: fixed ? 'healthy' : 'warning',
            statusText: fixed ? 'Healthy' : '503 Error',
            roleTitle: t('scene3d.roles.firewall.role'),
            roleDesc: t('scene3d.roles.firewall.desc'),
            learnerTip: t('scene3d.roles.firewall.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Proxies requests cleanly to api.service.', 'បញ្ជូនសំណើទៅ api.service បានធម្មតា។')
              : p(lang, 'Upstream api.service is crash-looping.', 'សេវាកម្ម api.service កំពុងគាំងដដែលៗ។'),
          },
          {
            id: 'api-systemd',
            type: 'server',
            position: [0, 0, 0],
            label: 'systemd: api.service',
            sublabel: fixed ? 'Active (running)' : 'Crash-Loop (ENOSPC)',
            status: diskStatus,
            statusText: fixed ? 'Running' : 'Exit Code 1',
            roleTitle: t('scene3d.roles.server.role'),
            roleDesc: t('scene3d.roles.server.desc'),
            learnerTip: t('scene3d.roles.server.tip'),
            liveStatusDetail: fixed
              ? p(lang, 'Service restarted cleanly after freeing /var/log.', 'សេវាកម្មដំណើរការវិញក្រោយសម្អាត /var/log។')
              : p(lang, 'Node crashes on startup trying to open /var/log/api/app.log.', 'Node គាំងពេលចាប់ផ្តើមព្រោះមិនអាចសរសេរចូល /var/log/api/app.log។'),
          },
          {
            id: 'log-disk',
            type: 'registry',
            position: [4.0, 0, -0.8],
            label: '/var/log Partition',
            sublabel: fixed ? '12% Used (logrotate)' : '20G / 20G (100% FULL!)',
            status: diskStatus,
            statusText: fixed ? '12% Used' : '100% FULL',
            roleTitle: t('scene3d.roles.registry.role'),
            roleDesc: t('scene3d.roles.registry.desc'),
            learnerTip: t('scene3d.roles.registry.tip'),
            liveStatusDetail: fixed
              ? p(lang, '19.2G debug-trace.log truncated + logrotate active.', 'បានសម្អាត debug-trace.log 19.2G និងបើក logrotate។')
              : p(lang, '19.2G debug-trace.log exhausted 100% of /var/log!', 'ឯកសារ debug-trace.log ទំហំ 19.2G បានពេញភាគថាស /var/log 100%!'),
          },
        ],
        links: [
          { from: 'nginx-edge', to: 'api-systemd', status: diskStatus, kind: 'data' },
          { from: 'api-systemd', to: 'log-disk', status: diskStatus, kind: 'data', thick: true },
        ],
      }
    }
  }
}
