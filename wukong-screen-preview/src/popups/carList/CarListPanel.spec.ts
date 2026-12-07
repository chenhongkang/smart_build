import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import CarListPanel from './CarListPanel.vue'

describe('CarListPanel', () => {
  it('filters static vehicle data by plate, status, and type without network calls', async () => {
    const wrapper = mount(CarListPanel)
    await flushPromises()

    expect(wrapper.text()).toContain('浙A12345')
    expect(wrapper.text()).not.toContain('正在加载')

    await wrapper.get('[aria-label="车辆状态"]').setValue('在线')
    await flushPromises()
    expect(wrapper.findAll('.vehicle-row')).toHaveLength(6)

    await wrapper.get('[aria-label="车辆类型"]').setValue('环卫车')
    await flushPromises()
    const onlineSanitationVehicles = wrapper.findAll('.vehicle-row')
    expect(onlineSanitationVehicles).toHaveLength(3)
    expect(onlineSanitationVehicles.map(row => row.text())).toEqual(expect.arrayContaining([
      expect.stringContaining('浙A34567'),
      expect.stringContaining('浙B89012'),
      expect.stringContaining('浙A23456'),
    ]))

    await wrapper.get('[aria-label="车牌号"]').setValue('浙A12345')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.findAll('.vehicle-row')).toHaveLength(0)
    expect(wrapper.text()).toContain('暂无车辆')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('resets filtered results to the first page when criteria change', async () => {
    const wrapper = mount(CarListPanel)
    await flushPromises()
    await wrapper.get('[aria-label="下一页"]').trigger('click')
    expect(wrapper.get('[aria-current="page"]').text()).toBe('2')

    await wrapper.get('[aria-label="车辆状态"]').setValue('离线')
    expect(wrapper.get('[aria-current="page"]').text()).toBe('1')
    wrapper.unmount()
  })
})
