<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  name?: string | null
  size?: 'sm' | 'md'
  showLabel?: boolean
}>(), { name: '', size: 'md', showLabel: true })

// Known public assets; missing images fall back to monograms.
const failed = ref(false)
const label = computed(() => props.name?.trim() || 'Other store')
const key = computed(() => {
  const name = label.value.toLowerCase()
  if (/\bcoles\b/.test(name)) return 'coles'
  if (/\b(woolworths|woolies)\b/.test(name)) return 'woolworths'
  if (/\baldi\b/.test(name)) return 'aldi'
  return 'other'
})
const logo = computed(() => key.value !== 'other' ? `/images/stores/${key.value}.svg` : null)
watch(key, () => { failed.value = false })
const config = computed(() => ({
  coles: { letter: 'C', color: 'bg-red-700 text-white' },
  woolworths: { letter: 'W', color: 'bg-green-800 text-white' },
  aldi: { letter: 'A', color: 'bg-blue-900 text-white' },
  other: { letter: label.value === 'Other store' ? '?' : label.value.charAt(0).toUpperCase(), color: 'bg-slate-600 text-white' }
}[key.value]))
</script>

<template>
  <span class="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-surface font-medium" :class="size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'" :title="label" :role="showLabel ? undefined : 'img'" :aria-label="showLabel ? undefined : label">
    <img v-if="logo && !failed" :src="logo" alt="" class="w-auto max-w-24 shrink-0 object-contain rounded-sm bg-white px-0.5" :class="key === 'aldi' ? (size === 'sm' ? 'h-6' : 'h-8') : (size === 'sm' ? 'h-4' : 'h-5')" @error="failed = true" />
    <span v-else aria-hidden="true" class="inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold" :class="config.color">{{ config.letter }}</span>
    <span v-if="showLabel" class="min-w-0 break-words">{{ label }}</span>
  </span>
</template>
