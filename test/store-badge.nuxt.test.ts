import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import StoreBadge from '../app/components/StoreBadge.vue'

describe('StoreBadge', () => {
  it.each(['Coles Casino', 'Woolworths Lismore', 'ALDI', 'Independent grocer'])('preserves the store name: %s', (name) => {
    const wrapper = mount(StoreBadge, { props: { name } })
    expect(wrapper.text()).toContain(name)
  })
  it('provides an accessible name in icon-only mode', () => {
    const wrapper = mount(StoreBadge, { props: { name: 'Coles Casino', showLabel: false } })
    expect(wrapper.attributes('aria-label')).toBe('Coles Casino')
  })
  it('handles an empty store', () => {
    expect(mount(StoreBadge).text()).toContain('Other store')
  })
})
