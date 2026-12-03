import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import { field, imageFallback, money, productId, productImage, productName, productPrice, Row, rowId } from './shared'
import type { PcScene } from './inicio/pcScene'
import '../inicio.css'

interface Paso {
  titulo: string
  texto: string
  categoria: string
  enlace: string
  piezas: string[]
}

// Orden real de armado: cada paso saca una pieza del PC 3D y lleva a su categoría.
const PASOS: Paso[] = [
  { titulo: 'Gabinete', categoria: 'Cubierta', enlace: 'Ver gabinetes', piezas: ['gabinete', 'ventilador_frontal_1', 'ventilador_frontal_2', 'ventilador_frontal_3', 'ventilador_trasero'], texto: 'Guarda todo y decide cuánto aire fresco entra. Revisa que tu tarjeta gráfica quepa a lo largo.' },
  { titulo: 'Placa madre', categoria: 'Motherboard', enlace: 'Ver placas madre', piezas: ['placa_madre'], texto: 'Conecta todas las piezas entre sí. Su socket decide qué procesadores puedes instalar.' },
  { titulo: 'Procesador y disipador', categoria: 'CPU', enlace: 'Ver procesadores', piezas: ['procesador', 'disipador', 'ventilador_cpu'], texto: 'El procesador hace los cálculos; el disipador lo mantiene frío cuando lo exiges.' },
  { titulo: 'Memoria RAM', categoria: 'RAM', enlace: 'Ver memorias', piezas: ['ram_1', 'ram_2'], texto: 'Dos módulos iguales trabajan en doble canal y rinden más que uno solo del mismo tamaño.' },
  { titulo: 'Tarjeta gráfica', categoria: 'GPU', enlace: 'Ver tarjetas gráficas', piezas: ['tarjeta_grafica'], texto: 'Dibuja cada cuadro de tus juegos y acelera la edición de video y el modelado 3D.' },
  { titulo: 'Almacenamiento', categoria: 'Almacenamiento', enlace: 'Ver discos', piezas: ['ssd_m2'], texto: 'Un SSD M.2 va directo sobre la placa madre: el sistema y tus juegos cargan en segundos.' },
  { titulo: 'Fuente de poder', categoria: 'Fuente de poder', enlace: 'Ver fuentes de poder', piezas: ['fuente_poder'], texto: 'Entrega energía estable a todo el equipo. Elige una con margen sobre el consumo total.' },
]

const ICONOS: Record<string, string> = {
  almacenamiento: 'Almacenamiento', cpu: 'chit', 'cpu cooler': 'Ventilador', cubierta: 'Case', 'fuente de poder': 'FuenteDePoder',
  gpu: 'TarjetaGrafica', ram: 'Ram', motherboard: 'Motherboard', perifericos: 'Perifericos', accesorios: 'Mouse',
}
const normalizar = (value: unknown) => String(value ?? '').toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '').trim()
const icono = (nombre: unknown) => `/assets/Iconos/${ICONOS[normalizar(nombre)] ?? 'chit'}.png`

// Tramos del recorrido con la rueda: presentación, siete piezas y cierre.
const INICIO = 0.1
const FIN = 0.9
const TRAMO = (FIN - INICIO) / PASOS.length
const suave = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const pasoDe = (progress: number) => progress < INICIO ? -1 : progress >= FIN ? PASOS.length : Math.floor((progress - INICIO) / TRAMO)

export default function InicioView() {
  const stageRef = useRef<HTMLElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const sceneRef = useRef<PcScene | null>(null)
  const [paso, setPaso] = useState(-1)
  const [modelo, setModelo] = useState<'cargando' | 'listo' | 'sin3d'>('cargando')
  const [categorias, setCategorias] = useState<Row[]>([])
  const [productos, setProductos] = useState<Row[]>([])
  const [cargandoProductos, setCargandoProductos] = useState(true)

  useEffect(() => {
    void api<Row[]>('/api/categorias').then((rows) => setCategorias(Array.isArray(rows) ? rows : [])).catch(() => setCategorias([]))
    void api<Row[]>('/api/productos?page=0&size=8')
      .then((rows) => setProductos(Array.isArray(rows) ? rows : []))
      .catch(() => setProductos([]))
      .finally(() => setCargandoProductos(false))
  }, [])

  const categoriaId = useMemo(() => {
    const ids = new Map(categorias.map((row) => [normalizar(field(row, 'nombre')), rowId(row, 'id', 'id_categoria')]))
    return (nombre: string) => ids.get(normalizar(nombre))
  }, [categorias])
  const enlaceCategoria = (nombre: string) => {
    const id = categoriaId(nombre)
    return id ? `/catalogo?categoria=${id}` : '/catalogo'
  }

  // Carga el PC 3D solo en el navegador, sin bloquear el resto de la página.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false
    let observer: IntersectionObserver | null = null
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    import('./inicio/pcScene')
      .then(({ createPcScene }) => createPcScene(canvas, `${import.meta.env.BASE_URL}modelos/pc-tiendatech.glb`, reduced))
      .then((scene) => {
        if (cancelled) { scene.dispose(); return }
        sceneRef.current = scene
        setModelo('listo')
        if (typeof IntersectionObserver === 'undefined') { scene.setRunning(true); return }
        observer = new IntersectionObserver(([entry]) => scene.setRunning(entry.isIntersecting))
        observer.observe(canvas)
        window.dispatchEvent(new Event('scroll'))
      })
      .catch(() => { if (!cancelled) setModelo('sin3d') })
    return () => {
      cancelled = true
      observer?.disconnect()
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [])

  // La rueda del mouse mueve el recorrido: separa las piezas y destaca la del paso.
  useEffect(() => {
    const onScroll = () => {
      const stage = stageRef.current
      if (!stage) return
      const rect = stage.getBoundingClientRect()
      const travel = Math.max(1, rect.height - window.innerHeight)
      const progress = Math.min(1, Math.max(0, -rect.top / travel))
      const actual = pasoDe(progress)
      setPaso(actual)
      sceneRef.current?.update({
        explode: suave(INICIO * 0.6, INICIO + TRAMO * 0.4, progress) * (1 - suave(FIN - TRAMO * 0.2, FIN + 0.06, progress)),
        active: actual >= 0 && actual < PASOS.length ? PASOS[actual].piezas : [],
        yaw: -0.25 + progress * 0.8,
        idle: progress < 0.02,
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const irAPaso = (index: number) => {
    const stage = stageRef.current
    if (!stage) return
    const travel = stage.offsetHeight - window.innerHeight
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    window.scrollTo({ top: stage.offsetTop + (INICIO + TRAMO * (index + 0.5)) * travel, behavior: reduced ? 'auto' : 'smooth' })
  }

  const actual = paso >= 0 && paso < PASOS.length ? PASOS[paso] : null

  return <div className="ini">
    <section ref={stageRef} className={`ini-stage${modelo === 'sin3d' ? ' sin3d' : ''}`} style={{ height: `${(PASOS.length + 3) * 100}vh` }} aria-label="Recorrido por las piezas de un PC">
      <div className="ini-sticky">
        <canvas ref={canvasRef} className="ini-canvas" aria-hidden="true" />
        {modelo === 'cargando' && <p className="ini-loading" role="status">Cargando el PC en 3D…</p>}

        <div className={`ini-copy ini-intro${paso === -1 ? ' visible' : ''}`}>
          <h1>Arma tu próximo PC</h1>
          <p>Baja con la rueda del mouse para ver cada pieza por dentro y elegir las tuyas.</p>
          <div className="ini-actions">
            <Link className="ini-btn" to="/armado">Ir al armador</Link>
            <Link className="ini-btn ghost" to="/catalogo">Ver catálogo</Link>
          </div>
        </div>

        {PASOS.map((item, index) => <article key={item.titulo} className={`ini-copy ini-step${paso === index ? ' visible' : ''}`} aria-hidden={paso !== index}>
          <p className="ini-count">Pieza {index + 1} de {PASOS.length}</p>
          <h2>{item.titulo}</h2>
          <p>{item.texto}</p>
          <Link className="ini-link" to={enlaceCategoria(item.categoria)} tabIndex={paso === index ? 0 : -1}>{item.enlace}</Link>
        </article>)}

        <div className={`ini-copy ini-outro${paso === PASOS.length ? ' visible' : ''}`}>
          <h2>Siete piezas, un equipo</h2>
          <p>Elígelas una por una en el catálogo, o usa el armador para ver si tu configuración queda equilibrada.</p>
          <div className="ini-actions">
            <Link className="ini-btn" to="/armado">Ir al armador</Link>
            <Link className="ini-btn ghost" to="/catalogo">Ver catálogo</Link>
          </div>
        </div>

        <ol className="ini-rail" aria-label="Piezas del recorrido">
          {PASOS.map((item, index) => <li key={item.titulo}><button type="button" className={paso === index ? 'active' : ''} aria-current={paso === index ? 'step' : undefined} onClick={() => irAPaso(index)}><span>{item.titulo}</span></button></li>)}
        </ol>
        {actual && <p className="ini-sr" aria-live="polite">{actual.titulo}</p>}
      </div>
    </section>

    {categorias.length > 0 && <section className="ini-section ini-parts" aria-labelledby="ini-parts-title">
      <div className="ini-wrap">
        <h2 id="ini-parts-title">Compra por pieza</h2>
        <ul className="ini-rack">
          {categorias.map((row) => {
            const id = rowId(row, 'id', 'id_categoria')
            const nombre = String(field(row, 'nombre') || 'Categoría')
            return <li key={id || nombre}><Link to={`/catalogo?categoria=${id}`}><img src={icono(nombre)} alt="" /><span>{nombre}</span></Link></li>
          })}
        </ul>
      </div>
    </section>}

    <section className="ini-section ini-new" aria-labelledby="ini-new-title">
      <div className="ini-wrap">
        <div className="ini-head">
          <h2 id="ini-new-title">Recién llegados</h2>
          {productos.length > 0 && <Link className="ini-link dark" to="/catalogo">Ver todo el catálogo</Link>}
        </div>
        {cargandoProductos ? <p className="ini-note" role="status">Cargando productos…</p>
          : productos.length ? <ul className="ini-products">
            {productos.map((product) => <li key={productId(product)}>
              <Link to={`/producto/${productId(product)}`}>
                <img src={productImage(product)} alt="" onError={imageFallback} />
                <span className="ini-product-cat">{String(field(product, 'categoria', 'categoria_nombre', 'nombre_categoria') || 'Componente')}</span>
                <span className="ini-product-name">{productName(product)}</span>
                <strong>{money(productPrice(product))}</strong>
              </Link>
            </li>)}
          </ul>
          : <div className="ini-empty">
            <p>Todavía no hay productos publicados.</p>
            <p>Mientras tanto, prueba el armador: eliges tus piezas y te dice si la configuración queda equilibrada.</p>
            <Link className="ini-btn" to="/armado">Abrir el armador</Link>
          </div>}
      </div>
    </section>
  </div>
}
