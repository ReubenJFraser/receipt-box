export const SHELF_LIFE_TYPES = ['perishable', 'pantry_bulk', 'non_food'] as const

export type ShelfLifeType = (typeof SHELF_LIFE_TYPES)[number]

export function normalizeShelfLifeType(value: unknown): ShelfLifeType | null | undefined {
  if (value === undefined) return undefined
  if (value === null || String(value).trim() === '') return null

  const normalized = String(value).trim().toLowerCase()
  if ((SHELF_LIFE_TYPES as readonly string[]).includes(normalized)) {
    return normalized as ShelfLifeType
  }

  throw new Error(`Invalid shelf_life_type: expected one of ${SHELF_LIFE_TYPES.join(', ')}`)
}
