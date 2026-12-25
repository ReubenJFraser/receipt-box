import { db } from '../../utils/db'

function isDateString(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function defaultWindow() {
  const end = new Date()
  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - 6)
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10)
  }
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const fallback = defaultWindow()

  const startDate = typeof query.start === 'string' && isDateString(query.start)
    ? query.start
    : fallback.startDate
  const endDate = typeof query.end === 'string' && isDateString(query.end)
    ? query.end
    : fallback.endDate

  const sql = db()

  const [perishableItems, breakdownRows] = await Promise.all([
    sql<{
      id: string
      purchasedOn: string | Date
      location: string
      item: string
      size: string | null
      unit: string | null
      price: string
      category: string | null
    }[]>`
      SELECT id::text, purchased_on, location, item, size::text, unit, price::text, category
      FROM grocery_entry_details
      WHERE shelf_life_type = 'perishable'
        AND purchased_on >= ${startDate}::date
        AND purchased_on <= ${endDate}::date
      ORDER BY purchased_on DESC, id DESC
    `,
    sql<{
      bucket: string
      itemCount: string
      totalSpend: string
    }[]>`
      SELECT
        COALESCE(shelf_life_type, 'untagged') AS bucket,
        COUNT(*)::text AS item_count,
        COALESCE(SUM(price), 0)::text AS total_spend
      FROM grocery_entry_details
      WHERE purchased_on >= ${startDate}::date
        AND purchased_on <= ${endDate}::date
      GROUP BY COALESCE(shelf_life_type, 'untagged')
    `
  ])

  type Bucket = { itemCount: number, totalSpend: number }
  const breakdown: Record<string, Bucket> & Record<'perishable' | 'pantry_bulk' | 'non_food' | 'untagged', Bucket> = {
    perishable: { itemCount: 0, totalSpend: 0 },
    pantry_bulk: { itemCount: 0, totalSpend: 0 },
    non_food: { itemCount: 0, totalSpend: 0 },
    untagged: { itemCount: 0, totalSpend: 0 }
  }

  for (const row of breakdownRows) {
    breakdown[row.bucket] = {
      itemCount: Number(row.itemCount),
      totalSpend: Number(row.totalSpend)
    }
  }

  return {
    startDate,
    endDate,
    itemCount: breakdown.perishable.itemCount,
    totalSpend: breakdown.perishable.totalSpend,
    breakdown,
    items: perishableItems.map(row => ({
      ...row,
      purchasedOn: row.purchasedOn instanceof Date
        ? row.purchasedOn.toISOString().slice(0, 10)
        : String(row.purchasedOn).slice(0, 10),
      size: row.size === null ? null : Number(row.size),
      price: Number(row.price)
    }))
  }
})
