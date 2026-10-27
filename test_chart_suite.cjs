const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ts = require('D:/workspace/egova-welcon-materials/node_modules/typescript');
const sass = require('D:/workspace/egova-welcon-materials/node_modules/sass');

for (const item of [
  { slug: 'epidemic-case-chart', name: 'EpidemicCaseChart', size: [49, 645, 385, 243], count: 3, title: '阳性病例基本情况' },
  { slug: 'epidemic-testing-chart', name: 'EpidemicTestingChart', size: [1476, 602, 409, 257], count: 4, title: '核酸筛查情况' },
]) {
  const root = path.join(__dirname, 'components', item.slug);
  const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'), 'utf8'));
  const data = JSON.parse(fs.readFileSync(path.join(root, 'config/data.json'), 'utf8'));
  const interaction = JSON.parse(fs.readFileSync(path.join(root, 'config/interaction.json'), 'utf8'));
  const source = fs.readFileSync(path.join(root, 'utils/get-config.ts'), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText;
  const scope = { exports: {} };
  new Function('module', 'exports', js)(scope, scope.exports);
  const parsed = scope.exports.getConfigs(settings);
  assert.strictEqual(settings.base.moduleName, item.name);
  assert.strictEqual(parsed.panelTitle.text, item.title);
  assert.deepStrictEqual([parsed.style.left, parsed.style.top, parsed.style.width, parsed.style.height],
    [item.size[0] + 'px', item.size[1] + 'px', item.size[2] + 'px', item.size[3] + 'px']);
  assert.strictEqual(data.data.length, item.count);
  assert.deepStrictEqual(interaction.value, []);
  assert.ok(data.data.every(row => row.name && row.label && row.value !== undefined));
  const changed = JSON.parse(JSON.stringify(settings));
  changed.configuration.find(entry => entry.name === 'chartTheme').value.find(entry => entry.name === 'chartAccentColor').value = '#FF00FF';
  assert.strictEqual(scope.exports.getConfigs(changed).chartStyle.color, '#FF00FF');
  const markup = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(markup, /v-for=/);
  assert.doesNotMatch(markup, /地图|数字人|<img\b/);
  for (const file of ['index.ts', 'utils/get-config.ts']) {
    const compiled = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
      fileName: file, reportDiagnostics: true,
      compilerOptions: { target: ts.ScriptTarget.ES2019, experimentalDecorators: true },
    });
    assert.deepStrictEqual(compiled.diagnostics, []);
  }
  sass.renderSync({ file: path.join(root, 'index.scss') });
  console.log(item.name + ' 图表数据、颜色和语法检查通过');
}
