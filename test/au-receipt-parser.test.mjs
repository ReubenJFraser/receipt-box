import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { parseAuReceiptText } from '../shared/utils/au-receipt-parser.ts'

describe('parseAuReceiptText', () => {
  test('parses pasted Woolworths email/text receipt and skips totals', () => {
    const sample = `
      Woolworths Casino
      Tax Invoice 25/12/2026
      Baby Spinach 120g        $3.50
      Free Range Eggs 12pk      6.00
      Rolled Oats 1kg          $4.00
      SUBTOTAL                $13.50
      TOTAL                   $13.50
      EFTPOS                  $13.50
    `
    const result = parseAuReceiptText(sample)
    assert.equal(result.location, 'Woolworths')
    assert.equal(result.purchasedOn, '2026-12-25')
    assert.equal(result.records.length, 3)
    assert.deepEqual(result.records[0], {
      purchasedOn: '2026-12-25',
      location: 'Woolworths',
      item: 'Baby Spinach 120g',
      size: 120,
      unit: 'g',
      price: 3.5,
      saleItem: false
    })
    assert.equal(result.records[1].price, 6)
    assert.equal(result.records[2].unit, 'kg')
  })

  test('parses CSV receipt export', () => {
    const csv = [
      'date,store,item,price',
      '2026-12-24,Coles,"Greek Yoghurt 1kg",$5.50',
      '2026-12-24,ALDI,"Dishwashing Tablets 40pk",$9.99'
    ].join('\n')

    const result = parseAuReceiptText(csv)
    assert.equal(result.records.length, 2)
    assert.equal(result.records[0].location, 'Coles')
    assert.equal(result.records[0].size, 1)
    assert.equal(result.records[0].unit, 'kg')
    assert.equal(result.records[1].location, 'ALDI')
    assert.equal(result.records[1].price, 9.99)
  })
})
