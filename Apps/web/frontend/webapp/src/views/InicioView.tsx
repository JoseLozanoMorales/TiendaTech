import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import { field, Row, rowId } from './shared'
import type { PcScene } from './inicio/pcScene'
import Vitrina from './inicio/Vitrina'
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

const normalizar = (value: unknown) => String(value ?? '').toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '').trim()

// Fotos reales de cada tipo de pieza (public/productos), todas en fondo blanco y del mismo tamaño.
const FOTOS_POR_TIPO: Record<string, string[]> = {
  cpu: ['procesador-1', 'procesador-3', 'procesador-4'],
  gpu: ['tarjeta-grafica-1'],
  ram: ['memoria-ram-1', 'memoria-ram-2'],
  motherboard: ['placa-madre-1'],
  almacenamiento: ['ssd-1', 'disco-duro-1', 'ssd-2', 'disco-duro-2'],
  'fuente de poder': ['fuente-poder-3', 'fuente-poder-2', 'fuente-poder-1', 'fuente-poder-4'],
  cubierta: ['gabinete-1', 'gabinete-2', 'gabinete-3'],
  'cpu cooler': ['enfriamiento-2', 'enfriamiento-1'],
  perifericos: ['teclado-1', 'mouse-2', 'audifonos-2', 'mouse-1', 'audifonos-1', 'mouse-3'],
  accesorios: ['mouse-3', 'audifonos-1', 'mouse-1'],
}
const rutaFoto = (archivo: string) => `${import.meta.env.BASE_URL}productos/${archivo}.jpg`
const fotosDe = (tipo: string) => (FOTOS_POR_TIPO[normalizar(tipo)] ?? FOTOS_POR_TIPO.cpu).map(rutaFoto)
const foto = (tipo: unknown) => fotosDe(String(tipo))[0]
// Una foto de cada tipo, para las vitrinas que mezclan productos.
const FOTOS_MEZCLA = ['gpu', 'cpu', 'ram', 'almacenamiento', 'perifericos', 'fuente de poder', 'cubierta', 'cpu cooler', 'motherboard', 'accesorios']
  .map((tipo, index) => { const lista = fotosDe(tipo); return lista[index % lista.length] })
const rotar = (lista: string[], desde: number) => lista.slice(desde).concat(lista.slice(0, desde))

// Mientras la base no tenga categorías, la sección «Compra por pieza» igual muestra las piezas de la tienda.
const CATEGORIAS_BASE: Row[] = ['CPU', 'GPU', 'RAM', 'Motherboard', 'Almacenamiento', 'Fuente de poder', 'Cubierta', 'CPU Cooler', 'Periféricos', 'Accesorios'].map((nombre) => ({ nombre }))

// Vitrinas por categoría, en el orden en que se muestran.
const SECCIONES_CATEGORIA = [
  { categoria: 'GPU', titulo: 'Tarjetas gráficas', subtitulo: 'Para jugar, editar video y modelar en 3D.', etiqueta: 'Tarjeta gráfica', vacio: 'Todavía no hay tarjetas gráficas publicadas.', oscura: false },
  { categoria: 'CPU', titulo: 'Procesadores', subtitulo: 'El cerebro de tu equipo.', etiqueta: 'Procesador', vacio: 'Todavía no hay procesadores publicados.', oscura: true },
  { categoria: 'Periféricos', titulo: 'Periféricos', subtitulo: 'Teclados, mouse y audífonos para tu escritorio.', etiqueta: 'Periférico', vacio: 'Todavía no hay periféricos publicados.', oscura: false },
]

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
  const [vendidos, setVendidos] = useState<Row[]>([])
  const [porCategoria, setPorCategoria] = useState<Record<string, Row[]>>({})
  const [cargando, setCargando] = useState(true)

  // Cada vitrina carga por su lado: si una falla, las demás se muestran igual.
  useEffect(() => {
    let vigente = true
    const lista = (path: string) => api<Row[]>(path).then((rows) => Array.isArray(rows) ? rows : []).catch(() => [] as Row[])
    const cargar = async () => {
      const [cats, nuevos, masVendidos] = await Promise.all([lista('/api/categorias'), lista('/api/productos?page=0&size=10'), lista('/api/productos/mas-vendidos?limite=10')])
      if (!vigente) return
      setCategorias(cats)
      setProductos(nuevos)
      setVendidos(masVendidos)
      const ids = new Map(cats.map((row) => [normalizar(field(row, 'nombre')), rowId(row, 'id', 'id_categoria')]))
      const filas = await Promise.all(SECCIONES_CATEGORIA.map(async ({ categoria }) => {
        const id = ids.get(normalizar(categoria))
        return [categoria, id ? await lista(`/api/productos/por-categoria?categoriaId=${id}&page=0&size=10`) : []] as const
      }))
      if (!vigente) return
      setPorCategoria(Object.fromEntries(filas))
    }
    void cargar().finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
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

    <Vitrina id="ini-ofertas" oscura titulo="Ofertas de la semana" subtitulo="Precios rebajados por tiempo limitado." productos={[]} cargando={false}
      enlace="/catalogo" etiqueta="Oferta" fotos={FOTOS_MEZCLA} vacio="Pronto publicaremos las ofertas de la semana." />

    <section className="ini-section ini-parts" aria-labelledby="ini-parts-title">
      <div className="ini-wrap">
        <h2 id="ini-parts-title">Compra por pieza</h2>
        <ul className="ini-rack">
          {(categorias.length ? categorias : CATEGORIAS_BASE).map((row) => {
            const id = rowId(row, 'id', 'id_categoria')
            const nombre = String(field(row, 'nombre') || 'Categoría')
            return <li key={id || nombre}><Link to={id ? `/catalogo?categoria=${id}` : '/catalogo'}><span className="ini-rack-img"><img src={foto(nombre)} alt="" loading="lazy" /></span><span>{nombre}</span></Link></li>
          })}
        </ul>
      </div>
    </section>

    <section className="ini-promos" aria-label="Accesos rápidos">
      <div className="ini-wrap ini-promos-grid">
        <Link className="ini-promo armador" to="/armado">
          <span className="ini-promo-tag">Armador</span>
          <strong>¿No sabes qué elegir?</strong>
          <span>Escoge tus piezas y te decimos si tu PC queda equilibrada.</span>
          <span className="ini-promo-cta">Probar el armador</span>
        </Link>
        <Link className="ini-promo catalogo" to="/catalogo">
          <span className="ini-promo-tag">Catálogo</span>
          <strong>Todo para tu setup</strong>
          <span>Componentes, periféricos y accesorios en un solo lugar.</span>
          <span className="ini-promo-cta">Ver el catálogo</span>
        </Link>
      </div>
    </section>

    <Vitrina id="ini-vendidos" titulo="Lo más vendido" subtitulo="Lo que más se llevan nuestros clientes." productos={vendidos} cargando={cargando}
      enlace="/catalogo" etiqueta="Más vendido" fotos={rotar(FOTOS_MEZCLA, 3)} vacio="Aquí aparecerán los productos más vendidos." />

    {SECCIONES_CATEGORIA.map((seccion) => <Vitrina key={seccion.categoria} id={`ini-cat-${normalizar(seccion.categoria).replace(/\W+/g, '-')}`}
      titulo={seccion.titulo} subtitulo={seccion.subtitulo} productos={porCategoria[seccion.categoria] ?? []} cargando={cargando}
      enlace={enlaceCategoria(seccion.categoria)} etiqueta={seccion.etiqueta} fotos={fotosDe(seccion.categoria)}
      vacio={seccion.vacio} oscura={seccion.oscura} />)}

    <Vitrina id="ini-new" titulo="Recién llegados" subtitulo="Lo último que entró a la tienda." productos={productos} cargando={cargando}
      enlace="/catalogo" etiqueta="Nuevo" fotos={rotar(FOTOS_MEZCLA, 6)} vacio="Todavía no hay productos publicados." />
  </div>
}
