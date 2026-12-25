import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { describe, test } from 'node:test'

const db = await readFile(new URL('../server/utils/db.ts', import.meta.url), 'utf8')

describe('shelf_life_type database migration', () => {
  test('adds nullable shelf_life_type column with check constraint idempotently', () => {
    assert.match(
      db,
      /shelf_life_type TEXT CONSTRAINT grocery_entries_shelf_life_type_check\s+CHECK \(shelf_life_type IS NULL OR shelf_life_type IN \('perishable', 'pantry_bulk', 'non_food'\)\)/
    )
    const addColumn = db.indexOf('ALTER TABLE grocery_entries ADD COLUMN IF NOT EXISTS shelf_life_type TEXT')
    const addConstraint = db.indexOf('ADD CONSTRAINT grocery_entries_shelf_life_type_check')

    assert.notEqual(addColumn, -1)
    assert.ok(addColumn < addConstraint)
    assert.match(db, /WHERE conname = 'grocery_entries_shelf_life_type_check'/)
  })

  test('exposes shelf_life_type in grocery_entry_details view and GroceryEntry type', () => {
    assert.match(db, /entries\.shelf_life_type/)
    assert.match(db, /shelfLifeType: 'perishable' \| 'pantry_bulk' \| 'non_food' \| null/)
  })
})
