import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { normalizeShelfLifeType } from '../shared/utils/shelf-life.ts'

describe('normalizeShelfLifeType', () => {
  test('accepts valid shelf life values case-insensitively and trims whitespace', () => {
    assert.equal(normalizeShelfLifeType('perishable'), 'perishable')
    assert.equal(normalizeShelfLifeType(' PANTRY_BULK '), 'pantry_bulk')
    assert.equal(normalizeShelfLifeType('Non_Food'), 'non_food')
  })

  test('preserves undefined and normalizes empty/null to null', () => {
    assert.equal(normalizeShelfLifeType(undefined), undefined)
    assert.equal(normalizeShelfLifeType(null), null)
    assert.equal(normalizeShelfLifeType('   '), null)
  })

  test('rejects unknown values', () => {
    assert.throws(() => normalizeShelfLifeType('frozen'), /Invalid shelf_life_type/)
  })
})
