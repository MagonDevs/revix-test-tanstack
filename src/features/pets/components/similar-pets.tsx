import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { ErrorState } from '~/shared/components/error-state'

import { similarPetsQuery } from '../api/pets.queries'
import { SPECIES_LABELS } from '../utils/species-labels'

import { PetCard } from './pet-card'
import { PetCardSkeleton } from './pet-card-skeleton'

import type { Pet } from '../model/pet.model'

const SKELETON_COUNT = 4
const HEADING_ID = 'similar-pets-heading'

export interface SimilarPetsProps {
  pet: Pick<Pet, 'id' | 'name' | 'species'>
}

export function SimilarPets({ pet }: SimilarPetsProps) {
  const { data, isPending, isError, refetch, isRefetching } = useQuery(
    similarPetsQuery(pet.id),
  )

  // The section is optional, so an empty result renders nothing rather than
  // the usual empty state (deliberate departure from US-702).
  if (data && data.length === 0) return null

  const plural = SPECIES_LABELS[pet.species].plural

  return (
    <section
      aria-labelledby={HEADING_ID}
      className="flex flex-col gap-5 border-t border-hairline pt-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 id={HEADING_ID} className="font-display text-xl font-bold text-ink">
          More {plural} like {pet.name}
        </h2>
        <Link
          to="/pets"
          search={{ species: [pet.species] }}
          className="inline-flex min-h-11 items-center rounded-sm font-mono text-xs uppercase tracking-[0.08em] text-mute underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2"
        >
          See all {plural} ›
        </Link>
      </div>

      {isError && !isRefetching ? (
        <ErrorState className="py-8" onRetry={() => void refetch()} />
      ) : (
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {isPending || !data
            ? Array.from({ length: SKELETON_COUNT }, (_, i) => (
                <PetCardSkeleton key={i} />
              ))
            : data.map((similar) => <PetCard key={similar.id} pet={similar} />)}
        </div>
      )}
    </section>
  )
}
