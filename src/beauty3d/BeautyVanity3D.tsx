import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Product } from '../store'
import { fa } from '../jalali'
import {
  buildProductLabelTexture,
  createCosmeticBottleGroup,
  createMarbleTableTextures,
  detectSoftwareWebGL,
  loadCorsImage,
  type BuiltBottleResult,
} from './bottleBuilder'
import {
  clampDeskPosition,
  computeDeskLayout,
  kindOfProduct,
  type DeskArrangeMode,
} from './beautyDeskLayout'

type CameraPreset = 'overview' | 'focus' | 'top'
type LightMood = 'midnight' | 'daylight' | 'candle'

interface BottleSlot {
  id: string
  product: Product
  built: BuiltBottleResult
  labelTex: THREE.CanvasTexture
  imgKey: string
  targetX: number
  targetZ: number
  targetRotY: number
  targetScale: number
}

interface BeautyVanity3DProps {
  products: Product[]
  selectedId: string | null
  amIds: string[]
  pmIds: string[]
  onSelect: (id: string | null) => void
  onMoveProduct: (id: string, pos: { x: number; z: number }) => void
  onResetPositions: () => void
  onFindPhoto?: (product: Product) => void
  onBulkFindPhotos?: () => void
  bulkPhotoBusy?: boolean
  photoFetchingId?: string | null
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [0, 2.05, 3.65], target: [0, 0.36, -0.05] },
  focus: { pos: [0.45, 0.88, 1.48], target: [0, 0.32, 0] },
  top: { pos: [0, 3.85, 1.35], target: [0, 0.1, 0] },
}

const MOOD_COLORS: Record<LightMood, { bg: number; key: number; keyInt: number; hemiSky: number; rim: number }> = {
  midnight: { bg: 0x160b29, key: 0xffe4c4, keyInt: 1.6, hemiSky: 0xcdb4ff, rim: 0xff9ed2 },
  daylight: { bg: 0x2a1e3e, key: 0xfff8ee, keyInt: 1.9, hemiSky: 0xe6efff, rim: 0xcce4ff },
  candle: { bg: 0x1b0d24, key: 0xffbe7b, keyInt: 1.55, hemiSky: 0xb998e0, rim: 0xffb347 },
}

export default function BeautyVanity3D({
  products,
  selectedId,
  amIds,
  pmIds,
  onSelect,
  onMoveProduct,
  onResetPositions,
  onFindPhoto,
  onBulkFindPhotos,
  bulkPhotoBusy,
  photoFetchingId,
}: BeautyVanity3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const [arrangeMode, setArrangeMode] = useState<DeskArrangeMode>('curved')
  const [arrangeDrag, setArrangeDrag] = useState(false)
  const [camPreset, setCamPreset] = useState<CameraPreset>('overview')
  const [mood, setMood] = useState<LightMood>('midnight')
  const [dockCollapsed, setDockCollapsed] = useState(false)
  const [webglReady, setWebglReady] = useState(true)

  // Latest props & callbacks in refs so the WebGLRenderer & scene stay mounted cleanly
  const propsRef = useRef({
    products,
    selectedId,
    amIds,
    pmIds,
    arrangeMode,
    arrangeDrag,
    onSelect,
    onMoveProduct,
  })
  propsRef.current = {
    products,
    selectedId,
    amIds,
    pmIds,
    arrangeMode,
    arrangeDrag,
    onSelect,
    onMoveProduct,
  }

  const sceneApiRef = useRef<{
    syncProducts: () => void
    setCameraPreset: (p: CameraPreset) => void
    setMood: (m: LightMood) => void
  } | null>(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const isSoftwareGl = detectSoftwareWebGL()
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      })
    } catch {
      setWebglReady(false)
      return
    }

    const w = Math.max(300, container.clientWidth || 720)
    const h = Math.max(260, container.clientHeight || 390)
    renderer.setSize(w, h)
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.shadowMap.enabled = !isSoftwareGl
    renderer.shadowMap.type = THREE.PCFSoftShadowMap

    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(MOOD_COLORS.midnight.bg)
    scene.fog = new THREE.FogExp2(MOOD_COLORS.midnight.bg, 0.085)

    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 40)
    camera.position.set(...CAMERA_PRESETS.overview.pos)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = !isSoftwareGl
    controls.dampingFactor = 0.06
    controls.minDistance = 0.95
    controls.maxDistance = 6.2
    controls.minPolarAngle = 0.18
    controls.maxPolarAngle = Math.PI * 0.47
    controls.target.set(...CAMERA_PRESETS.overview.target)

    // Balanced 3-point warm/cool studio rig (<= 1 shadow caster)
    const hemi = new THREE.HemisphereLight(MOOD_COLORS.midnight.hemiSky, 0x24133a, 0.85)
    scene.add(hemi)

    const keyLight = new THREE.DirectionalLight(MOOD_COLORS.midnight.key, MOOD_COLORS.midnight.keyInt)
    keyLight.position.set(2.4, 4.2, 2.8)
    keyLight.castShadow = !isSoftwareGl
    keyLight.shadow.mapSize.set(1024, 1024)
    keyLight.shadow.camera.near = 0.5
    keyLight.shadow.camera.far = 12
    keyLight.shadow.camera.left = -3.4
    keyLight.shadow.camera.right = 3.4
    keyLight.shadow.camera.top = 2.6
    keyLight.shadow.camera.bottom = -2.6
    keyLight.shadow.bias = -0.0005
    keyLight.shadow.normalBias = 0.02
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(MOOD_COLORS.midnight.rim, 1.05)
    rimLight.position.set(-2.6, 2.2, -2.4)
    scene.add(rimLight)

    // ─── Luxury Vanity Desk Set (Grounded top surface at y = 0) ───────────
    const setGeos: THREE.BufferGeometry[] = []
    const setMats: THREE.Material[] = []
    const { colorMap: marbleColor, bumpMap: marbleBump } = createMarbleTableTextures()
    marbleColor.anisotropy = renderer.capabilities.getMaxAnisotropy()

    const deskTopGeo = new THREE.BoxGeometry(5.8, 0.14, 2.6)
    setGeos.push(deskTopGeo)
    const deskTopMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: marbleColor,
      bumpMap: marbleBump,
      bumpScale: 0.012,
      roughness: 0.24,
      metalness: 0.08,
    })
    setMats.push(deskTopMat)
    const deskTop = new THREE.Mesh(deskTopGeo, deskTopMat)
    deskTop.position.set(0, -0.07, 0)
    deskTop.receiveShadow = !isSoftwareGl
    scene.add(deskTop)

    // Walnut & brushed brass edge trim
    const apronGeo = new THREE.BoxGeometry(5.86, 0.1, 2.66)
    setGeos.push(apronGeo)
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9a76a,
      metalness: 0.88,
      roughness: 0.22,
    })
    setMats.push(brassMat)
    const apron = new THREE.Mesh(apronGeo, brassMat)
    apron.position.set(0, -0.14, 0)
    scene.add(apron)

    // Velvet organizer tray on right flank of table (for AM/hero serums vibe)
    const trayGeo = new THREE.BoxGeometry(1.45, 0.025, 0.95)
    setGeos.push(trayGeo)
    const trayMat = new THREE.MeshStandardMaterial({
      color: 0x3b1f5e,
      roughness: 0.82,
      metalness: 0.04,
    })
    setMats.push(trayMat)
    const tray = new THREE.Mesh(trayGeo, trayMat)
    tray.position.set(1.65, 0.013, 0.15)
    tray.receiveShadow = !isSoftwareGl
    scene.add(tray)

    const trayRimGeo = new THREE.BoxGeometry(1.5, 0.032, 1.0)
    setGeos.push(trayRimGeo)
    const trayRim = new THREE.Mesh(trayRimGeo, brassMat)
    trayRim.position.set(1.65, 0.008, 0.15)
    scene.add(trayRim)

    // Arched vanity mirror behind the desk
    const mirrorGroup = new THREE.Group()
    mirrorGroup.position.set(0, 0, -1.16)
    const mirFrameGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.08, 32, 1, false, -Math.PI * 0.5, Math.PI)
    setGeos.push(mirFrameGeo)
    const mirOuter = new THREE.Mesh(mirFrameGeo, brassMat)
    mirOuter.rotation.x = Math.PI / 2
    mirOuter.position.y = 0.85
    mirrorGroup.add(mirOuter)

    const mirBaseGeo = new THREE.BoxGeometry(1.9, 0.85, 0.08)
    setGeos.push(mirBaseGeo)
    const mirBase = new THREE.Mesh(mirBaseGeo, brassMat)
    mirBase.position.y = 0.425
    mirrorGroup.add(mirBase)

    const glassMirrorMat = new THREE.MeshPhysicalMaterial({
      color: 0xefe6ff,
      metalness: 0.92,
      roughness: 0.06,
      clearcoat: 1,
    })
    setMats.push(glassMirrorMat)
    const mirCircleGeo = new THREE.CircleGeometry(0.87, 32, 0, Math.PI)
    setGeos.push(mirCircleGeo)
    const mirCircle = new THREE.Mesh(mirCircleGeo, glassMirrorMat)
    mirCircle.position.set(0, 0.85, 0.045)
    mirrorGroup.add(mirCircle)

    const mirRectGeo = new THREE.PlaneGeometry(1.74, 0.85)
    setGeos.push(mirRectGeo)
    const mirRect = new THREE.Mesh(mirRectGeo, glassMirrorMat)
    mirRect.position.set(0, 0.425, 0.045)
    mirrorGroup.add(mirRect)
    scene.add(mirrorGroup)

    // Glowing scented candle on left corner of desk
    const candleGroup = new THREE.Group()
    candleGroup.position.set(-2.38, 0, -0.58)
    const cJarGeo = new THREE.CylinderGeometry(0.11, 0.1, 0.2, 20)
    setGeos.push(cJarGeo)
    const cJarMat = new THREE.MeshStandardMaterial({ color: 0xf7d8e8, roughness: 0.3, metalness: 0.1 })
    setMats.push(cJarMat)
    const cJar = new THREE.Mesh(cJarGeo, cJarMat)
    cJar.position.y = 0.1
    candleGroup.add(cJar)

    const flameGeo = new THREE.ConeGeometry(0.025, 0.075, 10)
    setGeos.push(flameGeo)
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd27a })
    setMats.push(flameMat)
    const flame = new THREE.Mesh(flameGeo, flameMat)
    flame.position.y = 0.24
    candleGroup.add(flame)

    const candleLight = new THREE.PointLight(0xffbe7b, 0.75, 2.8, 2)
    candleLight.position.set(0, 0.35, 0)
    candleGroup.add(candleLight)
    scene.add(candleGroup)

    // Selection halo ring under active bottle
    const haloGeo = new THREE.RingGeometry(0.22, 0.27, 28)
    setGeos.push(haloGeo)
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
    setMats.push(haloMat)
    const halo = new THREE.Mesh(haloGeo, haloMat)
    halo.rotation.x = -Math.PI / 2
    halo.position.y = 0.016
    halo.visible = false
    scene.add(halo)

    // ─── Product Slot Management & Damped Transitions ───────────────────
    const slots = new Map<string, BottleSlot>()
    const interactables: THREE.Mesh[] = []
    let disposed = false

    // Coalesced on-demand renderer + software WebGL afterDraw gating
    let frameId = 0
    let renderBusy = false
    let renderDirty = false
    let lastTime = performance.now()
    let camTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null
    const _v3A = new THREE.Vector3()
    const _raycaster = new THREE.Raycaster()
    const _pointer = new THREE.Vector2()
    const _deskPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
    const _hitPoint = new THREE.Vector3()

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null
      if (!sync) {
        frameId = window.setTimeout(cb, 80)
        return
      }
      gl.flush()
      const poll = () => {
        if (disposed) return
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS)
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5)
        } else {
          gl.deleteSync(sync)
          frameId = window.setTimeout(cb, 80)
        }
      }
      frameId = window.setTimeout(poll, 5)
    }

    function requestRender() {
      if (disposed) return
      if (renderBusy) {
        renderDirty = true
        return
      }
      renderBusy = true
      frameId = requestAnimationFrame(() => {
        if (disposed) return
        renderDirty = false
        const now = performance.now()
        const dt = Math.min(0.08, Math.max(0.004, (now - lastTime) / 1000))
        lastTime = now

        let needsMore = false
        // Exponentially damp camera preset transitions
        if (camTransition) {
          const factor = 1 - Math.exp(-8 * dt)
          camera.position.lerp(camTransition.pos, factor)
          controls.target.lerp(camTransition.target, factor)
          if (camera.position.distanceTo(camTransition.pos) < 0.015 && controls.target.distanceTo(camTransition.target) < 0.015) {
            camera.position.copy(camTransition.pos)
            controls.target.copy(camTransition.target)
            camTransition = null
          } else {
            needsMore = true
          }
        }

        // Exponentially damp bottle arrangement & hover selection lift
        const curSel = propsRef.current.selectedId
        let selPos: THREE.Vector3 | null = null
        slots.forEach((slot) => {
          const grp = slot.built.group
          const isSel = slot.id === curSel
          const targetY = isSel ? 0.08 : 0
          const nextX = THREE.MathUtils.damp(grp.position.x, slot.targetX, 10, dt)
          const nextY = THREE.MathUtils.damp(grp.position.y, targetY, 10, dt)
          const nextZ = THREE.MathUtils.damp(grp.position.z, slot.targetZ, 10, dt)
          const nextRot = THREE.MathUtils.damp(grp.rotation.y, isSel ? 0 : slot.targetRotY, 10, dt)
          const nextScale = THREE.MathUtils.damp(grp.scale.x, isSel ? slot.targetScale * 1.12 : slot.targetScale, 10, dt)

          if (
            Math.abs(nextX - slot.targetX) > 0.004 ||
            Math.abs(nextY - targetY) > 0.004 ||
            Math.abs(nextZ - slot.targetZ) > 0.004 ||
            Math.abs(nextRot - (isSel ? 0 : slot.targetRotY)) > 0.004 ||
            Math.abs(nextScale - (isSel ? slot.targetScale * 1.12 : slot.targetScale)) > 0.004
          ) {
            needsMore = true
          }
          grp.position.set(nextX, nextY, nextZ)
          grp.rotation.y = nextRot
          grp.scale.setScalar(nextScale)
          if (isSel) selPos = grp.position
        })

        if (selPos) {
          halo.visible = true
          halo.position.x = (selPos as THREE.Vector3).x
          halo.position.z = (selPos as THREE.Vector3).z
        } else {
          halo.visible = false
        }

        controls.update()
        renderer.render(scene, camera)

        const done = () => {
          renderBusy = false
          if (renderDirty || needsMore) requestRender()
        }
        if (isSoftwareGl) afterDraw(done)
        else done()
      })
    }

    const rebuildInteractables = () => {
      interactables.length = 0
      slots.forEach((s) => interactables.push(s.built.hitMesh))
    }

    const syncProducts = () => {
      const { products: list, arrangeMode: mode, amIds: am, pmIds: pm } = propsRef.current
      const placements = computeDeskLayout(list, mode, am, pm, true)
      const activeIds = new Set(list.map((p) => p.id))

      // Remove stale bottles
      Array.from(slots.entries()).forEach(([id, slot]) => {
        if (!activeIds.has(id)) {
          scene.remove(slot.built.group)
          slot.built.dispose()
          slot.labelTex.dispose()
          slots.delete(id)
        }
      })

      const maxAniso = renderer.capabilities.getMaxAnisotropy()

      // Add or update bottles
      for (const p of list) {
        const pl = placements[p.id] || { x: 0, z: 0, rotY: 0, scale: 1 }
        const imgKey = `${p.name}|${p.brand}|${p.cat}|${p.actives}|${p.img || ''}`
        const existing = slots.get(p.id)
        if (!existing) {
          const labelTex = buildProductLabelTexture(p, null, maxAniso)
          const built = createCosmeticBottleGroup(p, isSoftwareGl, labelTex)
          built.hitMesh.userData.productId = p.id
          built.group.position.set(pl.x, 0, pl.z)
          built.group.rotation.y = pl.rotY
          built.group.scale.setScalar(pl.scale)
          scene.add(built.group)

          const slot: BottleSlot = {
            id: p.id,
            product: p,
            built,
            labelTex,
            imgKey,
            targetX: pl.x,
            targetZ: pl.z,
            targetRotY: pl.rotY,
            targetScale: pl.scale,
          }
          slots.set(p.id, slot)

          if (p.img) {
            void loadCorsImage(p.img).then((imgEl) => {
              if (disposed || !imgEl || slots.get(p.id) !== slot) return
              const fresh = buildProductLabelTexture(p, imgEl, maxAniso)
              slot.built.labelMat.map = fresh
              slot.built.labelMat.needsUpdate = true
              slot.labelTex.dispose()
              slot.labelTex = fresh
              requestRender()
            })
          }
        } else {
          existing.product = p
          existing.targetX = pl.x
          existing.targetZ = pl.z
          existing.targetRotY = pl.rotY
          existing.targetScale = pl.scale
          if (existing.imgKey !== imgKey) {
            existing.imgKey = imgKey
            const baseTex = buildProductLabelTexture(p, null, maxAniso)
            existing.built.labelMat.map = baseTex
            existing.built.labelMat.needsUpdate = true
            existing.labelTex.dispose()
            existing.labelTex = baseTex
            if (p.img) {
              void loadCorsImage(p.img).then((imgEl) => {
                if (disposed || !imgEl || slots.get(p.id) !== existing) return
                const fresh = buildProductLabelTexture(p, imgEl, maxAniso)
                existing.built.labelMat.map = fresh
                existing.built.labelMat.needsUpdate = true
                existing.labelTex.dispose()
                existing.labelTex = fresh
                requestRender()
              })
            }
          }
        }
      }

      rebuildInteractables()
      requestRender()
    }

    const setCameraPreset = (preset: CameraPreset) => {
      const { selectedId: curSel } = propsRef.current
      if (preset === 'focus' && curSel && slots.has(curSel)) {
        const s = slots.get(curSel)!
        camTransition = {
          pos: new THREE.Vector3(s.targetX + 0.35, 0.82, s.targetZ + 1.35),
          target: new THREE.Vector3(s.targetX, 0.28, s.targetZ),
        }
      } else {
        const p = CAMERA_PRESETS[preset]
        camTransition = {
          pos: new THREE.Vector3(...p.pos),
          target: new THREE.Vector3(...p.target),
        }
      }
      requestRender()
    }

    const applyMood = (nextMood: LightMood) => {
      const cfg = MOOD_COLORS[nextMood]
      scene.background = new THREE.Color(cfg.bg)
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(cfg.bg)
      keyLight.color.setHex(cfg.key)
      keyLight.intensity = cfg.keyInt
      hemi.color.setHex(cfg.hemiSky)
      rimLight.color.setHex(cfg.rim)
      requestRender()
    }

    sceneApiRef.current = { syncProducts, setCameraPreset, setMood: applyMood }

    // Cancel camera tween if user grabs OrbitControls manually
    const onControlStart = () => {
      camTransition = null
    }
    const onControlChange = () => {
      requestRender()
    }
    controls.addEventListener('start', onControlStart)
    controls.addEventListener('change', onControlChange)

    // Raycast click + tabletop drag-arrange
    let draggingId: string | null = null
    let pointerDownPos: { x: number; y: number } | null = null
    let dragMoved = false

    const setPointerFromEvent = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
    }

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY }
      dragMoved = false
      setPointerFromEvent(ev)
      _raycaster.setFromCamera(_pointer, camera)
      const hits = _raycaster.intersectObjects(interactables, false)
      const hitId = hits[0]?.object?.userData?.productId as string | undefined
      if (hitId && propsRef.current.arrangeDrag) {
        draggingId = hitId
        controls.enabled = false
        propsRef.current.onSelect(hitId)
        renderer.domElement.setPointerCapture(ev.pointerId)
      }
    }

    const onPointerMove = (ev: PointerEvent) => {
      if (pointerDownPos && (Math.abs(ev.clientX - pointerDownPos.x) > 5 || Math.abs(ev.clientY - pointerDownPos.y) > 5)) {
        dragMoved = true
      }
      if (!draggingId) return
      setPointerFromEvent(ev)
      _raycaster.setFromCamera(_pointer, camera)
      if (_raycaster.ray.intersectPlane(_deskPlane, _hitPoint)) {
        const clamped = clampDeskPosition(_hitPoint.x, _hitPoint.z)
        const slot = slots.get(draggingId)
        if (slot) {
          slot.targetX = clamped.x
          slot.targetZ = clamped.z
          slot.built.group.position.x = clamped.x
          slot.built.group.position.z = clamped.z
          requestRender()
        }
      }
    }

    const onPointerUp = (ev: PointerEvent) => {
      if (draggingId) {
        const slot = slots.get(draggingId)
        if (slot) {
          propsRef.current.onMoveProduct(draggingId, {
            x: Number(slot.targetX.toFixed(3)),
            z: Number(slot.targetZ.toFixed(3)),
          })
        }
        draggingId = null
        controls.enabled = true
        try {
          renderer.domElement.releasePointerCapture(ev.pointerId)
        } catch {}
      } else if (!dragMoved) {
        setPointerFromEvent(ev)
        _raycaster.setFromCamera(_pointer, camera)
        const hits = _raycaster.intersectObjects(interactables, false)
        const hitId = hits[0]?.object?.userData?.productId as string | undefined
        if (hitId) {
          propsRef.current.onSelect(hitId)
          requestRender()
        }
      }
      pointerDownPos = null
    }

    const onContextLost = (e: Event) => {
      e.preventDefault()
      setWebglReady(false)
    }
    const onContextRestored = () => {
      setWebglReady(true)
      requestRender()
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('webglcontextlost', onContextLost)
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored)

    const onResize = () => {
      if (!container || disposed) return
      const nw = Math.max(300, container.clientWidth || 720)
      const nh = Math.max(260, container.clientHeight || 390)
      camera.aspect = nw / nh
      camera.updateProjectionMatrix()
      renderer.setSize(nw, nh)
      requestRender()
    }
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null
    ro?.observe(container)
    window.addEventListener('resize', onResize)

    syncProducts()
    if (!isSoftwareGl) {
      renderer.compile(scene, camera)
    }
    requestRender()

    return () => {
      disposed = true
      cancelAnimationFrame(frameId)
      clearTimeout(frameId)
      ro?.disconnect()
      window.removeEventListener('resize', onResize)
      controls.removeEventListener('start', onControlStart)
      controls.removeEventListener('change', onControlChange)
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored)
      controls.dispose()
      slots.forEach((slot) => {
        slot.built.dispose()
        slot.labelTex.dispose()
      })
      slots.clear()
      for (const g of setGeos) g.dispose()
      for (const m of setMats) m.dispose()
      marbleColor.dispose()
      marbleBump.dispose()
      renderer.dispose()
      sceneApiRef.current = null
    }
  }, [])

  // Sync Three.js scene cleanly whenever product data, routines, selection, or arrange mode changes
  useEffect(() => {
    sceneApiRef.current?.syncProducts()
  }, [products, selectedId, arrangeMode, amIds, pmIds])

  const selectedProduct = products.find((p) => p.id === selectedId) || null
  const serumsCount = products.filter((p) => kindOfProduct(p) === 'serum').length

  const nudgeSelected = (dx: number, dz: number) => {
    if (!selectedProduct) return
    const layouts = computeDeskLayout(products, arrangeMode, amIds, pmIds, true)
    const base = selectedProduct.deskPos || layouts[selectedProduct.id] || { x: 0, z: 0 }
    onMoveProduct(selectedProduct.id, clampDeskPosition(base.x + dx, base.z + dz))
  }

  return (
    <section
      className="vanity3d-shell"
      data-testid="beauty-vanity-3d"
      data-count={products.length}
      data-selected={selectedId || ''}
    >
      <div className="vanity3d-head">
        <div>
          <b>✨ میز آرایش و مراقبت سه‌بعدی</b>
          <small className="muted">
            {fa(products.length)} محصول ({fa(serumsCount)} سرم) روی میز · چرخش با ماوس/لمس و انتخاب با کلیک
          </small>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {onBulkFindPhotos && products.length > 0 && (
            <button
              type="button"
              className="mini"
              disabled={bulkPhotoBusy}
              onClick={onBulkFindPhotos}
            >
              {bulkPhotoBusy ? '⏳ در حال دریافت عکس…' : '🌐 دریافت عکس آنلاین برای همه'}
            </button>
          )}
          <button
            type="button"
            className={'mini' + (arrangeDrag ? ' on' : '')}
            onClick={() => setArrangeDrag((v) => !v)}
          >
            {arrangeDrag ? '✓ کشیدن روی میز فعال است' : '🖐️ جابه‌جایی روی میز'}
          </button>
        </div>
      </div>

      <div className="vanity3d-stage">
        {webglReady ? (
          <div ref={mountRef} className="vanity3d-canvas" />
        ) : (
          <div className="vanity3d-fallback">
            <span>میز سه‌بعدی نیاز به پشتیبانی WebGL مرورگر دارد.</span>
          </div>
        )}

        {/* Collapsible bottom dock (zero viewport center occlusion, solid rgba backing without backdrop-filter) */}
        <div className={'vanity3d-dockwrap' + (dockCollapsed ? ' collapsed' : '')}>
          <button
            type="button"
            className="vanity3d-docktoggle"
            onClick={() => setDockCollapsed((v) => !v)}
          >
            {dockCollapsed ? '▴ نمایش کنترل‌های میز' : '▾ مخفی کردن کنترل‌ها'}
          </button>
          {!dockCollapsed && (
            <div className="vanity3d-dock" role="toolbar" aria-label="کنترل‌های میز سه‌بعدی">
              <div className="vanity3d-dockgrp">
                <small>چیدمان:</small>
                {(
                  [
                    ['curved', '✨ ویترین'],
                    ['serums_front', '💎 سرم‌ها جلو'],
                    ['routine', '☀️🌙 صبح / شب'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={arrangeMode === k ? 'on' : ''}
                    onClick={() => {
                      setArrangeMode(k)
                      onResetPositions()
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="vanity3d-dockgrp">
                <small>زاویه:</small>
                {(
                  [
                    ['overview', 'کل میز'],
                    ['focus', 'کلوزآپ'],
                    ['top', 'بالا'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={camPreset === k ? 'on' : ''}
                    onClick={() => {
                      setCamPreset(k)
                      sceneApiRef.current?.setCameraPreset(k)
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="vanity3d-dockgrp">
                <small>نور:</small>
                {(
                  [
                    ['midnight', 'بنفش'],
                    ['daylight', 'روز'],
                    ['candle', 'شمع'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={mood === k ? 'on' : ''}
                    onClick={() => {
                      setMood(k)
                      sceneApiRef.current?.setMood(k)
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedProduct && (
        <div className="vanity3d-selected">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <b>{selectedProduct.name}</b>
              <small className="muted" style={{ marginInlineStart: 8 }}>
                {[selectedProduct.brand, selectedProduct.cat].filter(Boolean).join(' · ')}
              </small>
            </div>
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className="mini" onClick={() => nudgeSelected(-0.32, 0)} aria-label="حرکت محصول به چپ میز">
                ← چپ
              </button>
              <button type="button" className="mini" onClick={() => nudgeSelected(0.32, 0)} aria-label="حرکت محصول به راست میز">
                راست →
              </button>
              <button type="button" className="mini" onClick={() => nudgeSelected(0, 0.28)} aria-label="آوردن محصول به جلوی میز">
                ↓ جلو
              </button>
              <button type="button" className="mini" onClick={() => nudgeSelected(0, -0.28)} aria-label="بردن محصول به عقب میز">
                ↑ عقب
              </button>
              {onFindPhoto && (
                <button
                  type="button"
                  className="mini on"
                  disabled={photoFetchingId === selectedProduct.id}
                  onClick={() => onFindPhoto(selectedProduct)}
                >
                  {photoFetchingId === selectedProduct.id ? '⏳ جست‌وجوی عکس…' : '🌐 پیدا کردن عکس آنلاین'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
