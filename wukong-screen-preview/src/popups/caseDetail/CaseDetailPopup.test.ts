import { afterEach, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import Popup from './CaseDetailPopup.vue'

vi.mock('viewerjs/dist/viewer.css', () => ({}))
it('请求失败可重试，无流程不伪造节点，附件路径基于悟能地址', async () => {
  vi.stubGlobal('WUKONG_SETTINGS',{wunengUrl:'/wuneng/'})
  vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(new Response('',{status:503})).mockResolvedValueOnce(new Response(JSON.stringify({hasError:false,result:{attachments:[{mediaPath:'image.jpg',mediaUsage:'上报'}],processes:[]}}))))
  const w=mount(Popup,{props:{open:true,caseId:'x'},global:{stubs:{teleport:true}}}); await flushPromises()
  expect(w.get('[role="alert"]').text()).toContain('503'); await w.get('[role="alert"] button').trigger('click'); await flushPromises()
  expect(w.get('img').attributes('src')).toBe(new URL('/wuneng/image.jpg',document.baseURI).href)
  await w.get('[aria-label="办理流程"]').trigger('click'); expect(w.text()).toContain('暂无办理流程'); w.unmount()
})
it('仅展示当前节点的结束时间、角色和操作，不用旧字段补值', async () => {
  const processes = [{id:'1',endTime:'08:45',roleName:'派遣员',actStateName:'已转办'}, {id:'2',actionTime:'09:10',actionName:'完成'}]
  vi.stubGlobal('WUKONG_SETTINGS', {wunengUrl:'/wuneng'})
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({hasError:false,result:{processes}})))
  const w = mount(Popup, {props:{open:true,caseId:'x'}}); await flushPromises()
  await w.get('[aria-label="办理流程"]').trigger('click')
  expect(w.findAll('li').map(node => node.findAll('p').map(p => p.text()))).toEqual([
    ['结束时间：08:45','角色：派遣员','操作：已转办'],
    ['结束时间：—','角色：—','操作：—']
  ])
  w.unmount()
})
const result = (taskNum: string) => new Response(JSON.stringify({ hasError:false, result:{taskNum,processes:[{id:'step',actDefName:'派遣'}]} }))
afterEach(() => vi.unstubAllGlobals())
it('按主键请求一次，切换流程不重新请求，换案不接受迟到响应', async () => {
  let finish!: (value: Response) => void
  vi.stubGlobal('WUKONG_SETTINGS',{wunengUrl:'/wuneng/'})
  const request = vi.fn().mockImplementationOnce(() => new Promise<Response>(resolve => {finish=resolve})).mockResolvedValueOnce(result('第二案'))
  vi.stubGlobal('fetch',request)
  const w = mount(Popup,{props:{open:true,caseId:'A&B'},global:{stubs:{teleport:true}}})
  expect(request.mock.calls[0][0]).toBe('/wuneng/api/cgdbstat/records/info?id=A%26B')
  await w.setProps({caseId:'B'}); await flushPromises(); finish(result('第一案')); await flushPromises()
  expect(w.text()).toContain('第二案'); expect(w.text()).not.toContain('第一案')
  await w.get('[aria-label="办理流程"]').trigger('click'); expect(w.text()).toContain('派遣'); expect(request).toHaveBeenCalledTimes(2)
  await w.get('[aria-label="关闭案件详情"]').trigger('click'); expect(w.emitted('update:open')).toEqual([[false]]); w.unmount()
})
