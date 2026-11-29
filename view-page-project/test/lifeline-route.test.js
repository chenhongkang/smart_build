const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const VueRouter = require('vue-router');

test('生命线页面可独立访问，不替换已有预览入口', () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/router/index.ts'), 'utf8');
    const routes = Function('return ' + source.split('const routes: Array<RouteConfig> = ')[1].split('];')[0] + ']')();
    const router = new VueRouter({ routes });
    assert.equal(router.match('/view/wuzhong/lifeline').name, 'view-wuzhong-lifeline');
    assert.equal(router.match('/view').name, 'view');
});
