import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import InicioView from '../src/views/InicioView'
import { api } from '../src/services/api'
import { createPcScene } from '../src/views/inicio/pcScene'

vi.mock('../src/services/api', () => ({ api: vi.fn() }))
vi.mock('../src/views/inicio/pcScene', () => ({ createPcScene: vi.fn() }))

const categorias = [
  { id: 2, nombre: 'CPU' },
  { id: 6, nombre: 'GPU' },
]

function mockApi(productos: unknown[]) {
  vi.mocked(api).mockImplementation(async (path: string) => {
    if (path === '/api/categorias') return categorias
    if (path.startsWith('/api/productos')) return productos
    throw new Error(`Ruta no esperada: ${path}`)
  })
}

const openInicio = () => render(<MemoryRouter><InicioView /></MemoryRouter>)

beforeEach(() => {
  // jsdom no tiene WebGL: el PC 3D falla y la página debe seguir funcionando.
  vi.mocked(createPcScene).mockRejectedValue(new Error('Sin WebGL'))
  mockApi([])
})

describe('Inicio', () => {
  it('presenta el título y los accesos al armador y al catálogo', async () => {
    openInicio()
    expect(screen.getByRole('heading', { level: 1, name: 'Arma tu próximo PC' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Ir al armador' })[0]).toHaveAttribute('href', '/armado')
    expect(screen.getAllByRole('link', { name: 'Ver catálogo' })[0]).toHaveAttribute('href', '/catalogo')
    await screen.findByText('Todavía no hay productos publicados.')
  })

  it('lista las siete piezas del recorrido en orden de armado', async () => {
    openInicio()
    const piezas = screen.getByRole('list', { name: 'Piezas del recorrido' })
    const nombres = [...piezas.querySelectorAll('button')].map((button) => button.textContent)
    expect(nombres).toEqual(['Gabinete', 'Placa madre', 'Procesador y disipador', 'Memoria RAM', 'Tarjeta gráfica', 'Almacenamiento', 'Fuente de poder'])
    await screen.findByText('Todavía no hay productos publicados.')
  })

  it('enlaza cada pieza y cada categoría con el catálogo filtrado', async () => {
    openInicio()
    await waitFor(() => expect(screen.getByRole('link', { name: 'CPU' })).toHaveAttribute('href', '/catalogo?categoria=2'))
    expect(screen.getByText('Ver procesadores').closest('a')).toHaveAttribute('href', '/catalogo?categoria=2')
    expect(screen.getByText('Ver tarjetas gráficas').closest('a')).toHaveAttribute('href', '/catalogo?categoria=6')
  })

  it('llena las vitrinas con los productos y su precio', async () => {
    mockApi([{ producto_id: 7, nombre: 'RTX 4070 12 GB', preciounitario: 699.99, categoria: 'GPU', stock: 3 }])
    openInicio()
    const tarjetas = await screen.findAllByText('RTX 4070 12 GB')
    const enlace = tarjetas[0].closest('a')
    expect(enlace).toHaveAttribute('href', '/producto/7')
    expect(enlace).toHaveTextContent('699,99')
    expect(screen.queryByText('Todavía no hay productos publicados.')).not.toBeInTheDocument()
    expect(api).toHaveBeenCalledWith('/api/productos/por-categoria?categoriaId=6&page=0&size=10')
    expect(api).toHaveBeenCalledWith('/api/productos/mas-vendidos?limite=10')
  })

  it('deja las vitrinas listas con tarjetas vacías mientras no hay productos', async () => {
    openInicio()
    expect(await screen.findByText('Todavía no hay productos publicados.')).toBeInTheDocument()
    expect(screen.getByText('Pronto publicaremos las ofertas de la semana.')).toBeInTheDocument()
    expect(screen.getByText('Todavía no hay tarjetas gráficas publicadas.')).toBeInTheDocument()
    for (const titulo of ['Ofertas de la semana', 'Lo más vendido', 'Tarjetas gráficas', 'Procesadores', 'Periféricos', 'Recién llegados']) {
      const seccion = screen.getByRole('heading', { level: 2, name: titulo }).closest('section') as HTMLElement
      expect(seccion.querySelectorAll('.ini-card.vacia')).toHaveLength(5)
    }
  })

  it('muestra las piezas de la tienda aunque la base no tenga categorías', async () => {
    vi.mocked(api).mockImplementation(async () => [])
    openInicio()
    expect(await screen.findByText('Todavía no hay productos publicados.')).toBeInTheDocument()
    const rack = screen.getByRole('heading', { level: 2, name: 'Compra por pieza' }).closest('section') as HTMLElement
    expect(rack.querySelectorAll('a')).toHaveLength(10)
    expect(rack.querySelector('a')).toHaveAttribute('href', '/catalogo')
  })

  it('oculta el lienzo 3D si el navegador no puede dibujarlo', async () => {
    openInicio()
    await waitFor(() => expect(screen.getByLabelText('Recorrido por las piezas de un PC')).toHaveClass('sin3d'))
    expect(screen.queryByText('Cargando el PC en 3D…')).not.toBeInTheDocument()
  })
})
