import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Product } from '../store'
import {
  buildProductLabelTexture,
  createCosmeticBottleGroup,
  detectSoftwareWebGL,
  loadCorsImage,
} from './bottleBuilder'

interface StudioRenderer {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  pedestal: THREE.Mesh
  isSoftwareGl: boolean
}

let sharedStudio: StudioRenderer | null = null
const thumbCache = new Map<string, string>()
const queue: Array<() => Promise<void>> = []
let pumping = false

function getThumbKey(p: Pick<Product, 'name' | 'brand' | 'cat' | 'actives' | 'img'>): string {
  return `${p.name}|${p.brand}|${p.cat}|${p.actives}|${p.img || ''}`
}

function ensureStudio(): StudioRenderer | null {
  if (sharedStudio) return sharedStudio
  if (typeof document === 'undefined') return null
  try {
    const isSoftwareGl = detectSoftwareWebGL()
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    })
    renderer.setSize(220, 270)
    renderer.setPixelRatio(isSoftwareGl ? 1 : 1.5)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.setClearColor(0x000000, 0)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()

    const hemi = new THREE.HemisphereLight(0xf6ecff, 0x2d174a, 0.95)
    scene.add(hemi)

    const key = new THREE.DirectionalLight(0xfff1dc, 1.8)
    key.position.set(1.8, 2.6, 2.2)
    scene.add(key)

    const rim = new THREE.DirectionalLight(0xd9b8ff, 1.15)
    rim.position.set(-2.0, 1.6, -1.5)
    scene.add(rim)

    // Subtle luxury pedestal ring under the product
    const pedGeo = new THREE.CylinderGeometry(0.27, 0.29, 0.036, 32)
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x3b2459,
      metalness: 0.45,
      roughness: 0.28,
    })
    const pedestal = new THREE.Mesh(pedGeo, pedMat)
    pedestal.position.y = -0.018
    scene.add(pedestal)

    const camera = new THREE.PerspectiveCamera(32, 220 / 270, 0.1, 20)
    camera.position.set(0.32, 0.56, 1.48)
    camera.lookAt(0, 0.31, 0)

    sharedStudio = { renderer, scene, camera, pedestal, isSoftwareGl }
    return sharedStudio
  } catch {
    return null
  }
}

async function pumpQueue() {
  if (pumping) return
  pumping = true
  while (queue.length > 0) {
    const task = queue.shift()
    if (task) {
      await task()
      await new Promise((r) => setTimeout(r, sharedStudio?.isSoftwareGl ? 65 : 12))
    }
  }
  pumping = false
}

export async function renderProduct3DThumb(
  product: Pick<Product, 'name' | 'brand' | 'cat' | 'actives' | 'img'>
): Promise<string | null> {
  const key = getThumbKey(product)
  const hit = thumbCache.get(key)
  if (hit) return hit

  // Preload image outside the WebGL queue so network never blocks other cards
  const photoImg = product.img ? await loadCorsImage(product.img, 6000) : null

  return new Promise((resolve) => {
    queue.push(async () => {
      const again = thumbCache.get(key)
      if (again) {
        resolve(again)
        return
      }
      const studio = ensureStudio()
      if (!studio) {
        resolve(null)
        return
      }
      const maxAniso = studio.renderer.capabilities.getMaxAnisotropy()
      const labelTex = buildProductLabelTexture(product, photoImg, maxAniso)
      const built = createCosmeticBottleGroup(product, studio.isSoftwareGl, labelTex)

      // Center vertically based on bounding height
      const box = new THREE.Box3().setFromObject(built.group)
      const h = Math.max(0.32, box.max.y - box.min.y)
      built.group.rotation.y = -0.22
      studio.scene.add(built.group)
      studio.camera.position.set(0.28, h * 0.62 + 0.16, Math.max(1.25, h * 1.95))
      studio.camera.lookAt(0, h * 0.45, 0)

      studio.renderer.render(studio.scene, studio.camera)
      const dataUrl = studio.renderer.domElement.toDataURL('image/png')

      studio.scene.remove(built.group)
      built.dispose()
      labelTex.dispose()

      thumbCache.set(key, dataUrl)
      resolve(dataUrl)
    })
    void pumpQueue()
  })
}

export function useProduct3DThumb(
  product: Pick<Product, 'name' | 'brand' | 'cat' | 'actives' | 'img'>
): string | null {
  const key = getThumbKey(product)
  const [url, setUrl] = useState<string | null>(() => thumbCache.get(key) || null)

  useEffect(() => {
    const cached = thumbCache.get(key)
    if (cached) {
      setUrl(cached)
      return
    }
    let alive = true
    void renderProduct3DThumb(product).then((res) => {
      if (alive && res) setUrl(res)
    })
    return () => {
      alive = false
    }
  }, [key])

  return url
}
