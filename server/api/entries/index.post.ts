import { normalizeEntry } from '../../utils/entry-input'
import { insertEntry } from '../../utils/entry-query'

export default defineEventHandler(async (event) => {
  const input = normalizeEntry(await readBody(event))
  const entry = await insertEntry({
    ...input,
    shelfLifeType: input.shelfLifeType ?? null,
    size: input.size === null ? null : String(input.size),
    price: String(input.price)
  })
  setResponseStatus(event, 201)
  return entry
})
