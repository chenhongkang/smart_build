const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const VueRouter = require('vue-router');

test('/map 单独匹配场景预览路由', () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/router/index.ts'), 'utf8');
    const routes = Function('return ' + source.split('const routes: Array<RouteConfig> = ')[1].split('];')[0] + ']')();
    const router = new VueRouter({ routes });
    assert.equal(router.match('/map').name, 'map');
    assert.equal(router.match('/view').name, 'view');
});

test('提交预览时才将场景 UID 编码传给隔离页面，不显示引擎选择', () => {
    const { parseComponent } = require('vue-template-compiler');
    const ts = require('typescript');
    const vue = parseComponent(fs.readFileSync(path.join(__dirname, '../src/views/MapPreview.vue'), 'utf8'));
    const script = ts.transpileModule(vue.script.content, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
    const moduleExports = {};
    Function('require', 'exports', script)(name => name === 'vue' ? require('vue') : { getConfigs: () => ({ base: {} }) }, moduleExports);
    const page = new moduleExports.default();
    page.input = ' scene-1 ';
    page.preview();
    assert.match(page.frameUrl || '', /scene-preview\/index\.html#scene-1$/);
    const firstUrl = page.frameUrl;
    page.input = 'scene&2';
    assert.equal(page.frameUrl, firstUrl);
    page.preview();
    assert.equal(decodeURIComponent(page.frameUrl.split('#')[1]), 'scene&2');
    assert.doesNotMatch(vue.template.content, /<select/);
});
