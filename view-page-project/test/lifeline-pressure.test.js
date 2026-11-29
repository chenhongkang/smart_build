const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPressureSummary } = require('../src/views/project-wuzhong/page-lifeline/pressure-summary');
const rows = values => values.map((value, i) => ({ label: ['高压', '次高压', '中压', '低压'][i], value }));

test('管网长度变化时，总长、图例占比与扇区长度使用同一组数据', () => {
  const input = rows([1378.27, 2549.06, 3389.33, 2390.12]);
  const initial = buildPressureSummary(input);
  assert.equal(initial.total, '9706.78');
  assert.deepEqual(initial.items.map(i => i.percent), ['14.2', '26.3', '34.9', '24.6']);
  const changed = buildPressureSummary(rows([1, 2, 3, 4]));
  assert.equal(changed.total, '10.00');
  assert.deepEqual(changed.items.map(i => i.percent), ['10.0', '20.0', '30.0', '40.0']);
  assert.deepEqual(changed.option.series[0].data.map(i => i.value), [1, 2, 3, 4]);
  assert.match(changed.option.tooltip.formatter({data: changed.option.series[0].data[1]}), /次高压.*2.*km.*20\.0%/s);
});

test('无有效长度时显示空环，不把四项平分成 25%', () => {
  const summary = buildPressureSummary(rows([0, 0, 0, 0]));
  assert.equal(summary.total, '0.00');
  assert.deepEqual(summary.items.map(i => i.percent), Array(4).fill('0.0'));
  assert.deepEqual(summary.option.series[0].data, []);
  assert.equal(summary.option.series[0].showEmptyCircle, true);
});
