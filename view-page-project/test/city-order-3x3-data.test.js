const test = require('node:test');
const assert = require('node:assert/strict');
const data = require('../src/views/project-urban-operation/page-city-order-3x3/data');

test('导出页面各类静态数据并保留原始指标结构', () => {
  assert.deepEqual(data.basic[0], ['社区数', 82, '个']);
  assert.deepEqual(data.stages, [['上报', 1286], ['立案', 1174], ['派遣', 1142], ['处置', 1088], ['核查', 1049], ['办结', 1016]]);
  assert.deepEqual(data.indexes, [['受理', 1240], ['立案', 1174], ['处置', 1088], ['结案', 1016]]);
  assert.deepEqual(data.regions[0], ['东城区', 352, 321, 300, 280]);
  assert.deepEqual(data.trend[0], ['2026-11-18', 862]);
  assert.equal(data.cases.length, 5);
  assert.deepEqual(Object.keys(data.cases[0]), ['id', 'type', 'time', 'date', 'source', 'region', 'address', 'description']);
  assert.deepEqual(data.diagnoses, [['趋势诊断', '上报数较上一日增加 7.3%（1,198 → 1,286 件）'], ['区域诊断', '东城区上报最多，共 352 件，占 27.4%'], ['类型诊断', '占道经营排名第一，共 338 件，占 26.3%']]);
});

test('筛选器按所有支持字段匹配五条实时上报案例', () => {
  assert.equal(data.filterCases('all').length, 5);
  assert.equal(data.filterCases('stage', '上报').length, 5);
  assert.deepEqual(data.filterCases('stage', '处置'), []);
  assert.equal(data.filterCases('region', '东城区').length, 1);
  assert.equal(data.filterCases('source', '微信上报').length, 1);
  assert.equal(data.filterCases('type', '暴露垃圾').length, 1);
  assert.equal(data.filterCases('date', '2026-11-24').length, 5);
  assert.equal(data.filterCases('word', '垃圾').length, 1);
  assert.equal(data.filterCases('word', '共享单车').length, 1);
  assert.deepEqual(data.filterCases('unknown', 'anything'), []);
});
