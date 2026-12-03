import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export interface SceneState {
  /** 0 = PC armado, 1 = todas las piezas afuera */
  explode: number
  /** Nombres de las piezas que se destacan en este paso */
  active: string[]
  /** Giro del PC en radianes */
  yaw: number
  /** Balanceo suave mientras no se ha bajado */
  idle: boolean
}

export interface PcScene {
  update(state: SceneState): void
  setRunning(running: boolean): void
  dispose(): void
}

type Vec = [number, number, number]

// Desplazamiento de cada pieza al desarmar, en milímetros del modelo CAD:
// -X sale por el vidrio, -Y hacia el frente, +Z hacia arriba.
const OFFSETS: Record<string, Vec> = {
  vidrio_lateral: [-340, 0, 0],
  ventilador_frontal_1: [0, -95, 0],
  ventilador_frontal_2: [0, -95, 0],
  ventilador_frontal_3: [0, -95, 0],
  ventilador_trasero: [0, 130, 0],
  placa_madre: [-20, 0, 0],
  procesador: [-120, 0, 40],
  disipador: [-250, 0, 70],
  ventilador_cpu: [-250, -90, 70],
  ram_1: [-160, 20, 100],
  ram_2: [-180, 45, 100],
  ssd_m2: [-150, -50, -10],
  tarjeta_grafica: [-270, -40, -70],
  fuente_poder: [-210, 0, -110],
}
const PIEZAS = new Set([...Object.keys(OFFSETS), 'gabinete'])
const ACTIVE_PULL: Vec = [-70, 0, 10]
const GLOW = new THREE.Color('#7a4bd3')

// El GLB viene en metros con Y hacia arriba: (X, Y, Z) del CAD pasa a (X, Z, -Y).
const toWorld = ([x, y, z]: Vec) => new THREE.Vector3(x, z, -y).multiplyScalar(0.001)

interface Part {
  node: THREE.Object3D
  base: THREE.Vector3
  out: THREE.Vector3
  pull: THREE.Vector3
  materials: THREE.MeshStandardMaterial[]
  glow: number
}

export async function createPcScene(canvas: HTMLCanvasElement, modelUrl: string, reducedMotion: boolean): Promise<PcScene> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = environment
  scene.environmentIntensity = 0.3

  const key = new THREE.DirectionalLight('#ffffff', 1.8)
  key.position.set(-2, 3, 2)
  const rim = new THREE.DirectionalLight('#9b7bff', 1.6)
  rim.position.set(2.5, 0.3, -2)
  scene.add(key, rim, new THREE.AmbientLight('#6b55a8', 0.2))

  const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 20)
  const pivot = new THREE.Group()
  scene.add(pivot)

  const gltf = await new GLTFLoader().loadAsync(modelUrl)
  const model = gltf.scene
  pivot.add(model)
  model.updateMatrixWorld(true)
  const center = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3())
  model.position.sub(center)
  model.updateMatrixWorld(true)

  const parts: Part[] = []
  model.traverse((node) => {
    // Three.js puede renombrar la raíz del GLB, así que cada pieza se reconoce por su propio nombre.
    if (!PIEZAS.has(node.name)) return
    const offset = OFFSETS[node.name]
    const parent = node.parent as THREE.Object3D
    const world = node.getWorldPosition(new THREE.Vector3())
    const localOf = (delta: THREE.Vector3) => parent.worldToLocal(world.clone().add(delta)).sub(node.position)
    const materials: THREE.MeshStandardMaterial[] = []
    node.traverse((child) => {
      const mesh = child as THREE.Mesh
      if (!mesh.isMesh) return
      const list = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((material) => material.clone())
      mesh.material = Array.isArray(mesh.material) ? list : list[0]
      list.forEach((material) => {
        if (node.name === 'vidrio_lateral') {
          // Vidrio claro: se ve el interior sin depender de la transmisión física.
          const glass = material as THREE.MeshPhysicalMaterial
          glass.transparent = true
          glass.opacity = 0.14
          glass.transmission = 0
          glass.roughness = 0.05
          glass.depthWrite = false
        }
        if (node.name === 'gabinete') {
          // Pintura mate: conserva el morado oscuro de la marca bajo la luz.
          const paint = material as THREE.MeshStandardMaterial
          paint.roughness = 0.9
          paint.metalness = 0
        }
        if ('emissive' in material) materials.push(material as THREE.MeshStandardMaterial)
      })
    })
    parts.push({
      node,
      base: node.position.clone(),
      out: localOf(toWorld(offset ?? [0, 0, 0])),
      pull: localOf(toWorld(ACTIVE_PULL)),
      materials,
      glow: 0,
    })
  })

  let target: SceneState = { explode: 0, active: [], yaw: -0.25, idle: true }
  let explode = 0
  let yaw = target.yaw
  let running = false
  let frame = 0
  const pulls = new Map(parts.map((part) => [part, 0]))

  const fit = () => {
    const width = canvas.clientWidth || 1
    const height = canvas.clientHeight || 1
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // En pantallas angostas se aleja la cámara para que quepan las piezas.
    const distance = camera.aspect < 1 ? 1.7 / Math.max(camera.aspect, 0.55) : 1.7
    camera.position.set(-0.78, 0.3, 0.62).normalize().multiplyScalar(distance)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
  }
  const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit)
  resizeObserver?.observe(canvas)
  fit()

  const ease = reducedMotion ? 1 : 0.09
  const draw = (time: number) => {
    explode += (target.explode - explode) * ease
    const wobble = target.idle && !reducedMotion ? Math.sin(time / 2400) * 0.12 : 0
    yaw += (target.yaw + wobble - yaw) * ease
    pivot.rotation.y = yaw
    for (const part of parts) {
      const active = target.active.includes(part.node.name)
      const pull = (pulls.get(part) ?? 0) + ((active ? explode : 0) - (pulls.get(part) ?? 0)) * ease
      pulls.set(part, pull)
      part.node.position.copy(part.base).addScaledVector(part.out, explode).addScaledVector(part.pull, pull)
      part.glow += ((active ? 0.85 : 0) - part.glow) * ease
      for (const material of part.materials) {
        material.emissive.copy(GLOW)
        material.emissiveIntensity = part.glow
        // El vidrio se desvanece al salir para no tapar las piezas.
        if (part.node.name === 'vidrio_lateral') material.opacity = 0.14 * (1 - 0.8 * explode)
      }
    }
    renderer.render(scene, camera)
  }
  const loop = (time: number) => {
    draw(time)
    frame = running ? requestAnimationFrame(loop) : 0
  }

  draw(0)
  return {
    update(state) { target = state },
    setRunning(next) {
      running = next
      if (running && !frame) frame = requestAnimationFrame(loop)
    },
    dispose() {
      running = false
      cancelAnimationFrame(frame)
      resizeObserver?.disconnect()
      model.traverse((child) => {
        const mesh = child as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.geometry.dispose()
        ;(Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((material) => material.dispose())
      })
      environment.dispose()
      pmrem.dispose()
      renderer.dispose()
    },
  }
}
