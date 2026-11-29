const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const VueRouter = require('vue-router');

test('城管秩序 3×3 使用独立路由，原页面仍可访问', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/router/index.ts'), 'utf8');
  const routes = Function('return ' + source.split('const routes: Array<RouteConfig> = ')[1].split('];')[0] + ']')();
  const router = new VueRouter({ routes });
  assert.equal(router.match('/view/urban-operation/city-order-3x3').name, 'view-urban-operation-city-order-3x3');
  assert.equal(router.match('/view/urban-operation/city-order').name, 'view-urban-operation-city-order');
});
