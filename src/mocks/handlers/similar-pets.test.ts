// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { rankSimilarPets } from './pets.handlers'

import type { StoredPet } from '../repository'

const SOURCE_ID = '00000000-0000-4000-8000-000000000000'
const OWNER_ID = '00000000-0000-4000-8000-0000000000aa'
const VIEWER_ID = '00000000-0000-4000-8000-0000000000bb'

function pet(overrides: Partial<StoredPet> & { id: string }): StoredPet {
  return {
    guardianId: OWNER_ID,
    name: overrides.id,
    species: 'dog',
    breed: null,
    sex: 'female',
    ageMonths: 36,
    size: 'medium',
    weightKg: null,
    description: 'A very good dog looking for a forever home.',
    photos: [],
    city: 'Madrid',
    status: 'available',
    isVaccinated: true,
    isNeutered: true,
    isGoodWithKids: true,
    isGoodWithPets: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

const source = pet({ id: SOURCE_ID, ageMonths: 36 })
const OTHER_AGE = 3

function ids(pets: StoredPet[]): string[] {
  return pets.map((p) => p.id)
}

describe('rankSimilarPets', () => {
  it('orders same city+size, same city, same size, neither (scores 5, 3, 2, 0)', () => {
    const candidates = [
      pet({ id: 'd', city: 'Sevilla', size: 'large', ageMonths: OTHER_AGE }),
      pet({ id: 'b', city: 'Madrid', size: 'large', ageMonths: OTHER_AGE }),
      pet({ id: 'c', city: 'Sevilla', size: 'medium', ageMonths: OTHER_AGE }),
      pet({ id: 'a', city: 'Madrid', size: 'medium', ageMonths: OTHER_AGE }),
    ]
    const result = rankSimilarPets(source, candidates, {
      limit: 4,
      viewerId: null,
    })
    expect(ids(result)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('adds one point for the same age group', () => {
    const candidates = [
      pet({ id: 'other-age', city: 'Sevilla', size: 'large', ageMonths: 3 }),
      pet({ id: 'same-age', city: 'Sevilla', size: 'large', ageMonths: 90 }),
    ]
    const result = rankSimilarPets(source, candidates, {
      limit: 4,
      viewerId: null,
    })
    expect(ids(result)).toEqual(['same-age', 'other-age'])
  })

  it('matches city ignoring case and surrounding spaces', () => {
    const candidates = [
      pet({ id: 'size', city: 'Sevilla', ageMonths: OTHER_AGE }),
      pet({
        id: 'city',
        city: '  mADRID ',
        size: 'large',
        ageMonths: OTHER_AGE,
      }),
    ]
    const result = rankSimilarPets(source, candidates, {
      limit: 4,
      viewerId: null,
    })
    expect(ids(result)).toEqual(['city', 'size'])
  })

  it('breaks ties by createdAt desc, then id desc, deterministically', () => {
    const candidates = [
      pet({ id: 'aaa', createdAt: '2026-01-02T00:00:00.000Z' }),
      pet({ id: 'zzz', createdAt: '2026-01-01T00:00:00.000Z' }),
      pet({ id: 'bbb', createdAt: '2026-01-02T00:00:00.000Z' }),
    ]
    const options = { limit: 4, viewerId: null }
    const first = rankSimilarPets(source, candidates, options)
    const second = rankSimilarPets(source, [...candidates].reverse(), options)
    expect(ids(first)).toEqual(['bbb', 'aaa', 'zzz'])
    expect(ids(second)).toEqual(ids(first))
  })

  it('excludes the source, other species and non-available pets', () => {
    const candidates = [
      source,
      pet({ id: 'cat', species: 'cat' }),
      pet({ id: 'reserved', status: 'reserved' }),
      pet({ id: 'adopted', status: 'adopted' }),
      pet({ id: 'withdrawn', status: 'withdrawn' }),
      pet({ id: 'ok' }),
    ]
    const result = rankSimilarPets(source, candidates, {
      limit: 12,
      viewerId: null,
    })
    expect(ids(result)).toEqual(['ok'])
  })

  it("excludes the viewer's own pets only when signed in", () => {
    const candidates = [
      pet({ id: 'mine', guardianId: VIEWER_ID }),
      pet({ id: 'theirs' }),
    ]
    expect(
      ids(
        rankSimilarPets(source, candidates, { limit: 4, viewerId: VIEWER_ID }),
      ),
    ).toEqual(['theirs'])
    expect(
      ids(rankSimilarPets(source, candidates, { limit: 4, viewerId: null })),
    ).toHaveLength(2)
  })

  it('respects the limit', () => {
    const candidates = Array.from({ length: 20 }, (_, i) =>
      pet({ id: `p${String(i).padStart(2, '0')}` }),
    )
    expect(
      rankSimilarPets(source, candidates, { limit: 12, viewerId: null }),
    ).toHaveLength(12)
  })
})
