<script setup lang="ts">
import { formatCurrency } from '../../shared/utils/money'

type BucketSummary = {
  itemCount: number
  totalSpend: number
}

type FreshTurnoverResponse = {
  startDate: string
  endDate: string
  itemCount: number
  totalSpend: number
  breakdown: {
    perishable: BucketSummary
    pantry_bulk: BucketSummary
    non_food: BucketSummary
    untagged: BucketSummary
  }
  items: {
    id: string
    purchasedOn: string
    location: string
    item: string
    size: number | null
    unit: string | null
    price: number
    category: string | null
  }[]
}

const { apiUrl } = useApi()
const { data, pending, error, refresh } = await useFetch<FreshTurnoverResponse>(apiUrl('/highlights/fresh-turnover'))

const buckets = computed(() => {
  const b = data.value?.breakdown
  if (!b) return []
  return [
    { key: 'perishable', label: 'Perishable (weekly)', count: b.perishable.itemCount, spend: b.perishable.totalSpend, barClass: 'bg-emerald-500' },
    { key: 'pantry_bulk', label: 'Pantry / bulk', count: b.pantry_bulk.itemCount, spend: b.pantry_bulk.totalSpend, barClass: 'bg-amber-500' },
    { key: 'non_food', label: 'Non-food', count: b.non_food.itemCount, spend: b.non_food.totalSpend, barClass: 'bg-slate-400' },
    ...(b.untagged.itemCount > 0
      ? [{ key: 'untagged', label: 'Untagged', count: b.untagged.itemCount, spend: b.untagged.totalSpend, barClass: 'bg-zinc-300' }]
      : [])
  ]
})

const totalWindowSpend = computed(() => buckets.value.reduce((sum, item) => sum + item.spend, 0))
const perishableShare = computed(() => {
  if (!totalWindowSpend.value) return 0
  return Math.round(((data.value?.totalSpend ?? 0) / totalWindowSpend.value) * 100)
})
</script>

<template>
  <section class="highlight-panel mb-10 border-t border-line pt-6" aria-labelledby="fresh-turnover-heading">
    <div class="mb-4 flex items-end justify-between gap-5 max-sm:items-start">
      <div>
        <h2 id="fresh-turnover-heading">Weekly fresh turnover</h2>
        <p class="mt-[0.3125rem] max-w-170 text-xs text-muted">
          Last 7 days broken down by shelf life so pantry bulk stock and non-food items stay out of your weekly nutrition snapshot.
        </p>
      </div>
      <span v-if="data" class="shrink-0 text-xs text-muted tabular-nums">
        {{ data.startDate }} to {{ data.endDate }}
      </span>
    </div>

    <div v-if="pending" class="rounded-card border border-dashed border-line p-6 text-sm text-muted">
      Loading fresh turnover…
    </div>
    <div v-else-if="error" class="flex items-center justify-between gap-4 rounded-card border border-dashed border-line p-6 text-sm text-muted">
      <span>Could not load weekly fresh turnover.</span>
      <UButton type="button" label="Try again" color="neutral" variant="outline" size="xs" @click="refresh()" />
    </div>
    <div v-else-if="data" class="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div class="grid gap-3 rounded-card border border-line bg-surface p-4">
        <div>
          <p class="m-0 text-xs font-medium text-muted uppercase tracking-[0.06em]">Perishable spend</p>
          <p class="m-0 mt-1 font-display text-3xl font-bold tabular-nums">{{ formatCurrency(data.totalSpend) }}</p>
          <p class="m-0 mt-1 text-xs text-muted">
            {{ data.itemCount }} {{ data.itemCount === 1 ? 'item' : 'items' }} · {{ perishableShare }}% of {{ formatCurrency(totalWindowSpend) }} total
          </p>
        </div>

        <ul v-if="data.items.length" class="m-0 grid list-none gap-1.5 border-t border-line pt-3 p-0 text-sm">
          <li v-for="entry in data.items.slice(0, 5)" :key="entry.id" class="flex items-baseline justify-between gap-3">
            <span class="truncate">{{ entry.item }} <span class="text-xs text-muted">· {{ entry.location }}</span></span>
            <strong class="shrink-0 tabular-nums">{{ formatCurrency(entry.price) }}</strong>
          </li>
        </ul>
        <p v-else class="m-0 border-t border-line pt-3 text-xs text-muted">
          No perishable items recorded in the last 7 days.
        </p>
      </div>

      <div class="grid content-center gap-3 rounded-card border border-line bg-surface p-4">
        <div v-for="bucket in buckets" :key="bucket.key" class="grid gap-1">
          <div class="flex items-baseline justify-between gap-3 text-sm">
            <span class="font-medium">{{ bucket.label }}</span>
            <span class="text-xs text-muted tabular-nums">
              {{ bucket.count }} {{ bucket.count === 1 ? 'item' : 'items' }} · {{ formatCurrency(bucket.spend) }}
            </span>
          </div>
          <span class="block h-2 overflow-hidden rounded-full bg-(--surface-muted)">
            <i
              :class="['block h-full rounded-[inherit]', bucket.barClass]"
              :style="{ width: `${totalWindowSpend > 0 ? Math.max(bucket.spend > 0 ? 2 : 0, (bucket.spend / totalWindowSpend) * 100) : 0}%` }"
            />
          </span>
        </div>
      </div>
    </div>
  </section>
</template>
