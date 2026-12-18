import * as THREE from 'three'

export const STATUS_COLORS = {
  healthy: 0x10b981, // emerald-500
  warning: 0xf59e0b, // amber-500
  fault: 0xf43f5e,   // rose-500
  neutral: 0x64748b, // slate-500
}

export function getStatusColor(status) {
  return STATUS_COLORS[status] ?? STATUS_COLORS.neutral
}

/**
 * Create a crisp high-DPI floating label sprite supporting English and Khmer text.
 */
export function createLabelSprite(title, subtitle = '', status = 'neutral', isDark = true) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const scale = 2
  const width = 340
  const height = subtitle ? 92 : 64
  canvas.width = width * scale
  canvas.height = height * scale
  ctx.scale(scale, scale)

  // Background pill
  const radius = 12
  ctx.beginPath()
  ctx.roundRect(4, 4, width - 8, height - 8, radius)
  ctx.fillStyle = isDark ? 'rgba(9, 9, 11, 0.88)' : 'rgba(255, 255, 255, 0.94)'
  ctx.fill()

  // Semantic border
  const borderColor =
    status === 'healthy'
      ? '#10b981'
      : status === 'warning'
        ? '#f59e0b'
        : status === 'fault'
          ? '#f43f5e'
          : isDark
            ? '#3f3f46'
            : '#d4d4d8'

  ctx.lineWidth = 2
  ctx.strokeStyle = borderColor
  ctx.stroke()

  // Status dot
  ctx.beginPath()
  ctx.arc(20, subtitle ? 26 : height / 2, 5, 0, Math.PI * 2)
  ctx.fillStyle = borderColor
  ctx.fill()

  // Title text
  ctx.fillStyle = isDark ? '#f4f4f5' : '#18181b'
  ctx.font = '600 15px "Kantumruy Pro", "Noto Sans Khmer", system-ui, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText(truncateText(ctx, title, width - 48), 34, subtitle ? 27 : height / 2)

  // Subtitle text (CIDR / watts / IP)
  if (subtitle) {
    ctx.fillStyle = isDark ? '#a1a1aa' : '#52525b'
    ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(truncateText(ctx, subtitle, width - 48), 34, 58)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  })

  const sprite = new THREE.Sprite(material)
  sprite.scale.set(subtitle ? 3.5 : 3.2, subtitle ? 0.95 : 0.65, 1)
  sprite.renderOrder = 10
  return sprite
}

function truncateText(ctx, text, maxWidth) {
  if (!text) return ''
  if (ctx.measureText(text).width <= maxWidth) return text
  let trimmed = text
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1)
  }
  return `${trimmed}…`
}

/**
 * Create a recognizable 3D procedural hardware mesh for networking learners.
 */
export function createDeviceMesh(node, isDark = true) {
  const group = new THREE.Group()
  const accent = getStatusColor(node.status)
  const bodyColor = isDark ? 0x27272a : 0xe4e4e7
  const darkMetal = isDark ? 0x18181b : 0xd4d4d8

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.45,
    metalness: 0.35,
  })
  const darkMat = new THREE.MeshStandardMaterial({
    color: darkMetal,
    roughness: 0.5,
    metalness: 0.4,
  })
  const glowMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  })

  switch (node.type) {
    case 'router': {
      const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.48, 28), bodyMat)
      puck.position.y = 0.24
      group.add(puck)

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 12, 32), glowMat)
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.49
      group.add(ring)

      // Dual antennas
      for (const offset of [-0.45, 0.45]) {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.75, 10), darkMat)
        ant.position.set(offset, 0.75, -0.35)
        group.add(ant)
      }
      break
    }

    case 'switch':
    case 'poeSwitch': {
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 1.15), bodyMat)
      chassis.position.y = 0.21
      group.add(chassis)

      // Front RJ45 port LEDs
      const portCount = 8
      for (let i = 0; i < portCount; i += 1) {
        const portColor =
          node.portStatuses?.[i] ? getStatusColor(node.portStatuses[i]) : accent
        const ledMat = new THREE.MeshStandardMaterial({
          color: portColor,
          emissive: portColor,
          emissiveIntensity: 0.85,
        })
        const port = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), ledMat)
        port.position.set(-0.84 + i * 0.24, 0.22, 0.58)
        group.add(port)
      }

      if (node.type === 'poeSwitch') {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.12), glowMat)
        bar.position.set(0, 0.45, 0)
        group.add(bar)
      }
      break
    }

    case 'firewall': {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.65), bodyMat)
      wall.position.y = 0.55
      group.add(wall)

      const shield = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.16, 0.68), glowMat)
      shield.position.y = 0.75
      group.add(shield)

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 0.8), darkMat)
      base.position.y = 0.07
      group.add(base)
      break
    }

    case 'ap': {
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 0.22, 24), bodyMat)
      dome.position.y = 0.14
      group.add(dome)

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 12, 28), glowMat)
      halo.rotation.x = Math.PI / 2
      halo.position.y = 0.28
      group.add(halo)

      const outerWave = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.025, 10, 32),
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45 })
      )
      outerWave.rotation.x = Math.PI / 2
      outerWave.position.y = 0.45
      group.add(outerWave)
      break
    }

    case 'camera': {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.25, 16), darkMat)
      stand.position.y = 0.125
      group.add(stand)

      const camBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.68, 18), bodyMat)
      camBody.rotation.x = Math.PI / 2
      camBody.position.set(0, 0.42, 0)
      group.add(camBody)

      const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 24), glowMat)
      lensRing.position.set(0, 0.42, 0.35)
      group.add(lensRing)
      break
    }

    case 'phone': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.65), bodyMat)
      base.position.y = 0.1
      group.add(base)

      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.06), glowMat)
      screen.rotation.x = -0.35
      screen.position.set(0.08, 0.28, -0.05)
      group.add(screen)

      const handset = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.62), darkMat)
      handset.position.set(-0.24, 0.25, 0)
      group.add(handset)
      break
    }

    case 'pc': {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 0.22, 14), darkMat)
      stand.position.y = 0.11
      group.add(stand)

      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.7, 0.1), bodyMat)
      frame.position.set(0, 0.56, 0)
      group.add(frame)

      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.04), glowMat)
      screen.position.set(0, 0.56, 0.05)
      group.add(screen)
      break
    }

    case 'printer': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.75), bodyMat)
      base.position.y = 0.225
      group.add(base)

      const paper = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.06, 0.35),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
      )
      paper.position.set(0, 0.48, -0.1)
      group.add(paper)

      const led = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.06), glowMat)
      led.position.set(0.28, 0.35, 0.38)
      group.add(led)
      break
    }

    case 'dns':
    case 'server': {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.35, 0.9), bodyMat)
      tower.position.y = 0.675
      group.add(tower)

      for (let i = 0; i < 3; i += 1) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.05), glowMat)
        strip.position.set(0, 0.35 + i * 0.34, 0.46)
        group.add(strip)
      }
      break
    }

    case 'cloud': {
      const cloudMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x3f3f46 : 0xe4e4e7,
        roughness: 0.5,
        transparent: true,
        opacity: 0.85,
      })
      const puffs = [
        [0, 0.45, 0, 0.55],
        [-0.45, 0.35, 0.1, 0.42],
        [0.48, 0.38, -0.05, 0.44],
        [0.1, 0.62, -0.15, 0.38],
      ]
      for (const [x, y, z, r] of puffs) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 16), cloudMat)
        puff.position.set(x, y, z)
        group.add(puff)
      }
      const core = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.03, 10, 28), glowMat)
      core.rotation.x = Math.PI / 2
      core.position.y = 0.12
      group.add(core)
      break
    }

    case 'subnet': {
      const r = node.radius || 1.25
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, 0.24, 6), bodyMat)
      pad.position.y = 0.12
      group.add(pad)

      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, 0.045, 10, 6), glowMat)
      rim.rotation.x = Math.PI / 2
      rim.rotation.z = Math.PI / 6
      rim.position.y = 0.25
      group.add(rim)

      // Mini host towers on the island to represent host capacity
      const count = Math.min(6, Math.max(1, node.miniHostCount || 3))
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2
        const dist = r * 0.48
        const mini = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), glowMat)
        mini.position.set(Math.cos(angle) * dist, 0.38, Math.sin(angle) * dist)
        group.add(mini)
      }
      break
    }

    case 'container': {
      // Ribbed shipping-container style Docker runtime block
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.85, 0.9), bodyMat)
      box.position.y = 0.425
      group.add(box)

      for (let i = -2; i <= 2; i += 1) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.87, 0.94), darkMat)
        rib.position.set(i * 0.26, 0.43, 0)
        group.add(rib)
      }

      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 0.94), glowMat)
      strip.position.y = 0.88
      group.add(strip)
      break
    }

    case 'pipeline': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.36, 8), bodyMat)
      base.position.y = 0.18
      group.add(base)

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.08, 12, 24), glowMat)
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.42
      group.add(ring)

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowMat)
      core.position.y = 0.72
      group.add(core)
      break
    }

    case 'registry': {
      for (let i = 0; i < 3; i += 1) {
        const layer = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.95), bodyMat)
        layer.position.y = 0.16 + i * 0.34
        group.add(layer)

        const led = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.05), glowMat)
        led.position.set(0, 0.16 + i * 0.34, 0.49)
        group.add(led)
      }
      break
    }

    case 'k8sPod': {
      const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.52, 6), bodyMat)
      hex.position.y = 0.26
      group.add(hex)

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 6), glowMat)
      rim.rotation.x = Math.PI / 2
      rim.position.y = 0.54
      group.add(rim)

      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), glowMat)
      cube.position.y = 0.74
      group.add(cube)
      break
    }

    default: {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.9), bodyMat)
      box.position.y = 0.3
      group.add(box)
    }
  }

  // Selection ring (hidden unless selected)
  const selectRingRadius = node.type === 'subnet' ? (node.radius || 1.25) + 0.28 : 1.35
  const selectRing = new THREE.Mesh(
    new THREE.RingGeometry(selectRingRadius - 0.08, selectRingRadius, 36),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    })
  )
  selectRing.rotation.x = -Math.PI / 2
  selectRing.position.y = 0.03
  selectRing.name = 'selection-ring'
  selectRing.visible = false
  group.add(selectRing)

  // Floating 3D label above the device
  const label = createLabelSprite(node.label, node.sublabel || '', node.status, isDark)
  label.position.set(0, node.type === 'server' || node.type === 'dns' ? 2.15 : 1.65, 0)
  group.add(label)

  group.position.set(node.position[0], node.position[1], node.position[2])
  group.userData = { nodeId: node.id }
  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.nodeId = node.id
    }
  })

  return group
}
