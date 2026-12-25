import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { inferShelfLifeType, normalizeShelfLifeType } from '../shared/utils/shelf-life.ts'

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

describe('inferShelfLifeType', () => {
  test('maps nonGrocery flag directly to non_food', () => {
    assert.equal(inferShelfLifeType({ item: 'Mystery Item', nonGrocery: true }), 'non_food')
  })

  test('infers non_food, perishable, and pantry_bulk from Australian grocery names', () => {
    assert.equal(inferShelfLifeType({ item: 'Finish Dishwashing Tablets 40pk' }), 'non_food')
    assert.equal(inferShelfLifeType({ item: 'Whiskas Cat Food 12pk' }), 'non_food')
    assert.equal(inferShelfLifeType({ item: 'Woolworths Free Range Eggs 12pk' }), 'perishable')
    assert.equal(inferShelfLifeType({ item: 'Baby Spinach 120g' }), 'perishable')
    assert.equal(inferShelfLifeType({ item: 'Greek Yoghurt 1kg' }), 'perishable')
    assert.equal(inferShelfLifeType({ item: 'Rolled Oats 1kg' }), 'pantry_bulk')
    assert.equal(inferShelfLifeType({ item: 'Extra Virgin Olive Oil 750mL' }), 'pantry_bulk')
    assert.equal(inferShelfLifeType({ item: 'Tinned Chickpeas 400g' }), 'pantry_bulk')
  })

  test('returns undefined when no rule matches', () => {
    assert.equal(inferShelfLifeType({ item: 'Local Mystery Special' }), undefined)
  })
})
