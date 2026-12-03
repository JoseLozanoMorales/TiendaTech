import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import { field, Row, rowId } from './shared'

/*
 * Datos de contacto de la tienda. Se llenan cuando estén confirmados;
 * mientras estén vacíos, el pie no muestra esa parte.
 */
const CONTACTO = {
  telefono: '',
  correo: '',
  direccion: '',
  horario: '',
}
const REDES: { nombre: string; url: string }[] = [
  // { nombre: 'Facebook', url: 'https://...' },
]

export default function SiteFooter() {
  const [categorias, setCategorias] = useState<Row[]>([])

  useEffect(() => {
    let vigente = true
    api<Row[]>('/api/categorias')
      .then((rows) => { if (vigente) setCategorias(Array.isArray(rows) ? rows.slice(0, 6) : []) })
      .catch(() => { if (vigente) setCategorias([]) })
    return () => { vigente = false }
  }, [])

  const contacto = [
    CONTACTO.telefono && { etiqueta: 'Teléfono', valor: CONTACTO.telefono, href: `tel:${CONTACTO.telefono.replace(/\s+/g, '')}` },
    CONTACTO.correo && { etiqueta: 'Correo', valor: CONTACTO.correo, href: `mailto:${CONTACTO.correo}` },
    CONTACTO.direccion && { etiqueta: 'Dirección', valor: CONTACTO.direccion },
    CONTACTO.horario && { etiqueta: 'Horario', valor: CONTACTO.horario },
  ].filter(Boolean) as { etiqueta: string; valor: string; href?: string }[]

  return <footer className="site-footer">
    <div className="site-footer-ayuda">
      <div className="site-footer-wrap">
        <div>
          <p className="site-footer-kicker">Estamos para ayudarte</p>
          <p className="site-footer-lema">¿Dudas con tu pedido o con qué piezas elegir?</p>
        </div>
        <div className="site-footer-ayuda-acciones">
          <Link className="site-footer-boton" to="/armado">Arma tu PC</Link>
          <Link className="site-footer-boton ghost" to="/cuenta">Ver mis pedidos</Link>
        </div>
      </div>
    </div>

    <div className="site-footer-wrap site-footer-cols">
      <div className="site-footer-marca">
        <Link className="brand" to="/"><span>TT</span> TiendaTech</Link>
        <p>Componentes y periféricos para armar tu PC a tu medida.</p>
        {REDES.length > 0 && <ul className="site-footer-redes" aria-label="Síguenos">
          {REDES.map((red) => <li key={red.nombre}><a href={red.url} target="_blank" rel="noreferrer">{red.nombre}</a></li>)}
        </ul>}
      </div>

      <nav aria-label="Tienda">
        <h2>Tienda</h2>
        <ul>
          <li><Link to="/catalogo">Productos</Link></li>
          <li><Link to="/armado">Arma tu PC</Link></li>
          <li><Link to="/carrito">Carrito</Link></li>
        </ul>
      </nav>

      <nav aria-label="Categorías">
        <h2>Categorías</h2>
        <ul>
          {categorias.length ? categorias.map((row) => {
            const id = rowId(row, 'id', 'id_categoria')
            const nombre = String(field(row, 'nombre') || 'Categoría')
            return <li key={id || nombre}><Link to={`/catalogo?categoria=${id}`}>{nombre}</Link></li>
          }) : <li><Link to="/catalogo">Ver todas</Link></li>}
        </ul>
      </nav>

      <nav aria-label="Mi cuenta">
        <h2>Mi cuenta</h2>
        <ul>
          <li><Link to="/login">Ingresar</Link></li>
          <li><Link to="/registro">Crear cuenta</Link></li>
          <li><Link to="/recuperacion">Recuperar contraseña</Link></li>
          <li><Link to="/cuenta">Mis pedidos</Link></li>
        </ul>
      </nav>

      {contacto.length > 0 && <div>
        <h2>Contacto</h2>
        <ul>
          {contacto.map((item) => <li key={item.etiqueta}><span className="site-footer-dato">{item.etiqueta}</span>{item.href ? <a href={item.href}>{item.valor}</a> : item.valor}</li>)}
        </ul>
      </div>}
    </div>

    <div className="site-footer-legal">
      <div className="site-footer-wrap">© 2026 TiendaTech · Arquitectura de microservicios</div>
    </div>
  </footer>
}
