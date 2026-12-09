import * as THREE from 'three'
import { GAME_ROOT, VIEWER_DATA, type DrawCall } from '@/lib/data/catalog'
import type { Item } from '@/lib/data/items'
import type { WeaponRig } from '@/lib/viewer/firstperson'
import type { ModelLoader } from '@/lib/viewer/model-loader'

/** A module's model: its glb and draw calls (the display's has `stattrak`, plus its glow or alpha test). */
interface StatTrakModule {
  glb: string
  drawCalls: (DrawCall & { stattrak?: boolean; selfIllum?: number; alphaTest?: number })[]
}

/** Where the module sits on a weapon: the model's `stattrak` attachment (inches; quaternion x, y, z, w; Source axes). */
interface Attachment { offset: [number, number, number]; rotation: [number, number, number, number] }

/** viewer/stattrak.json (steam-tools/cs2-3d-pipeline/build_stattrak.py). */
interface StatTrakData {
  modules: Record<'gun' | 'knife', StatTrakModule>
  items: Record<string, { module: 'gun' | 'knife'; hd: Attachment; legacy?: Attachment }>
}

const loaded = new Map<string, Promise<StatTrakData>>()

function loadStatTrak(base: string): Promise<StatTrakData> {
  let p = loaded.get(base)
  if (!p) {
    p = fetch(base + VIEWER_DATA + 'stattrak.json').then((r) => {
      if (!r.ok) throw new Error('stattrak.json: HTTP ' + r.status)
      return r.json() as Promise<StatTrakData>
    })
    p.catch(() => loaded.delete(base))
    loaded.set(base, p)
  }
  return p
}

/** The weapon model's space (inches, Z up) → its glb's (meters, Y up): glb = (y, z, x) · 0.0254. */
const MODEL_TO_GLB = new THREE.Matrix4().set(
  0, 0.0254, 0, 0,
  0, 0, 0.0254, 0,
  0.0254, 0, 0, 0,
  0, 0, 0, 1,
)

/**
 * Points a display's digits at the kill count, as the game's csgo_weapon vertex shader (S_STATTRAK) does: a display
 * vertex (UV.y < 0) belongs to digit position p = floor(u) - 1 (0 = hundred thousands … 5 = units); its u moves
 * (column - p) atlas cells, column 0 being the dim zero (leading zeros), 1-10 the digits 0-9 lit. The units digit is
 * always lit.
 * @param uv the display's UVs (written)
 * @param original its UVs as the model has them
 */
function showDigits(uv: THREE.BufferAttribute, original: Float32Array, value: number): void {
  const n = Math.max(0, Math.min(999999, Math.floor(value)))
  for (let i = 0; i < uv.count; i++) {
    const u = original[i * 2], v = original[i * 2 + 1]
    if (v >= 0) continue
    const p = Math.max(0, Math.min(5, Math.floor(u) - 1))
    const q = Math.floor(n / 10 ** (5 - p))
    const column = (q !== 0 || p === 5 ? 1 : 0) + (q % 10)
    uv.setX(i, u + (column - p) * 0.0625)
  }
  uv.needsUpdate = true
}

/**
 * The StatTrak module on the weapon: the game's model on the weapon's `stattrak` attachment (`stattrak_legacy` on the
 * legacy body), its display showing the kill count. Kept across loads; null = none.
 */
export class StatTrakModuleView {
  private value: number | null = null
  private current: { holder: THREE.Object3D; displays: { uv: THREE.BufferAttribute; original: Float32Array }[]; dispose: () => void } | null = null
  private token = 0

  constructor(
    private readonly loader: ModelLoader,
    private readonly assetBase: string,
    private readonly target: () => { item: Item | null; weaponRoot: THREE.Object3D | null },
  ) {}

  /** Whether the current weapon can carry one (guns and knives; not gloves, C4). */
  async available(): Promise<boolean> {
    const { item } = this.target()
    if (!item?.drawCalls) return false
    const data = await loadStatTrak(this.assetBase).catch(() => null)
    return !!data?.items[item.id.split('|')[0]]
  }

  /** The kill count shown (null: no module). */
  async set(value: number | null): Promise<void> {
    const had = this.value
    this.value = value
    if (value !== null && had !== null && this.current) {
      for (const d of this.current.displays) showDigits(d.uv, d.original, value)
      return
    }
    await this.apply()
  }

  /** The weapon was cleared (the module went with it). */
  reset(): void {
    this.current = null
    this.token++
  }

  /** Puts the module on the newly loaded weapon (or takes it off). */
  async apply(): Promise<void> {
    const token = ++this.token
    if (this.current) {
      this.current.holder.removeFromParent()
      this.current.dispose()
      this.current = null
    }
    const { item, weaponRoot: root } = this.target()
    const value = this.value
    if (value === null || !root || !item?.drawCalls) return
    const data = await loadStatTrak(this.assetBase).catch(() => null)
    const place = data?.items[item.id.split('|')[0]]
    if (!data || !place || token !== this.token) return
    const module = data.modules[place.module]
    const model = (await this.loader.gltf.loadAsync(this.loader.textures.url(GAME_ROOT + module.glb))).scene
    if (token !== this.token) return

    const materials: THREE.Material[] = []
    const geometries: THREE.BufferGeometry[] = []
    const displays: { uv: THREE.BufferAttribute; original: Float32Array }[] = []
    const meshes: THREE.Mesh[] = []
    model.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o) })
    meshes.forEach((mesh, i) => {
      const call = module.drawCalls[i]
      if (!call) return
      const material = this.loader.plainMaterial(call) as THREE.MeshPhysicalMaterial
      if (call.stattrak) {
        const geometry = mesh.geometry.clone()
        mesh.geometry = geometry
        geometries.push(geometry)
        const uv = geometry.getAttribute('uv') as THREE.BufferAttribute
        const display = { uv, original: Float32Array.from(uv.array as ArrayLike<number>) }
        showDigits(uv, display.original, value)
        displays.push(display)
        if (call.selfIllum) {
          /** The LED digits glow with their own color (g_flSelfIllumBrightness × the mask). */
          material.emissive.set(0xffffff)
          material.emissiveIntensity = call.selfIllum
          void this.loader.textures.load(GAME_ROOT + call.color!, true).then((t) => { material.emissiveMap = t; material.needsUpdate = true })
        }
        if (call.alphaTest) {
          /** The knives' digits are engraved: only the digits are drawn, a touch in front of the blade. */
          material.alphaTest = call.alphaTest
          material.polygonOffset = true
          material.polygonOffsetFactor = -1
          material.polygonOffsetUnits = -4
        }
      }
      mesh.material = material
      materials.push(material)
    })

    let body: THREE.Mesh | null = null
    root.traverse((o) => { if (!body && o instanceof THREE.Mesh && o.visible) body = o })
    if (!body) return
    const mesh = body as THREE.Mesh
    const at = 'mesh' in item && item.mesh === 'body_legacy' && place.legacy ? place.legacy : place.hd
    /** The attachment in the weapon's model space, carried into the glb's space (the module's glb is in it already). */
    const attach = new THREE.Matrix4().compose(new THREE.Vector3(...at.offset), new THREE.Quaternion(...at.rotation), new THREE.Vector3(1, 1, 1))
    const base = MODEL_TO_GLB.clone().multiply(attach).multiply(MODEL_TO_GLB.clone().invert())
    const holder = new THREE.Group()
    holder.matrixAutoUpdate = false
    holder.add(model)
    /** A rigged weapon (first person) is posed vertex by vertex: the module follows the posed surface where it sits. */
    const skinned = (root.userData.rig as WeaponRig | undefined)?.geometries.find((g) => g.geometry === mesh.geometry)
    const at3 = new THREE.Vector3(...at.offset).applyMatrix4(MODEL_TO_GLB)
    const settle = () => {
      holder.matrix.copy(skinned ? skinned.fitAround(at3) : new THREE.Matrix4()).multiply(base)
      holder.matrixWorldNeedsUpdate = true
    }
    settle()
    if (skinned) ((root.userData.posedHooks ??= new Map()) as Map<string, () => void>).set('stattrak', settle)
    mesh.add(holder)
    this.current = {
      holder, displays,
      dispose: () => {
        for (const m of materials) m.dispose()
        for (const g of geometries) g.dispose()
        ;(root.userData.posedHooks as Map<string, () => void> | undefined)?.delete('stattrak')
      },
    }
  }
}
