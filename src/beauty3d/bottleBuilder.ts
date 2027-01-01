import * as THREE from 'three'
import type { Product } from '../store'
import { getProxyImageUrl } from '../beautyImageSearch'
import { inferBottlePalette, kindOfProduct, type BottleKind } from './beautyDeskLayout'

let cachedSoftwareGl: boolean | null = null

export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl
  if (typeof document === 'undefined') {
    cachedSoftwareGl = true
    return true
  }
  try {
    const probe = document.createElement('canvas')
    const gl = (probe.getContext('webgl2') || probe.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) {
      cachedSoftwareGl = true
      return true
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER
    const gpu = String(gl.getParameter(param) || '')
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)
    return cachedSoftwareGl
  } catch {
    cachedSoftwareGl = true
    return true
  }
}

export function loadCorsImage(url: string, timeoutMs = 8000): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url || typeof Image === 'undefined') {
      resolve(null)
      return
    }
    const src = getProxyImageUrl(url)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.referrerPolicy = 'no-referrer'
    let settled = false
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true
        resolve(null)
      }
    }, timeoutMs)
    img.onload = () => {
      if (!settled) {
        settled = true
        window.clearTimeout(timer)
        resolve(img.naturalWidth > 0 ? img : null)
      }
    }
    img.onerror = () => {
      if (!settled) {
        settled = true
        window.clearTimeout(timer)
        resolve(null)
      }
    }
    img.src = src
  })
}

export function buildProductLabelTexture(
  product: Pick<Product, 'name' | 'brand' | 'cat' | 'actives'>,
  photoImg: HTMLImageElement | null = null,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const palette = inferBottlePalette(product)
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 320
  const ctx = canvas.getContext('2d')
  if (ctx) {
    // Apothecary background
    ctx.fillStyle = palette.labelBg
    ctx.fillRect(0, 0, 256, 320)

    // Subtle hairline luxury border
    ctx.strokeStyle = palette.labelAccent
    ctx.lineWidth = 4
    ctx.strokeRect(10, 10, 236, 300)
    ctx.lineWidth = 1
    ctx.globalAlpha = 0.45
    ctx.strokeRect(16, 16, 224, 288)
    ctx.globalAlpha = 1

    if (photoImg && photoImg.naturalWidth > 0) {
      // Draw real fetched online product photo framed cleanly in top/middle label zone
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(24, 24, 208, 178)
      const iw = photoImg.naturalWidth
      const ih = photoImg.naturalHeight
      const scale = Math.min(200 / iw, 170 / ih)
      const dw = iw * scale
      const dh = ih * scale
      const dx = 28 + (200 - dw) / 2
      const dy = 28 + (170 - dh) / 2
      ctx.drawImage(photoImg, dx, dy, dw, dh)

      ctx.strokeStyle = palette.labelAccent
      ctx.globalAlpha = 0.35
      ctx.strokeRect(24, 24, 208, 178)
      ctx.globalAlpha = 1
    } else {
      // Apothecary crest emblem when no photo has been fetched yet
      ctx.fillStyle = palette.labelAccent
      ctx.globalAlpha = 0.12
      ctx.beginPath()
      ctx.arc(128, 108, 56, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.strokeStyle = palette.labelAccent
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(128, 108, 44, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = palette.labelAccent
      ctx.font = 'bold 20px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('LUNAR', 128, 106)
      ctx.font = '13px sans-serif'
      ctx.fillText((product.cat || 'SKINCARE').slice(0, 16), 128, 130)
    }

    // Bottom typography strip (Brand + Product Name)
    ctx.fillStyle = palette.labelInk
    ctx.textAlign = 'center'
    const brandText = (product.brand || 'APOTHECARY').slice(0, 22)
    ctx.font = 'bold 16px sans-serif'
    ctx.fillText(brandText, 128, photoImg ? 232 : 206)

    ctx.fillStyle = palette.labelAccent
    ctx.fillRect(68, photoImg ? 242 : 218, 120, 2)

    ctx.fillStyle = palette.labelInk
    ctx.font = 'bold 17px sans-serif'
    const rawName = (product.name || '').trim()
    const line1 = rawName.slice(0, 18)
    const line2 = rawName.slice(18, 36)
    ctx.fillText(line1, 128, photoImg ? 268 : 248)
    if (line2) {
      ctx.font = '14px sans-serif'
      ctx.fillText(line2, 128, photoImg ? 292 : 274)
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = Math.max(1, maxAnisotropy)
  tex.needsUpdate = true
  return tex
}

let sharedShadowTex: THREE.CanvasTexture | null = null
function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedShadowTex) return sharedShadowTex
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const g = c.getContext('2d')
  if (g) {
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30)
    grad.addColorStop(0, 'rgba(18, 8, 32, 0.52)')
    grad.addColorStop(0.55, 'rgba(18, 8, 32, 0.22)')
    grad.addColorStop(1, 'rgba(18, 8, 32, 0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 64, 64)
  }
  sharedShadowTex = new THREE.CanvasTexture(c)
  sharedShadowTex.colorSpace = THREE.SRGBColorSpace
  return sharedShadowTex
}

function makeGlassMaterial(hex: number, isSoftwareGl: boolean, opaque = false): THREE.MeshPhysicalMaterial {
  if (opaque) {
    return new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness: 0.24,
      metalness: 0.05,
      clearcoat: 0.8,
      clearcoatRoughness: 0.15,
    })
  }
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: 0.09,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.56 : 0.94,
    ior: 1.5,
    thickness: 0.35,
    depthWrite: false,
  })
}

export interface BuiltBottleResult {
  group: THREE.Group
  hitMesh: THREE.Mesh
  labelMat: THREE.MeshStandardMaterial
  dispose: () => void
}

/**
 * Builds a grounded multi-part procedural 3D cosmetic vessel (`y = 0` at bottom center)
 * spanning 4 to 7 distinct meshes across primary silhouette, secondary closure, and trim details.
 */
export function createCosmeticBottleGroup(
  product: Pick<Product, 'name' | 'brand' | 'cat' | 'actives'>,
  isSoftwareGl: boolean,
  labelTex: THREE.Texture
): BuiltBottleResult {
  const kind: BottleKind = kindOfProduct(product)
  const pal = inferBottlePalette(product)
  const group = new THREE.Group()
  const geos: THREE.BufferGeometry[] = []
  const mats: THREE.Material[] = []

  const addGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g)
    return g
  }
  const addMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m)
    return m
  }

  const glassMat = addMat(makeGlassMaterial(pal.glassHex, isSoftwareGl, pal.isOpaqueBody))
  const liquidMat = addMat(
    new THREE.MeshStandardMaterial({
      color: pal.liquidHex,
      roughness: 0.25,
      metalness: 0.08,
      emissive: new THREE.Color(pal.liquidHex),
      emissiveIntensity: 0.08,
    })
  )
  const metalCapMat = addMat(
    new THREE.MeshPhysicalMaterial({
      color: pal.capHex,
      metalness: 0.88,
      roughness: 0.18,
      clearcoat: 0.4,
    })
  )
  const accentMat = addMat(
    new THREE.MeshStandardMaterial({
      color: pal.accentHex,
      metalness: 0.72,
      roughness: 0.28,
    })
  )
  const rubberMat = addMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4effa,
      roughness: 0.65,
      metalness: 0.02,
    })
  )
  const labelMat = addMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: labelTex,
      roughness: 0.38,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  )

  // Grounding contact shadow disc beneath every vessel
  const shadowGeo = addGeo(new THREE.CircleGeometry(0.24, 24))
  const shadowMat = addMat(
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  )
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat)
  shadowMesh.rotation.x = -Math.PI / 2
  shadowMesh.position.y = 0.008
  group.add(shadowMesh)

  let hitH = 0.78
  let hitR = 0.19

  if (kind === 'serum') {
    // 1. Lathe glass apothecary bottle (bottom at y=0, height ~0.46, neck up to 0.54)
    const bodyPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.155, 0),
      new THREE.Vector2(0.17, 0.03),
      new THREE.Vector2(0.17, 0.38),
      new THREE.Vector2(0.14, 0.43),
      new THREE.Vector2(0.065, 0.46),
      new THREE.Vector2(0.065, 0.53),
      new THREE.Vector2(0, 0.53),
    ]
    const glassGeo = addGeo(new THREE.LatheGeometry(bodyPts, 24))
    const glassMesh = new THREE.Mesh(glassGeo, glassMat)
    glassMesh.castShadow = !isSoftwareGl
    glassMesh.renderOrder = 2
    group.add(glassMesh)

    // 2. Inner serum liquid core
    const liqGeo = addGeo(new THREE.CylinderGeometry(0.142, 0.144, 0.31, 20))
    const liqMesh = new THREE.Mesh(liqGeo, liquidMat)
    liqMesh.position.y = 0.185
    liqMesh.renderOrder = 1
    group.add(liqMesh)

    // 3. Internal glass dropper pipette
    const pipGeo = addGeo(new THREE.CylinderGeometry(0.011, 0.007, 0.32, 10))
    const pipMat = addMat(new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, roughness: 0.1 }))
    const pipMesh = new THREE.Mesh(pipGeo, pipMat)
    pipMesh.position.y = 0.34
    pipMesh.renderOrder = 1
    group.add(pipMesh)

    // 4. Curved front label wrapping around front (+Z)
    const lblGeo = addGeo(new THREE.CylinderGeometry(0.173, 0.173, 0.27, 24, 1, true, -Math.PI * 0.42, Math.PI * 0.84))
    const lblMesh = new THREE.Mesh(lblGeo, labelMat)
    lblMesh.position.y = 0.21
    lblMesh.renderOrder = 3
    group.add(lblMesh)

    // 5. Brushed metallic dropper collar + accent ring
    const collarGeo = addGeo(new THREE.CylinderGeometry(0.078, 0.078, 0.095, 22))
    const collarMesh = new THREE.Mesh(collarGeo, metalCapMat)
    collarMesh.position.y = 0.545
    group.add(collarMesh)

    const ringGeo = addGeo(new THREE.TorusGeometry(0.078, 0.009, 10, 24))
    const ringMesh = new THREE.Mesh(ringGeo, accentMat)
    ringMesh.rotation.x = Math.PI / 2
    ringMesh.position.y = 0.505
    group.add(ringMesh)

    // 6. Silicone dropper bulb
    const bulbPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.052, 0),
      new THREE.Vector2(0.056, 0.07),
      new THREE.Vector2(0.046, 0.15),
      new THREE.Vector2(0.022, 0.185),
      new THREE.Vector2(0, 0.192),
    ]
    const bulbGeo = addGeo(new THREE.LatheGeometry(bulbPts, 20))
    const bulbMesh = new THREE.Mesh(bulbGeo, rubberMat)
    bulbMesh.position.y = 0.585
    group.add(bulbMesh)
    hitH = 0.8
    hitR = 0.19
  } else if (kind === 'cream') {
    // 1. Weighted rounded jar base
    const jarPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.195, 0),
      new THREE.Vector2(0.22, 0.03),
      new THREE.Vector2(0.22, 0.23),
      new THREE.Vector2(0.195, 0.25),
      new THREE.Vector2(0, 0.25),
    ]
    const jarGeo = addGeo(new THREE.LatheGeometry(jarPts, 26))
    const jarMesh = new THREE.Mesh(jarGeo, glassMat)
    jarMesh.castShadow = !isSoftwareGl
    jarMesh.renderOrder = 2
    group.add(jarMesh)

    // 2. Inner cream balm fill
    const balmGeo = addGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.19, 22))
    const balmMesh = new THREE.Mesh(balmGeo, liquidMat)
    balmMesh.position.y = 0.125
    balmMesh.renderOrder = 1
    group.add(balmMesh)

    // 3. Curved jar label
    const lblGeo = addGeo(new THREE.CylinderGeometry(0.223, 0.223, 0.16, 24, 1, true, -Math.PI * 0.4, Math.PI * 0.8))
    const lblMesh = new THREE.Mesh(lblGeo, labelMat)
    lblMesh.position.y = 0.135
    lblMesh.renderOrder = 3
    group.add(lblMesh)

    // 4. Chamfered metallic lid + gold trim ring
    const lidGeo = addGeo(new THREE.CylinderGeometry(0.212, 0.225, 0.09, 26))
    const lidMesh = new THREE.Mesh(lidGeo, metalCapMat)
    lidMesh.position.y = 0.285
    lidMesh.castShadow = !isSoftwareGl
    group.add(lidMesh)

    const trimGeo = addGeo(new THREE.TorusGeometry(0.22, 0.008, 10, 28))
    const trimMesh = new THREE.Mesh(trimGeo, accentMat)
    trimMesh.rotation.x = Math.PI / 2
    trimMesh.position.y = 0.245
    group.add(trimMesh)
    hitH = 0.38
    hitR = 0.24
  } else if (kind === 'sun') {
    // 1. Flip-cap base on tabletop (y=0)
    const capGeo = addGeo(new THREE.CylinderGeometry(0.088, 0.094, 0.095, 20))
    const capMesh = new THREE.Mesh(capGeo, metalCapMat)
    capMesh.position.y = 0.048
    group.add(capMesh)

    // 2. Sculpted oval-scaled sunscreen tube body
    const tubeGeo = addGeo(new THREE.CylinderGeometry(0.145, 0.09, 0.56, 24))
    const tubeMesh = new THREE.Mesh(tubeGeo, glassMat)
    tubeMesh.scale.set(1.05, 1, 0.68)
    tubeMesh.position.y = 0.37
    tubeMesh.castShadow = !isSoftwareGl
    group.add(tubeMesh)

    // 3. Crimped flat top seal bar
    const crimpGeo = addGeo(new THREE.BoxGeometry(0.29, 0.042, 0.03))
    const crimpMesh = new THREE.Mesh(crimpGeo, accentMat)
    crimpMesh.position.y = 0.66
    group.add(crimpMesh)

    // 4. Flat front tube label plane (curved slightly)
    const lblGeo = addGeo(new THREE.CylinderGeometry(0.148, 0.095, 0.42, 20, 1, true, -Math.PI * 0.36, Math.PI * 0.72))
    const lblMesh = new THREE.Mesh(lblGeo, labelMat)
    lblMesh.scale.set(1.05, 1, 0.69)
    lblMesh.position.y = 0.37
    group.add(lblMesh)
    hitH = 0.72
    hitR = 0.18
  } else if (kind === 'lip') {
    // 1. Metallic base case
    const baseGeo = addGeo(new THREE.CylinderGeometry(0.078, 0.082, 0.25, 20))
    const baseMesh = new THREE.Mesh(baseGeo, metalCapMat)
    baseMesh.position.y = 0.125
    baseMesh.castShadow = !isSoftwareGl
    group.add(baseMesh)

    // 2. Accent mid band with label crest
    const bandGeo = addGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.11, 20))
    const bandMesh = new THREE.Mesh(bandGeo, accentMat)
    bandMesh.position.y = 0.3
    group.add(bandMesh)

    // 3. Inner gold sleeve + sculpted lipstick bullet
    const sleeveGeo = addGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.14, 18))
    const sleeveMesh = new THREE.Mesh(sleeveGeo, metalCapMat)
    sleeveMesh.position.y = 0.41
    group.add(sleeveMesh)

    const bulletGeo = addGeo(new THREE.CylinderGeometry(0.044, 0.052, 0.16, 18))
    const bulletMesh = new THREE.Mesh(bulletGeo, liquidMat)
    bulletMesh.position.y = 0.54
    group.add(bulletMesh)

    // 4. Mini curved badge
    const lblGeo = addGeo(new THREE.CylinderGeometry(0.083, 0.083, 0.18, 16, 1, true, -Math.PI * 0.4, Math.PI * 0.8))
    const lblMesh = new THREE.Mesh(lblGeo, labelMat)
    lblMesh.position.y = 0.13
    group.add(lblMesh)
    hitH = 0.66
    hitR = 0.12
  } else if (kind === 'mask') {
    // Chamfered extruded cosmetic mask pouch
    const shape = new THREE.Shape()
    shape.moveTo(-0.18, 0)
    shape.lineTo(0.18, 0)
    shape.lineTo(0.19, 0.52)
    shape.lineTo(-0.19, 0.52)
    shape.closePath()
    const pouchGeo = addGeo(
      new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.014, bevelSegments: 2 })
    )
    pouchGeo.translate(0, 0.015, -0.022)
    const pouchMesh = new THREE.Mesh(pouchGeo, glassMat)
    pouchMesh.castShadow = !isSoftwareGl
    group.add(pouchMesh)

    const topStripGeo = addGeo(new THREE.BoxGeometry(0.39, 0.04, 0.055))
    const topStripMesh = new THREE.Mesh(topStripGeo, accentMat)
    topStripMesh.position.y = 0.52
    group.add(topStripMesh)

    const faceGeo = addGeo(new THREE.PlaneGeometry(0.32, 0.42))
    const faceMesh = new THREE.Mesh(faceGeo, labelMat)
    faceMesh.position.set(0, 0.27, 0.04)
    group.add(faceMesh)
    hitH = 0.58
    hitR = 0.21
  } else {
    // Spray / Mist / Toner / Foam Cleanser / Other tall flask
    const isFoam = kind === 'foam'
    const isSpray = kind === 'spray'
    const rBot = isFoam ? 0.175 : 0.145
    const bodyH = isFoam ? 0.48 : 0.52
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(rBot * 0.92, 0),
      new THREE.Vector2(rBot, 0.03),
      new THREE.Vector2(rBot, bodyH - 0.06),
      new THREE.Vector2(rBot * 0.72, bodyH),
      new THREE.Vector2(0.062, bodyH + 0.03),
      new THREE.Vector2(0, bodyH + 0.03),
    ]
    const flaskGeo = addGeo(new THREE.LatheGeometry(pts, 24))
    const flaskMesh = new THREE.Mesh(flaskGeo, glassMat)
    flaskMesh.castShadow = !isSoftwareGl
    flaskMesh.renderOrder = 2
    group.add(flaskMesh)

    const liqGeo = addGeo(new THREE.CylinderGeometry(rBot * 0.85, rBot * 0.86, bodyH * 0.72, 20))
    const liqMesh = new THREE.Mesh(liqGeo, liquidMat)
    liqMesh.position.y = bodyH * 0.39
    liqMesh.renderOrder = 1
    group.add(liqMesh)

    const lblGeo = addGeo(
      new THREE.CylinderGeometry(rBot + 0.004, rBot + 0.004, bodyH * 0.62, 24, 1, true, -Math.PI * 0.42, Math.PI * 0.84)
    )
    const lblMesh = new THREE.Mesh(lblGeo, labelMat)
    lblMesh.position.y = bodyH * 0.46
    lblMesh.renderOrder = 3
    group.add(lblMesh)

    const collarGeo = addGeo(new THREE.CylinderGeometry(0.068, 0.072, 0.075, 20))
    const collarMesh = new THREE.Mesh(collarGeo, metalCapMat)
    collarMesh.position.y = bodyH + 0.06
    group.add(collarMesh)

    if (isFoam) {
      // Pump dispenser head + spout
      const pumpGeo = addGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.07, 18))
      const pumpMesh = new THREE.Mesh(pumpGeo, rubberMat)
      pumpMesh.position.y = bodyH + 0.125
      group.add(pumpMesh)

      const spoutGeo = addGeo(new THREE.BoxGeometry(0.035, 0.024, 0.11))
      const spoutMesh = new THREE.Mesh(spoutGeo, rubberMat)
      spoutMesh.position.set(0, bodyH + 0.145, 0.058)
      spoutMesh.rotation.x = 0.12
      group.add(spoutMesh)
      hitH = bodyH + 0.18
    } else if (isSpray) {
      // Fine atomizer mist head + orifice
      const headGeo = addGeo(new THREE.CylinderGeometry(0.052, 0.055, 0.095, 18))
      const headMesh = new THREE.Mesh(headGeo, rubberMat)
      headMesh.position.y = bodyH + 0.135
      group.add(headMesh)

      const nozGeo = addGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10))
      const nozMesh = new THREE.Mesh(nozGeo, accentMat)
      nozMesh.rotation.x = Math.PI / 2
      nozMesh.position.set(0, bodyH + 0.145, 0.055)
      group.add(nozMesh)
      hitH = bodyH + 0.2
    } else {
      const topCapGeo = addGeo(new THREE.CylinderGeometry(0.064, 0.068, 0.09, 20))
      const topCapMesh = new THREE.Mesh(topCapGeo, accentMat)
      topCapMesh.position.y = bodyH + 0.13
      group.add(topCapMesh)
      hitH = bodyH + 0.19
    }
    hitR = rBot + 0.03
  }

  // Simplified collision proxy for fast raycasting
  const hitGeo = addGeo(new THREE.CylinderGeometry(hitR, hitR, hitH, 10))
  const hitMat = addMat(new THREE.MeshBasicMaterial({ visible: false }))
  const hitMesh = new THREE.Mesh(hitGeo, hitMat)
  hitMesh.position.y = hitH / 2
  group.add(hitMesh)

  return {
    group,
    hitMesh,
    labelMat,
    dispose: () => {
      for (const g of geos) g.dispose()
      for (const m of mats) m.dispose()
    },
  }
}

export function createMarbleTableTextures(): { colorMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')

  const b = document.createElement('canvas')
  b.width = 512
  b.height = 512
  const btx = b.getContext('2d')

  if (ctx && btx) {
    // Rich dark plum-obsidian travertine marble top
    const grad = ctx.createLinearGradient(0, 0, 512, 512)
    grad.addColorStop(0, '#2c1e42')
    grad.addColorStop(0.5, '#3b2859')
    grad.addColorStop(1, '#26183a')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 512)

    btx.fillStyle = '#808080'
    btx.fillRect(0, 0, 512, 512)

    // Delicate rose-gold & lilac stone veins
    for (let i = 0; i < 24; i++) {
      const startY = (i * 47) % 512
      ctx.beginPath()
      btx.beginPath()
      ctx.moveTo(0, startY)
      btx.moveTo(0, startY)
      let y = startY
      for (let x = 32; x <= 512; x += 32) {
        y += Math.sin(i * 1.7 + x * 0.025) * 14 + Math.cos(i * 0.9 + x * 0.01) * 7
        ctx.lineTo(x, y)
        btx.lineTo(x, y)
      }
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 224, 178, 0.16)' : 'rgba(220, 195, 255, 0.12)'
      ctx.lineWidth = (i % 4) + 0.8
      ctx.stroke()

      btx.strokeStyle = i % 2 === 0 ? 'rgba(210, 210, 210, 0.14)' : 'rgba(70, 70, 70, 0.14)'
      btx.lineWidth = 1.5
      btx.stroke()
    }
  }

  const colorMap = new THREE.CanvasTexture(c)
  colorMap.colorSpace = THREE.SRGBColorSpace
  colorMap.wrapS = THREE.RepeatWrapping
  colorMap.wrapT = THREE.RepeatWrapping

  const bumpMap = new THREE.CanvasTexture(b)
  bumpMap.wrapS = THREE.RepeatWrapping
  bumpMap.wrapT = THREE.RepeatWrapping

  return { colorMap, bumpMap }
}
