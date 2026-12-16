import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SimilarPets } from './similar-pets'

import type { Pet } from '../model/pet.model'
import type { ReactNode } from 'react'

const getSimilarPetsFn = vi.fn<(...args: unknown[]) => Promise<unknown>>()

vi.mock('../api/pets.serverfns', () => ({
  getSimilarPetsFn: (...args: unknown[]) => getSimilarPetsFn(...args),
}))

vi.mock('@tanstack/react-router', () => ({
  Link: ({
    children,
    to,
    search,
    className,
  }: {
    children: ReactNode
    to: string
    search?: { species?: string[] }
    className?: string
  }) => (
    <a
      href={`${to}${search?.species ? `?species=${search.species.join(',')}` : ''}`}
      className={className}
    >
      {children}
    </a>
  ),
}))

vi.mock('./pet-card', () => ({
  PetCard: ({ pet }: { pet: Pick<Pet, 'id' | 'name'> }) => (
    <article data-testid="pet-card">{pet.name}</article>
  ),
}))

const source = { id: 'source-id', name: 'Luna', species: 'dog' } as const

function similar(n: number): Pick<Pet, 'id' | 'name'>[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `pet-${i}`,
    name: `Pet ${i}`,
  }))
}

function renderSection(pet: Pick<Pet, 'id' | 'name' | 'species'> = source) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <SimilarPets pet={pet} />
    </QueryClientProvider>,
  )
}

describe('SimilarPets', () => {
  beforeEach(() => {
    getSimilarPetsFn.mockReset()
  })

  it('shows the heading and 4 skeletons while loading', () => {
    getSimilarPetsFn.mockReturnValue(new Promise(() => undefined))
    renderSection()
    expect(
      screen.getByRole('heading', { name: 'More dogs like Luna' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('status')).toHaveLength(4 * 3)
    expect(screen.queryByTestId('pet-card')).not.toBeInTheDocument()
  })

  it('renders one card per result and a pluralised heading and link', async () => {
    getSimilarPetsFn.mockResolvedValue(similar(3))
    renderSection({ id: 'cat-id', name: 'Misu', species: 'cat' })
    expect(await screen.findAllByTestId('pet-card')).toHaveLength(3)
    expect(
      screen.getByRole('region', { name: 'More cats like Misu' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /See all cats/ })).toHaveAttribute(
      'href',
      '/pets?species=cat',
    )
    expect(getSimilarPetsFn).toHaveBeenCalledWith({
      data: { petId: 'cat-id', limit: 4 },
    })
  })

  it('renders nothing when there are no similar pets', async () => {
    getSimilarPetsFn.mockResolvedValue([])
    const { container } = renderSection()
    await waitFor(() => expect(getSimilarPetsFn).toHaveBeenCalled())
    await waitFor(() => expect(container).toBeEmptyDOMElement())
  })

  it('shows an inline error with a retry that refetches', async () => {
    getSimilarPetsFn
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(similar(2))
    renderSection()

    const retry = await screen.findByRole('button', { name: 'Try again' })
    expect(screen.getByText(/We couldn't load this/)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'More dogs like Luna' }),
    ).toBeInTheDocument()

    await userEvent.click(retry)

    expect(await screen.findAllByTestId('pet-card')).toHaveLength(2)
    expect(getSimilarPetsFn).toHaveBeenCalledTimes(2)
  })
})
