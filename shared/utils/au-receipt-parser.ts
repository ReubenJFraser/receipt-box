export type ParsedReceiptRecord = {
  purchasedOn: string
  location: string
  item: string
  size: number | null
  unit: string | null
  price: number
  saleItem?: boolean
  nonGrocery?: boolean
  notes?: string | null
}

const SKIP_LINE_PATTERN = /\b(subtotal|sub-total|total|gst|tax|change|eftpos|visa|mastercard|card|tender|rounding|balance|saved|savings|rewards|flybuys|everyday\s*rewards|thank\s*you|abn|store\s*number|tax\s*invoice|receipt\s*no|qty\s*item|description|amount)\b/i

const STORE_DETECT_PATTERN = /\b(woolworths|coles|aldi)\b/i

const SIZE_UNIT_PATTERN = /\b(\d+(?:\.\d+)?)\s*(kg|g|l|ml|pk|pack)\b/i

const ISO_DATE_PATTERN = /\b(\d{4}-\d{2}-\d{2})\b/
const AU_DATE_PATTERN = /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\b/

function detectStore(text: string): string {
  const match = text.match(STORE_DETECT_PATTERN)
  if (!match) return 'Unknown Store'
  const raw = match[1]!.toLowerCase()
  if (raw === 'woolworths') return 'Woolworths'
  if (raw === 'coles') return 'Coles'
  if (raw === 'aldi') return 'ALDI'
  return match[1]!
}

function detectDate(text: string): string {
  const iso = text.match(ISO_DATE_PATTERN)
  if (iso) return iso[1]!

  const au = text.match(AU_DATE_PATTERN)
  if (au) {
    const day = au[1]!.padStart(2, '0')
    const month = au[2]!.padStart(2, '0')
    const rawYear = au[3]!
    const year = rawYear.length === 2 ? `20${rawYear}` : rawYear
    return `${year}-${month}-${day}`
  }

  return new Date().toISOString().slice(0, 10)
}

function extractSizeAndUnit(itemName: string): { size: number | null, unit: string | null } {
  const match = itemName.match(SIZE_UNIT_PATTERN)
  if (!match) return { size: null, unit: null }
  const size = Number(match[1])
  const rawUnit = match[2]!.toLowerCase()
  const unit = rawUnit === 'l' ? 'L' : rawUnit === 'ml' ? 'mL' : rawUnit === 'pk' ? 'pack' : rawUnit
  return { size: Number.isFinite(size) ? size : null, unit }
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      inQuotes = !inQuotes
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  cells.push(current.trim())
  return cells
}

export function parseAuReceiptText(
  rawText: string,
  options: { defaultLocation?: string, defaultDate?: string } = {}
): { location: string, purchasedOn: string, records: ParsedReceiptRecord[] } {
  const lines = rawText
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)

  const location = options.defaultLocation?.trim() || detectStore(rawText)
  const purchasedOn = options.defaultDate?.trim() || detectDate(rawText)
  const records: ParsedReceiptRecord[] = []

  // Simple CSV detection if header row contains item/price columns
  const firstLine = lines[0]?.toLowerCase() ?? ''
  if (firstLine.includes(',') && firstLine.includes('item') && firstLine.includes('price')) {
    const headers = parseCsvLine(firstLine)
    const idxItem = headers.findIndex(h => h.includes('item') || h.includes('description'))
    const idxPrice = headers.findIndex(h => h.includes('price') || h.includes('amount'))
    const idxDate = headers.findIndex(h => h.includes('date'))
    const idxStore = headers.findIndex(h => h.includes('store') || h.includes('location'))
    const idxSize = headers.findIndex(h => h.includes('size'))
    const idxUnit = headers.findIndex(h => h.includes('unit'))

    for (const line of lines.slice(1)) {
      const cols = parseCsvLine(line)
      const item = (cols[idxItem] ?? '').trim()
      const price = Number((cols[idxPrice] ?? '').replace(/[$,]/g, ''))
      if (!item || !Number.isFinite(price) || price < 0) continue

      const rowSize = idxSize >= 0 && cols[idxSize] ? Number(cols[idxSize]) : null
      const rowUnit = idxUnit >= 0 && cols[idxUnit] ? cols[idxUnit] : null
      const inferred = extractSizeAndUnit(item)

      records.push({
        purchasedOn: (idxDate >= 0 && cols[idxDate] ? detectDate(cols[idxDate]!) : purchasedOn),
        location: (idxStore >= 0 && cols[idxStore] ? cols[idxStore]! : location),
        item,
        size: rowSize && Number.isFinite(rowSize) ? rowSize : inferred.size,
        unit: rowUnit || inferred.unit,
        price
      })
    }
    return { location, purchasedOn, records }
  }

  // Plain-text / pasted email receipt parsing: look for lines ending in a price (e.g. "Baby Spinach 120g  $3.50")
  const itemPricePattern = /^(?:\d+\s*x\s*)?(.+?)\s+\$?\s*(\d+\.\d{2})(?:\s*[A-Z#*]{1,2})?$/

  for (const line of lines) {
    if (SKIP_LINE_PATTERN.test(line)) continue
    const match = line.match(itemPricePattern)
    if (!match) continue

    const item = match[1]!.replace(/\s+/g, ' ').trim()
    const price = Number(match[2])
    if (!item || !Number.isFinite(price) || price < 0 || item.length < 2) continue

    const { size, unit } = extractSizeAndUnit(item)
    records.push({
      purchasedOn,
      location,
      item,
      size,
      unit,
      price,
      saleItem: /\b(special|sale|markdown|save)\b/i.test(line)
    })
  }

  return { location, purchasedOn, records }
}
