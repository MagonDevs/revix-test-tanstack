import { ageGroupOf, type AgeGroup } from '~/contracts'

export function toAgeGroup(ageMonths: number): AgeGroup {
  return ageGroupOf(ageMonths)
}

export function formatAge(ageMonths: number): string {
  const years = Math.floor(ageMonths / 12)
  const months = ageMonths % 12
  if (years === 0) return `${months}m`
  if (months === 0) return `${years}y`
  return `${years}y ${months}m`
}
