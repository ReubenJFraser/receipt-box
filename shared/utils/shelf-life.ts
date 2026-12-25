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

const NON_FOOD_PATTERN = /\b(dishwash\w*|detergent|laundry|soap|shampoo|conditioner|toothpaste|toothbrush|deodorant|toilet\s*paper|paper\s*towel|tissues?|sponge|bleach|cleaner|bin\s*liner|garbage\s*bag|foil|baking\s*paper|cling\s*wrap|ziploc|batteries|light\s*bulb|cat\s*food|dog\s*food|pet\s*food|kitty\s*litter|cat\s*litter)\b/i

const PERISHABLE_PATTERN = /\b(spinach|lettuce|rocket|kale|broccoli|broccolini|cauliflower|cabbage|capsicum|zucchini|cucumber|tomato\w*|avocado|mushroom\w*|carrot|celery|spring\s*onion|shallot|coriander|parsley|basil|mint|chilli|berr(y|ies)|strawberr\w*|blueberr\w*|raspberr\w*|blackberr\w*|banana|apple|pear|orange|mandarin|lemon|lime|grape|mango|melon|peach|nectarine|plum|kiwi|milk|cream|yoghurt|yogurt|kefir|cheese|butter|egg|eggs|chicken|beef|pork|lamb|turkey|mince|steak|sausage|bacon|ham|salami|fish|salmon|tuna\s*steak|prawn|seafood|tofu|tempeh|bread|sourdough|bagel|wrap|tortilla|crumpet|fresh)\b/i

const PANTRY_BULK_PATTERN = /\b(oats?|rice|pasta|spaghetti|penne|fusilli|noodle|flour|sugar|salt|pepper|spice|herb\s*dried|canned|tinned|tin\b|beans?|lentil|chickpea|passata|stock|broth|sauce|soy\s*sauce|vinegar|oil|olive\s*oil|honey|jam|peanut\s*butter|tahini|cereal|muesli|coffee|tea|cocoa|chocolate|biscuit|cracker|nuts?|almond|walnut|cashew|seed|chia|linseed|quinoa|couscous|coconut\s*milk|uht|long\s*life|frozen)\b/i

export type ShelfLifeInferenceInput = {
  item: string
  category?: string | null
  nonGrocery?: boolean
}

export function inferShelfLifeType(input: ShelfLifeInferenceInput): ShelfLifeType | undefined {
  if (input.nonGrocery) return 'non_food'

  const text = `${input.item} ${input.category ?? ''}`.trim()
  if (!text) return undefined

  if (NON_FOOD_PATTERN.test(text)) return 'non_food'
  if (PERISHABLE_PATTERN.test(text)) return 'perishable'
  if (PANTRY_BULK_PATTERN.test(text)) return 'pantry_bulk'

  return undefined
}
