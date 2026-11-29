const test = require('node:test');
const assert = require('node:assert/strict');
const { indexRing } = require('../src/views/project-urban-operation/page-city-order-3x3/index-ring');

test('案件指数按环节计数绘制，改变件数后扇区、图例与提示保持一致', () => {
  const { items, option } = indexRing([
    ['受理', 6],
    ['立案', 3],
    ['处置', 1],
    ['结案', 0]
  ]);
  assert.deepEqual(
    items.map(x => x.share),
    ['60.0', '30.0', '10.0', '0.0']
  );
  assert.deepEqual(
    option.series[0].data.map(x => [x.name, x.value]),
    [
      ['受理', 6],
      ['立案', 3],
      ['处置', 1],
      ['结案', 0]
    ]
  );
  assert.match(option.tooltip.formatter({ data: items[1] }), /立案.*3 件.*四项环节计数.*30.0%/s);
});
test('四项全为零时不绘制误导的等分扇区', () => {
  const { items, option } = indexRing([
    ['受理', 0],
    ['立案', 0],
    ['处置', 0],
    ['结案', 0]
  ]);
  assert.ok(items.every(x => x.share === '0.0'));
  assert.deepEqual(option.series[0].data, []);
});
