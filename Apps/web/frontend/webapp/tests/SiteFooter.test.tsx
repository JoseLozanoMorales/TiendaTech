import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SiteFooter from '../src/views/SiteFooter'
import { api } from '../src/services/api'

vi.mock('../src/services/api', () => ({ api: vi.fn() }))

beforeEach(() => {
  vi.mocked(api).mockResolvedValue([{ id: 2, nombre: 'CPU' }, { id: 6, nombre: 'GPU' }])
})

describe('Pie de página', () => {
  it('enlaza la tienda, las categorías y la cuenta', async () => {
    render(<MemoryRouter><SiteFooter /></MemoryRouter>)
    expect(await screen.findByRole('link', { name: 'GPU' })).toHaveAttribute('href', '/catalogo?categoria=6')
    screen.getAllByRole('link', { name: 'Arma tu PC' }).forEach((link) => expect(link).toHaveAttribute('href', '/armado'))
    expect(screen.getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('href', '/registro')
    expect(screen.getByText('© 2026 TiendaTech · Arquitectura de microservicios')).toBeInTheDocument()
  })

  it('no muestra datos de contacto mientras no estén confirmados', async () => {
    render(<MemoryRouter><SiteFooter /></MemoryRouter>)
    await screen.findByRole('link', { name: 'GPU' })
    expect(screen.queryByRole('heading', { name: 'Contacto' })).not.toBeInTheDocument()
  })
})
