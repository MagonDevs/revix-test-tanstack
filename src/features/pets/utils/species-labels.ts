import type { Species } from '~/contracts'

export const SPECIES_LABELS: Record<
  Species,
  { singular: string; plural: string }
> = {
  dog: { singular: 'dog', plural: 'dogs' },
  cat: { singular: 'cat', plural: 'cats' },
  rabbit: { singular: 'rabbit', plural: 'rabbits' },
  bird: { singular: 'bird', plural: 'birds' },
  other: { singular: 'other', plural: 'pets' },
}
