const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Vue = require('vue');
const { parseComponent, compileToFunctions } = require('vue-template-compiler');
const ts = require('typescript');

// 用真实 Vue 模板触发列表行和右上角关闭按钮。
test('从反查列表查看详情后，关闭详情应回到原筛选列表', async () => {
  const dir = path.join(__dirname, '../src/views/project-urban-operation/page-city-order-3x3');
  const sfc = parseComponent(fs.readFileSync(path.join(dir, 'CaseLookup.vue'), 'utf8'));
  const mod = {};
  const js = ts.transpileModule(sfc.script.content, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const sample = { id: '示例', region: '东城区' };
  Function('exports', 'require', js)(mod, () => ({ filterCases: (field, value) => sample[field] === value ? [sample] : [] }));
  const Dialog = Vue.extend({ ...mod.default, ...compileToFunctions(sfc.template.content) });
  const vm = new Dialog({ propsData: { filter: { field: 'region', value: '东城区', caption: '区域 · 东城区' } } });
  vm.$refs.back = { focus() {} };
  vm.$refs.dialog = { close() { throw new Error('不应关闭整个列表'); } };
  vm.$el = { querySelectorAll: () => [{ focus() {} }] };
  function nodes(node) { return [node, ...(node.children || []).flatMap(nodes)]; }
  const lookup = pred => nodes(vm._render()).find(pred);
  lookup(n => n.data?.staticClass === 'case-result').data.on.click();
  assert.equal(vm.selected.region, '东城区');
  await vm.$nextTick();
  lookup(n => n.tag === 'button' && n.data?.attrs?.['aria-label']).data.on.click();
  assert.equal(vm.selected, null);
  assert.equal(vm.rows.length, 1);
  assert.equal(vm.rows[0].region, '东城区');
  await vm.$nextTick();
});
