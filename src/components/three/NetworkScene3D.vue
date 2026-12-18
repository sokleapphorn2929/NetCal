<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  RotateCcw,
  Play,
  Pause,
  Box,
  Info,
  Wrench,
  AlertTriangle,
  Maximize2,
  Minimize2,
  Terminal,
  Trash2,
} from 'lucide-vue-next'
import { useTheme } from '../../composables/useTheme'
import { useI18n } from '../../composables/useI18n'
import { createDeviceMesh, getStatusColor } from '../../utils/network3dModels'
import StatusBadge from '../layout/StatusBadge.vue'

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  sceneData: {
    type: Object,
    required: true, // { nodes: [], links: [], cameraPosition?: [x,y,z] }
  },
  allowFixedPreview: {
    type: Boolean,
    default: false,
  },
  previewFixed: {
    type: Boolean,
    default: false,
  },
  terminalConfig: {
    type: Object,
    default: null, // { key, quickCommands, execute }
  },
})

const emit = defineEmits(['update:previewFixed'])

const { isDark } = useTheme()
const { t } = useI18n()

const containerRef = ref(null)
const terminalScrollRef = ref(null)
const selectedNodeId = ref('')
const isAnimating = ref(true)
const isFullscreen = ref(false)
const sidebarTab = ref('guide')
const terminalInput = ref('')
const terminalHistoryMap = ref({})
const webglSupported = ref(true)

let renderer = null
let scene = null
let camera = null
let controls = null
let resizeObserver = null
let animFrameId = null
let sceneGroup = null
let gridHelper = null
const animatedPackets = []
const nodeGroupMap = new Map()
const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
let pointerDownPos = { x: 0, y: 0 }

const selectedNode = computed(() => {
  const list = props.sceneData?.nodes || []
  return list.find((n) => n.id === selectedNodeId.value) || list[0] || null
})

const terminalKey = computed(() => {
  const k = props.terminalConfig?.key
  return typeof k === 'function' ? k() : k || 'default'
})

const quickCommands = computed(() => {
  const q = props.terminalConfig?.quickCommands
  return typeof q === 'function' ? q() : q || []
})

const currentTerminalHistory = computed(
  () => terminalHistoryMap.value[terminalKey.value] || []
)

function toggleFullscreen() {
  isFullscreen.value = !isFullscreen.value
  if (isFullscreen.value && props.terminalConfig) {
    sidebarTab.value = 'terminal'
  }
}

function toggleTerminalTab() {
  if (!props.terminalConfig) return
  sidebarTab.value = sidebarTab.value === 'terminal' ? 'guide' : 'terminal'
}

function appendTerminalEntry(cmd, output, isError = false) {
  const k = terminalKey.value
  const prev = terminalHistoryMap.value[k] || []
  terminalHistoryMap.value = {
    ...terminalHistoryMap.value,
    [k]: [...prev, { cmd, output, isError }],
  }
  nextTick(() => {
    if (terminalScrollRef.value) {
      terminalScrollRef.value.scrollTop = terminalScrollRef.value.scrollHeight
    }
  })
}

function clearTerminal() {
  terminalHistoryMap.value = {
    ...terminalHistoryMap.value,
    [terminalKey.value]: [],
  }
}

function runTerminalCommand(rawCmd) {
  const trimmed = (rawCmd || '').trim()
  if (!trimmed) return
  const lower = trimmed.toLowerCase()

  if (lower === 'clear' || lower === 'cls') {
    clearTerminal()
    terminalInput.value = ''
    return
  }

  if (lower === 'exit' || lower === 'quit') {
    isFullscreen.value = false
    terminalInput.value = ''
    return
  }

  if (lower === 'camera reset') {
    resetCamera()
    appendTerminalEntry(trimmed, '[3D] Camera reset to default angle.')
    terminalInput.value = ''
    return
  }

  if (lower === 'flow pause') {
    isAnimating.value = false
    appendTerminalEntry(trimmed, '[3D] Packet/power animation paused.')
    terminalInput.value = ''
    return
  }

  if (lower === 'flow play') {
    isAnimating.value = true
    appendTerminalEntry(trimmed, '[3D] Packet/power animation resumed.')
    terminalInput.value = ''
    return
  }

  const result = props.terminalConfig?.execute?.(trimmed)
  if (result) {
    if (lower === 'help' || lower === '?') {
      appendTerminalEntry(
        trimmed,
        `${result.output}\n\n3D Viewport Commands:\n  camera reset  |  flow pause  |  flow play  |  clear  |  exit`,
        false
      )
    } else {
      appendTerminalEntry(trimmed, result.output, Boolean(result.isError))
    }
  } else {
    appendTerminalEntry(trimmed, t('devops.unknownCmd'), true)
  }
  terminalInput.value = ''
}

function onKeyDown(e) {
  if (e.key === 'Escape' && isFullscreen.value) {
    isFullscreen.value = false
  }
}

function statusVariant(status) {
  if (status === 'fault') return 'rose'
  if (status === 'warning') return 'amber'
  if (status === 'healthy') return 'emerald'
  return 'neutral'
}

function defaultCameraPos() {
  return props.sceneData?.cameraPosition || [0, 8.5, 12.5]
}

function resetCamera() {
  if (!camera || !controls) return
  const [x, y, z] = defaultCameraPos()
  camera.position.set(x, y, z)
  controls.target.set(0, 0.3, 0)
  controls.update()
}

function disposeObject3D(obj) {
  obj.traverse((child) => {
    if (child.geometry) child.geometry.dispose()
    if (child.material) {
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => {
          if (m.map) m.map.dispose()
          m.dispose()
        })
      } else {
        if (child.material.map) child.material.map.dispose()
        child.material.dispose()
      }
    }
  })
}

function rebuildSceneGraph() {
  if (!scene || !sceneGroup) return

  // Clear previous graph
  while (sceneGroup.children.length > 0) {
    const child = sceneGroup.children[0]
    sceneGroup.remove(child)
    disposeObject3D(child)
  }
  animatedPackets.length = 0
  nodeGroupMap.clear()

  // Update background & grid for light/dark theme
  scene.background = new THREE.Color(isDark.value ? 0x09090b : 0xf4f4f5)
  if (gridHelper) {
    scene.remove(gridHelper)
    disposeObject3D(gridHelper)
  }
  gridHelper = new THREE.GridHelper(
    28,
    28,
    isDark.value ? 0x27272a : 0xd4d4d8,
    isDark.value ? 0x18181b : 0xe4e4e7
  )
  gridHelper.position.y = 0
  scene.add(gridHelper)

  const nodes = props.sceneData?.nodes || []
  const links = props.sceneData?.links || []
  const nodeLookup = new Map(nodes.map((n) => [n.id, n]))

  // Build 3D device nodes
  for (const node of nodes) {
    const meshGroup = createDeviceMesh(node, isDark.value)
    sceneGroup.add(meshGroup)
    nodeGroupMap.set(node.id, meshGroup)
  }

  // Build 3D cables + animated packet/power pulses
  for (const link of links) {
    const fromNode = nodeLookup.get(link.from)
    const toNode = nodeLookup.get(link.to)
    if (!fromNode || !toNode) continue

    const start = new THREE.Vector3(fromNode.position[0], 0.28, fromNode.position[2])
    const end = new THREE.Vector3(toNode.position[0], 0.28, toNode.position[2])
    const mid = start.clone().lerp(end, 0.5)
    const dist = start.distanceTo(end)
    mid.y += Math.min(1.4, Math.max(0.35, dist * 0.14))

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end)
    const linkColor = getStatusColor(link.status || 'healthy')
    const tubeGeo = new THREE.TubeGeometry(curve, 24, link.thick ? 0.065 : 0.045, 8, false)
    const tubeMat = new THREE.MeshStandardMaterial({
      color: linkColor,
      emissive: linkColor,
      emissiveIntensity: link.status === 'fault' ? 0.25 : 0.4,
      transparent: true,
      opacity: link.status === 'fault' ? 0.55 : 0.85,
      roughness: 0.4,
    })
    const tube = new THREE.Mesh(tubeGeo, tubeMat)
    sceneGroup.add(tube)

    // Animated pulses along cable
    if (link.status === 'fault') {
      // Blocked marker floating near midpoint
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 0),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      )
      const pt = curve.getPoint(0.55)
      marker.position.copy(pt)
      sceneGroup.add(marker)
      animatedPackets.push({
        mesh: marker,
        curve,
        progress: 0.1,
        speed: 0.35,
        blocked: true,
      })
    } else {
      const pulseCount = link.status === 'warning' ? 1 : 2
      for (let i = 0; i < pulseCount; i += 1) {
        const packet = new THREE.Mesh(
          new THREE.SphereGeometry(link.kind === 'power' ? 0.11 : 0.095, 10, 10),
          new THREE.MeshBasicMaterial({ color: linkColor })
        )
        sceneGroup.add(packet)
        animatedPackets.push({
          mesh: packet,
          curve,
          progress: i / pulseCount,
          speed: link.status === 'warning' ? 0.25 : 0.45,
          blocked: false,
        })
      }
    }
  }

  // Ensure selectedNodeId stays valid
  if (!nodes.some((n) => n.id === selectedNodeId.value)) {
    selectedNodeId.value = props.sceneData?.defaultSelectedId || nodes[0]?.id || ''
  }
  updateSelectionRings()
}

function updateSelectionRings() {
  for (const [id, group] of nodeGroupMap.entries()) {
    const ring = group.getObjectByName('selection-ring')
    if (ring) {
      ring.visible = id === selectedNodeId.value
    }
  }
}

function onPointerDown(e) {
  pointerDownPos = { x: e.clientX, y: e.clientY }
}

function onPointerUp(e) {
  const dx = e.clientX - pointerDownPos.x
  const dy = e.clientY - pointerDownPos.y
  if (Math.hypot(dx, dy) > 6) return // Ignore orbit drags

  if (!containerRef.value || !camera || !sceneGroup) return
  const rect = containerRef.value.getBoundingClientRect()
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(pointer, camera)
  const hits = raycaster.intersectObjects(sceneGroup.children, true)
  const hitWithId = hits.find((h) => h.object?.userData?.nodeId)
  if (hitWithId) {
    selectedNodeId.value = hitWithId.object.userData.nodeId
    updateSelectionRings()
  }
}

function initThree() {
  if (!containerRef.value) return
  try {
    const width = containerRef.value.clientWidth || 640
    const height = containerRef.value.clientHeight || 360

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height)
    containerRef.value.appendChild(renderer.domElement)

    scene = new THREE.Scene()
    sceneGroup = new THREE.Group()
    scene.add(sceneGroup)

    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100)
    const [cx, cy, cz] = defaultCameraPos()
    camera.position.set(cx, cy, cz)

    controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.maxPolarAngle = Math.PI / 2.15
    controls.minDistance = 4
    controls.maxDistance = 26
    controls.target.set(0, 0.3, 0)

    const ambient = new THREE.AmbientLight(0xffffff, 0.78)
    scene.add(ambient)

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.1)
    dirLight.position.set(8, 14, 10)
    scene.add(dirLight)

    const fillLight = new THREE.DirectionalLight(0x94a3b8, 0.45)
    fillLight.position.set(-8, 6, -6)
    scene.add(fillLight)

    rebuildSceneGraph()

    resizeObserver = new ResizeObserver((entries) => {
      if (!renderer || !camera || !entries[0]) return
      const { width: w, height: h } = entries[0].contentRect
      if (w > 0 && h > 0) {
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
    })
    resizeObserver.observe(containerRef.value)

    let lastTime = performance.now()
    const tick = (now) => {
      animFrameId = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      if (isAnimating.value) {
        for (const item of animatedPackets) {
          if (item.blocked) {
            // Moves partway then stops & pulses red at fault point
            item.progress = (item.progress + dt * item.speed) % 0.55
            const pt = item.curve.getPoint(item.progress)
            item.mesh.position.copy(pt)
            item.mesh.rotation.y += dt * 2.5
          } else {
            item.progress = (item.progress + dt * item.speed) % 1
            const pt = item.curve.getPoint(item.progress)
            item.mesh.position.copy(pt)
          }
        }
      }

      controls.update()
      renderer.render(scene, camera)
    }
    animFrameId = requestAnimationFrame(tick)
  } catch {
    webglSupported.value = false
  }
}

watch(
  () => [props.sceneData, isDark.value],
  () => {
    rebuildSceneGraph()
  },
  { deep: true }
)

watch(
  () => props.sceneData?.cameraKey,
  () => {
    resetCamera()
  }
)

watch(isFullscreen, (full) => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = full ? 'hidden' : ''
  }
})

onMounted(() => {
  initThree()
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown)
  }
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = ''
  }
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', onKeyDown)
  }
  if (animFrameId) cancelAnimationFrame(animFrameId)
  if (resizeObserver) resizeObserver.disconnect()
  if (controls) controls.dispose()
  if (sceneGroup) disposeObject3D(sceneGroup)
  if (gridHelper) disposeObject3D(gridHelper)
  if (renderer) {
    renderer.dispose()
    renderer.domElement?.remove()
  }
})
</script>

<template>
  <section
    class="bg-white dark:bg-zinc-900 overflow-hidden"
    :class="
      isFullscreen
        ? 'fixed inset-0 z-50 flex flex-col'
        : 'rounded-xl border border-zinc-200 dark:border-zinc-800'
    "
  >
    <!-- Toolbar -->
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3 shrink-0">
      <div class="flex items-start gap-2.5">
        <div class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
          <Box class="h-3.5 w-3.5 text-emerald-500" />
        </div>
        <div>
          <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-200">
            {{ title }}
          </h3>
          <p v-if="subtitle" class="text-xs text-zinc-500 mt-0.5">
            {{ subtitle }}
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-if="allowFixedPreview"
          type="button"
          @click="emit('update:previewFixed', !previewFixed)"
          class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
          :class="
            previewFixed
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
          "
        >
          <Wrench v-if="previewFixed" class="h-3.5 w-3.5" />
          <AlertTriangle v-else class="h-3.5 w-3.5" />
          {{ previewFixed ? t('scene3d.viewFixedState') : t('scene3d.viewFaultState') }}
        </button>

        <button
          v-if="terminalConfig"
          type="button"
          @click="toggleTerminalTab"
          class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
          :class="
            sidebarTab === 'terminal'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          "
        >
          <Terminal class="h-3 w-3" />
          {{ t('scene3d.terminalToggle') }}
        </button>

        <button
          type="button"
          @click="isAnimating = !isAnimating"
          class="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <Pause v-if="isAnimating" class="h-3 w-3" />
          <Play v-else class="h-3 w-3" />
          {{ isAnimating ? t('scene3d.toggleMotion') : t('scene3d.resumeMotion') }}
        </button>

        <button
          type="button"
          @click="resetCamera"
          class="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <RotateCcw class="h-3 w-3" />
          {{ t('scene3d.resetCamera') }}
        </button>

        <button
          type="button"
          @click="toggleFullscreen"
          class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
          :class="
            isFullscreen
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20'
              : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          "
        >
          <Minimize2 v-if="isFullscreen" class="h-3 w-3" />
          <Maximize2 v-else class="h-3 w-3" />
          {{ isFullscreen ? t('scene3d.exitFullscreen') : t('scene3d.fullscreen') }}
        </button>
      </div>
    </div>

    <!-- 3D Canvas + Sidebar (Device Guide / Config Terminal) -->
    <div
      class="grid grid-cols-1 lg:grid-cols-12"
      :class="isFullscreen ? 'flex-1 min-h-0' : ''"
    >
      <div
        class="lg:col-span-8 relative"
        :class="isFullscreen ? 'h-[48vh] lg:h-full min-h-0' : ''"
      >
        <div
          v-if="webglSupported"
          ref="containerRef"
          @pointerdown="onPointerDown"
          @pointerup="onPointerUp"
          class="w-full cursor-grab active:cursor-grabbing select-none"
          :class="isFullscreen ? 'h-full' : 'h-[310px] sm:h-[360px]'"
        />
        <div
          v-else
          class="flex items-center justify-center bg-zinc-100 dark:bg-zinc-950 p-6 text-center text-xs text-zinc-500"
          :class="isFullscreen ? 'h-full' : 'h-[310px]'"
        >
          {{ t('scene3d.webglFallback') }}
        </div>

        <!-- Bottom Legend Overlay -->
        <div class="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-sm px-2.5 py-1 text-[11px] text-zinc-700 dark:text-zinc-300">
            <span class="inline-flex items-center gap-1.5">
              <span class="h-2 w-2 rounded-full bg-emerald-500" />
              {{ t('scene3d.legendHealthy') }}
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="h-2 w-2 rounded-full bg-amber-500" />
              {{ t('scene3d.legendWarning') }}
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="h-2 w-2 rounded-full bg-rose-500" />
              {{ t('scene3d.legendFault') }}
            </span>
          </div>

          <span class="hidden sm:inline-block rounded-lg border border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-sm px-2.5 py-1 text-[11px] text-zinc-500">
            {{ isFullscreen ? t('scene3d.escHint') : t('scene3d.clickHint') }}
          </span>
        </div>
      </div>

      <!-- Right / Bottom Panel: Config Terminal + Beginner Device Guide -->
      <div
        class="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/70 flex flex-col min-h-0"
        :class="isFullscreen ? 'h-[42vh] lg:h-full' : ''"
      >
        <!-- Panel Switcher Tabs when Terminal Config is available -->
        <div
          v-if="terminalConfig"
          class="flex items-center gap-1 border-b border-zinc-200 dark:border-zinc-800 px-3 py-2 shrink-0"
        >
          <button
            type="button"
            @click="sidebarTab = 'terminal'"
            class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
            :class="
              sidebarTab === 'terminal'
                ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            "
          >
            <Terminal class="h-3.5 w-3.5 text-emerald-500" />
            {{ t('scene3d.terminalTab') }}
          </button>

          <button
            type="button"
            @click="sidebarTab = 'guide'"
            class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
            :class="
              sidebarTab === 'guide'
                ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            "
          >
            <Info class="h-3.5 w-3.5 text-emerald-500" />
            {{ t('scene3d.guideTab') }}
          </button>
        </div>

        <!-- Config Terminal Tab -->
        <div
          v-if="terminalConfig && sidebarTab === 'terminal'"
          class="flex-1 min-h-0 flex flex-col p-3 gap-2.5"
        >
          <div class="flex flex-wrap items-center justify-between gap-1.5 shrink-0">
            <p class="text-[11px] text-zinc-500 leading-snug">
              {{ t('scene3d.terminalPromptHint') }}
            </p>
            <button
              v-if="currentTerminalHistory.length > 0"
              type="button"
              @click="clearTerminal"
              class="inline-flex items-center gap-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              <Trash2 class="h-3 w-3" />
              {{ t('devops.clearBtn') }}
            </button>
          </div>

          <div class="flex flex-wrap gap-1 shrink-0 max-h-20 overflow-y-auto">
            <button
              v-for="cmd in quickCommands"
              :key="cmd"
              type="button"
              @click="runTerminalCommand(cmd)"
              class="inline-flex items-center gap-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-700 dark:text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              <Play class="h-2.5 w-2.5 text-emerald-500" />
              {{ cmd }}
            </button>
          </div>

          <div
            ref="terminalScrollRef"
            class="flex-1 min-h-[140px] rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 font-mono text-[11px] leading-relaxed text-zinc-200 overflow-y-auto space-y-2.5"
          >
            <div v-if="currentTerminalHistory.length === 0" class="text-zinc-500">
              netcal-3d:~$ # {{ t('scene3d.terminalPromptHint') }}
            </div>
            <div v-for="(entry, idx) in currentTerminalHistory" :key="idx" class="space-y-1">
              <div class="text-emerald-400">
                <span class="text-zinc-500">netcal-3d:~$</span> {{ entry.cmd }}
              </div>
              <pre
                class="whitespace-pre-wrap break-words"
                :class="entry.isError ? 'text-amber-400' : 'text-zinc-200'"
              >{{ entry.output }}</pre>
            </div>
          </div>

          <form @submit.prevent="runTerminalCommand(terminalInput)" class="flex gap-1.5 shrink-0">
            <div class="relative flex-1">
              <span class="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-emerald-500">
                $
              </span>
              <input
                v-model="terminalInput"
                type="text"
                :placeholder="t('scene3d.terminalPlaceholder')"
                class="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-6 pr-2.5 py-1.5 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              class="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer shrink-0"
            >
              {{ t('devops.runBtn') }}
            </button>
          </form>
        </div>

        <!-- Beginner Device Guide Tab -->
        <div
          v-else
          class="flex-1 overflow-y-auto p-4 flex flex-col justify-between gap-3"
        >
          <div v-if="selectedNode" class="space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  {{ t('scene3d.deviceRoleLabel') }}
                </div>
                <h4 class="mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {{ selectedNode.label }}
                </h4>
                <div v-if="selectedNode.sublabel" class="font-mono text-[11px] text-zinc-500">
                  {{ selectedNode.sublabel }}
                </div>
              </div>
              <StatusBadge
                :variant="statusVariant(selectedNode.status)"
                :label="selectedNode.statusText || selectedNode.status"
              />
            </div>

            <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 space-y-1.5">
              <div class="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                {{ selectedNode.roleTitle }}
              </div>
              <p class="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {{ selectedNode.roleDesc }}
              </p>
            </div>

            <div v-if="selectedNode.liveStatusDetail" class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
              <div class="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                {{ t('scene3d.statusLabel') }}
              </div>
              <p class="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                {{ selectedNode.liveStatusDetail }}
              </p>
            </div>

            <div class="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3">
              <div class="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
                <Info class="h-3.5 w-3.5" />
                {{ t('scene3d.tipLabel') }}
              </div>
              <p class="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                {{ selectedNode.learnerTip }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
