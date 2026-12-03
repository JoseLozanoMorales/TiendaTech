import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { field, imageFallback, money, productId, productImage, productName, productPrice, Row } from '../shared'

interface VitrinaProps {
  id: string
  titulo: string
  subtitulo?: string
  productos: Row[]
  cargando: boolean
  /** A dónde lleva «Ver más» */
  enlace: string
  /** Texto de la etiqueta de cada tarjeta (categoría o tipo de pieza) */
  etiqueta: string
  /** Fotos de muestra para las tarjetas mientras no hay productos */
  fotos: string[]
  /** Mensaje cuando todavía no hay productos en la sección */
  vacio: string
  oscura?: boolean
}

const TARJETAS_VACIAS = 5

// Fila de productos que se desliza de lado, como las vitrinas de las tiendas en línea.
export default function Vitrina({ id, titulo, subtitulo, productos, cargando, enlace, etiqueta, fotos, vacio, oscura = false }: VitrinaProps) {
  const filaRef = useRef<HTMLUListElement | null>(null)
  const mover = (sentido: number) => {
    const fila = filaRef.current
    if (!fila) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    fila.scrollBy?.({ left: sentido * fila.clientWidth * 0.85, behavior: reduced ? 'auto' : 'smooth' })
  }
  const hayProductos = productos.length > 0

  return <section className={`ini-vitrina${oscura ? ' oscura' : ''}`} aria-labelledby={`${id}-titulo`}>
    <div className="ini-wrap">
      <div className="ini-vitrina-panel">
        <div className="ini-vitrina-head">
          <div>
            <h2 id={`${id}-titulo`}>{titulo}</h2>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
          <Link className="ini-vermas" to={enlace}>Ver más</Link>
        </div>

        <div className="ini-fila-marco">
          {hayProductos && <button type="button" className="ini-flecha izq" aria-label={`Ver anteriores de ${titulo}`} onClick={() => mover(-1)}>‹</button>}
          <ul ref={filaRef} className="ini-fila" aria-busy={cargando}>
            {hayProductos ? productos.map((product) => {
              const stock = field(product, 'stock')
              const agotado = typeof stock === 'number' && stock <= 0
              return <li key={productId(product)} className="ini-card">
                <Link to={`/producto/${productId(product)}`}>
                  <span className="ini-card-img"><img src={productImage(product)} alt="" loading="lazy" onError={imageFallback} />{agotado && <em>Agotado</em>}</span>
                  <span className="ini-chip">{String(field(product, 'categoria', 'categoria_nombre', 'nombre_categoria') || etiqueta)}</span>
                  <span className="ini-card-name">{productName(product)}</span>
                  <strong className="ini-card-price">{money(productPrice(product))}</strong>
                  <span className="ini-card-cta">Ver producto</span>
                </Link>
              </li>
            }) : Array.from({ length: TARJETAS_VACIAS }, (_, index) => <li key={index} className="ini-card vacia" aria-hidden="true">
              <span className="ini-card-img"><img src={fotos[index % fotos.length]} alt="" loading="lazy" /></span>
              <span className="ini-chip">{etiqueta}</span>
              <span className="ini-card-name">Próximamente</span>
              <span className="ini-linea precio" />
            </li>)}
          </ul>
          {hayProductos && <button type="button" className="ini-flecha der" aria-label={`Ver siguientes de ${titulo}`} onClick={() => mover(1)}>›</button>}
        </div>
        {!hayProductos && <p className="ini-vitrina-vacia" role="status">{cargando ? 'Cargando productos…' : vacio}</p>}
      </div>
    </div>
  </section>
}
