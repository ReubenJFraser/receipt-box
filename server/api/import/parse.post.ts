import { parseAuReceiptText } from '../../../shared/utils/au-receipt-parser'
import { inferShelfLifeType } from '../../../shared/utils/shelf-life'

export default defineEventHandler(async (event) => {
  const body = await readBody<{
    text?: string
    defaultLocation?: string
    defaultDate?: string
  }>(event)

  const rawText = typeof body?.text === 'string' ? body.text : ''
  if (!rawText.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'Receipt text or CSV is required' })
  }

  const parsed = parseAuReceiptText(rawText, {
    defaultLocation: body.defaultLocation,
    defaultDate: body.defaultDate
  })

  const records = parsed.records.map(record => ({
    ...record,
    shelfLifeType: inferShelfLifeType({
      item: record.item,
      nonGrocery: record.nonGrocery
    }) ?? null
  }))

  return {
    location: parsed.location,
    purchasedOn: parsed.purchasedOn,
    count: records.length,
    records
  }
})
