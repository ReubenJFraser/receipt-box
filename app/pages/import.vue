<script setup lang="ts">
import { formatCurrency } from '../../shared/utils/money'

type ShelfLifeOption = 'perishable' | 'pantry_bulk' | 'non_food' | ''

type PreviewRecord = {
  purchasedOn: string
  location: string
  item: string
  size: number | null
  unit: string | null
  price: number
  saleItem?: boolean
  nonGrocery?: boolean
  shelfLifeType: ShelfLifeOption
}

const { apiUrl } = useApi()

const rawText = ref('')
const defaultLocation = ref('')
const defaultDate = ref('')
const parsing = ref(false)
const importing = ref(false)
const errorMessage = ref<string | null>(null)
const importResult = ref<{ imported: number, skipped: number, errors: string[] } | null>(null)
const records = ref<PreviewRecord[]>([])

const shelfLifeItems = [
  { label: 'Perishable', value: 'perishable' },
  { label: 'Pantry / bulk', value: 'pantry_bulk' },
  { label: 'Non-food', value: 'non_food' },
  { label: 'Untagged', value: '' }
]

const totalPreviewSpend = computed(() => records.value.reduce((sum, r) => sum + (Number(r.price) || 0), 0))

async function parseReceipt() {
  if (!rawText.value.trim()) {
    errorMessage.value = 'Paste a Woolworths, Coles, or ALDI receipt (text or CSV) first.'
    return
  }
  parsing.value = true
  errorMessage.value = null
  importResult.value = null
  try {
    const res = await $fetch<{
      location: string
      purchasedOn: string
      count: number
      records: Array<Omit<PreviewRecord, 'shelfLifeType'> & { shelfLifeType: ShelfLifeOption | null }>
    }>(apiUrl('/import/parse'), {
      method: 'POST',
      body: {
        text: rawText.value,
        defaultLocation: defaultLocation.value || undefined,
        defaultDate: defaultDate.value || undefined
      }
    })
    records.value = res.records.map(r => ({
      ...r,
      shelfLifeType: (r.shelfLifeType ?? '') as ShelfLifeOption
    }))
    if (!records.value.length) {
      errorMessage.value = 'No line items with prices were detected. Check the format and try again.'
    }
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Failed to parse receipt.'
  } finally {
    parsing.value = false
  }
}

function removeRow(index: number) {
  records.value.splice(index, 1)
}

async function importRecords() {
  if (!records.value.length) return
  importing.value = true
  errorMessage.value = null
  try {
    const payload = records.value.map(r => ({
      purchasedOn: r.purchasedOn,
      location: r.location,
      item: r.item,
      size: r.size,
      unit: r.unit,
      price: r.price,
      saleItem: r.saleItem ?? false,
      nonGrocery: r.shelfLifeType === 'non_food' ? true : (r.nonGrocery ?? false),
      shelfLifeType: r.shelfLifeType || null
    }))
    const res = await $fetch<{ imported: number, skipped: number, errors: string[] }>(apiUrl('/import'), {
      method: 'POST',
      body: { records: payload }
    })
    importResult.value = res
    if (res.imported > 0) {
      records.value = []
      rawText.value = ''
    }
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Import failed.'
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <div class="mx-auto w-full max-w-300">
    <header class="my-[0.9375rem] mb-6 flex items-end justify-between gap-6 max-sm:grid max-sm:grid-cols-1">
      <div>
        <h1 class="leading-[1.04] text-display">Paste &amp; import receipt</h1>
        <p class="mt-1 text-sm text-muted">
          Paste a Woolworths, Coles, or ALDI e-receipt or CSV export, review the inferred shelf-life tags, and import.
        </p>
      </div>
      <UButton to="/highlights" label="View highlights" icon="i-lucide-chart-line" color="neutral" variant="outline" size="sm" />
    </header>

    <section class="mb-8 grid gap-4 rounded-card border border-line bg-surface p-5">
      <div class="grid gap-3 sm:grid-cols-2">
        <UFormField label="Default store (optional)">
          <UInput v-model="defaultLocation" placeholder="Auto-detect (Woolworths, Coles, ALDI)" />
        </UFormField>
        <UFormField label="Default date (optional)">
          <UInput v-model="defaultDate" type="date" />
        </UFormField>
      </div>

      <UFormField label="Receipt text or CSV">
        <UTextarea
          v-model="rawText"
          :rows="8"
          class="w-full font-mono text-sm"
          placeholder="Woolworths Casino&#10;Tax Invoice 25/12/2026&#10;Baby Spinach 120g        $3.50&#10;Rolled Oats 1kg          $4.00"
        />
      </UFormField>

      <div class="flex flex-wrap items-center gap-3">
        <UButton
          type="button"
          label="Parse & preview"
          icon="i-lucide-sparkles"
          :loading="parsing"
          @click="parseReceipt"
        />
        <UButton
          v-if="rawText || records.length"
          type="button"
          label="Clear"
          color="neutral"
          variant="ghost"
          @click="rawText = ''; records = []; errorMessage = null; importResult = null"
        />
      </div>

      <p v-if="errorMessage" class="m-0 text-sm text-error">{{ errorMessage }}</p>
      <p v-if="importResult" class="m-0 text-sm text-success">
        Imported <strong>{{ importResult.imported }}</strong> {{ importResult.imported === 1 ? 'item' : 'items' }}
        <span v-if="importResult.skipped"> ({{ importResult.skipped }} skipped)</span>.
        <NuxtLink to="/highlights" class="underline">See updated highlights</NuxtLink>
      </p>
    </section>

    <section v-if="records.length" class="mb-10 rounded-card border border-line bg-surface p-5">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 class="m-0 text-title">Preview ({{ records.length }} {{ records.length === 1 ? 'item' : 'items' }})</h2>
          <p class="m-0 mt-1 text-xs text-muted">Total: {{ formatCurrency(totalPreviewSpend) }} — adjust any shelf-life tag before importing.</p>
        </div>
        <UButton
          type="button"
          :label="`Import ${records.length} ${records.length === 1 ? 'item' : 'items'}`"
          icon="i-lucide-upload"
          color="primary"
          :loading="importing"
          @click="importRecords"
        />
      </div>

      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-sm">
          <thead>
            <tr class="border-b border-line text-left text-xs uppercase tracking-[0.06em] text-muted">
              <th class="px-2 py-2">Date</th>
              <th class="px-2 py-2">Store</th>
              <th class="px-2 py-2">Item</th>
              <th class="px-2 py-2">Size</th>
              <th class="px-2 py-2">Price</th>
              <th class="px-2 py-2">Shelf life</th>
              <th class="px-2 py-2 text-right">Remove</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in records" :key="`${row.item}-${index}`" class="border-b border-line last:border-b-0">
              <td class="px-2 py-2 whitespace-nowrap tabular-nums">{{ row.purchasedOn }}</td>
              <td class="px-2 py-2 whitespace-nowrap"><StoreBadge :name="row.location" size="sm" /></td>
              <td class="px-2 py-2 font-medium">{{ row.item }}</td>
              <td class="px-2 py-2 whitespace-nowrap text-muted">{{ row.size !== null ? `${row.size} ${row.unit ?? ''}`.trim() : '—' }}</td>
              <td class="px-2 py-2 whitespace-nowrap tabular-nums">{{ formatCurrency(row.price) }}</td>
              <td class="px-2 py-2">
                <USelect
                  v-model="row.shelfLifeType"
                  :items="shelfLifeItems"
                  size="xs"
                  class="w-36"
                  aria-label="Shelf life type"
                />
              </td>
              <td class="px-2 py-2 text-right">
                <UButton
                  type="button"
                  icon="i-lucide-trash-2"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  aria-label="Remove row"
                  @click="removeRow(index)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
