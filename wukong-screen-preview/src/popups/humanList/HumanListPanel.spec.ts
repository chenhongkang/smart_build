import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
const { loadPeople, loadTypes } = vi.hoisted(() => ({ loadPeople: vi.fn(), loadTypes: vi.fn() }))
vi.mock('./humanApi', () => ({ loadPeople, loadTypes }))

const people = vi.mocked(loadPeople)
const types = vi.mocked(loadTypes)
const row = {
  patrolName: '张巡查', patrolType: { displayName: '网格员' }, human: { unitName: '城市管理局', telMobile: '13800000000', telOffice: '010-123456' },
  patrolState: { patrolStateId: 1, updateTime: '2026-12-07 10:30:00' },
}

const SelectStub = defineComponent({
  props: ['value', 'options', 'placeholder'],
  emits: ['update:value', 'change'],
  setup(props, { emit }) { return () => h('select', { 'aria-label': props.placeholder, value: props.value ?? '', onChange: (e: Event) => { const value = (e.target as HTMLSelectElement).value || undefined; emit('update:value', value); emit('change', value) } }, [h('option', { value: '' }, props.placeholder), ...(props.options ?? []).map((option: { value: string; label: string }) => h('option', { value: option.value }, option.label))]) },
})

vi.mock('ant-design-vue', () => ({
  InputSearch: defineComponent({ props: ['value', 'placeholder'], emits: ['update:value', 'search'], setup(props, { emit }) { return () => h('input', { 'aria-label': '关键词', placeholder: props.placeholder, value: props.value, onInput: (e: Event) => emit('update:value', (e.target as HTMLInputElement).value), onKeydown: (e: KeyboardEvent) => e.key === 'Enter' && emit('search', props.value) }) } }),
  Select: SelectStub,
  InputNumber: defineComponent({ props: ['value'], emits: ['update:value', 'pressEnter'], setup(props, { emit }) { return () => h('input', { 'aria-label': '跳转页码', type: 'number', value: props.value, onInput: (e: Event) => emit('update:value', Number((e.target as HTMLInputElement).value)), onKeydown: (e: KeyboardEvent) => e.key === 'Enter' && emit('pressEnter') }) } }),
  Button: defineComponent({ props: ['disabled'], setup(props, { slots, attrs }) { return () => h('button', { ...attrs, disabled: props.disabled }, slots.default?.()) } }),
  ConfigProvider: defineComponent({ setup(_, { slots }) { return () => slots.default?.() } }),
  theme: { darkAlgorithm: {} },
}))

const { default: HumanListPanel } = await import('./HumanListPanel.vue')
afterEach(() => vi.clearAllMocks())

describe('HumanListPanel', () => {
  it('加载人员信息并展示全部字段和在线状态', async () => {
    types.mockResolvedValue([{ id: 'type-1', displayName: '网格员' }])
    people.mockResolvedValue({ result: [row], totalCount: 1 })
    const wrapper = mount(HumanListPanel)
    await flushPromises()
    expect(wrapper.text()).toContain('人员列表')
    expect(wrapper.text()).toContain('张巡查')
    expect(wrapper.text()).toContain('城市管理局')
    expect(wrapper.text()).toContain('13800000000')
    expect(wrapper.text()).toContain('010-123456')
    expect(wrapper.text()).toContain('在线')
    expect(wrapper.text()).toContain('2026-12-07 10:30:00')
    expect(people).toHaveBeenCalledWith(expect.objectContaining({ page: 1, size: 6 }))
    wrapper.unmount()
  })

  it('按关键词和筛选条件查询，并支持翻页及跳页', async () => {
    types.mockResolvedValue([{ id: 'type-1', displayName: '网格员' }])
    people.mockResolvedValue({ result: [row], totalCount: 18 })
    const wrapper = mount(HumanListPanel)
    await flushPromises()
    await wrapper.get('[aria-label="关键词"]').setValue('张')
    await wrapper.get('[aria-label="关键词"]').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(people).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, keyword: '张' }))
    await wrapper.get('select[aria-label="全部类型"]').setValue('type-1')
    await flushPromises()
    expect(people).toHaveBeenLastCalledWith(expect.objectContaining({ typeId: 'type-1' }))
    await wrapper.get('select[aria-label="在线状态"]').setValue('true')
    await flushPromises()
    expect(people).toHaveBeenLastCalledWith(expect.objectContaining({ state: true }))
    await wrapper.get('[aria-label="下一页"]').trigger('click')
    await flushPromises()
    expect(people).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }))
    await wrapper.get('[aria-label="跳转页码"]').setValue('3')
    await wrapper.get('[aria-label="跳转页码"]').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(people).toHaveBeenLastCalledWith(expect.objectContaining({ page: 3 }))
    wrapper.unmount()
  })

  it.each([new Error('服务暂不可用'), new DOMException('请求超时', 'TimeoutError')])('接口异常时显示暂无数据，再次查询可恢复：%s', async (failure) => {
    types.mockRejectedValueOnce(new Error('类型接口失败'))
    people.mockResolvedValueOnce({ result: [], totalCount: 0 }).mockRejectedValueOnce(failure).mockResolvedValueOnce({ result: [row], totalCount: 1 })
    const wrapper = mount(HumanListPanel)
    await flushPromises()
    expect(wrapper.get('img[alt="暂无数据"]').attributes('src')).toContain('empty-cases.png')
    await wrapper.get('[aria-label="关键词"]').setValue('张')
    await wrapper.get('[aria-label="关键词"]').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(wrapper.find('section img[alt="暂无数据"]').exists()).toBe(true)
    expect(wrapper.text()).not.toMatch(/失败|重试|超时|不可用/)
    await wrapper.get('[aria-label="关键词"]').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(wrapper.text()).toContain('张巡查')
    wrapper.unmount()
  })

  it('忽略较早发出的过期查询响应', async () => {
    types.mockResolvedValue([])
    let resolveFirst!: (value: { result: typeof row[]; totalCount: number }) => void
    people.mockReturnValueOnce(new Promise(resolve => { resolveFirst = resolve }))
      .mockResolvedValueOnce({ result: [{ ...row, patrolName: '最新人员' }], totalCount: 1 })
    const wrapper = mount(HumanListPanel)
    await wrapper.get('[aria-label="关键词"]').setValue('新')
    await wrapper.get('[aria-label="关键词"]').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    resolveFirst({ result: [row], totalCount: 1 })
    await flushPromises()
    expect(wrapper.text()).toContain('最新人员')
    expect(wrapper.text()).not.toContain('张巡查')
    wrapper.unmount()
  })
})
