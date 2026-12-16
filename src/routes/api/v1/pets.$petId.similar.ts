import { createFileRoute } from '@tanstack/react-router'

import { listSimilarPets } from '~/mocks/handlers/pets.handlers'
import { withMockBehaviour } from '~/mocks/latency'

export const Route = createFileRoute('/api/v1/pets/$petId/similar')({
  server: { handlers: { GET: withMockBehaviour(listSimilarPets) } },
})
