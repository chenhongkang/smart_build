const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ts = require('D:/workspace/egova-welcon-materials/node_modules/typescript');
const sass = require('D:/workspace/egova-welcon-materials/node_modules/sass');

const cases = [
  { folder: 'epidemic-left-stats', module: 'EpidemicLeftStats', bounds: [46, 91, 423, 526],
    expected: ['流调管控情况', '累计流调人数'], dataCount: 9 },
  { folder: 'epidemic-right-stats', module: 'EpidemicRightStats', bounds: [1455, 92, 431, 510],
    expected: ['集中隔离管控情况', '道路封控情况'], dataCount: 7 },
  { folder: 'epidemic-timeline', module: 'EpidemicTimeline', bounds: [451, 839, 1018, 240],
    expected: ['阳性确诊每日动态', '阳性核酸复查情况'], dataCount: 4 },
  { folder: 'epidemic-bottom-metrics', module: 'EpidemicBottomMetrics', bounds: [500, 763, 925, 62],
    expected: ['到控区', '管控区', '防范区'], dataCount: 7 },
];

for (const item of cases) {
  const root = path.join(__dirname, 'components', item.folder);
  const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'), 'utf8'));
  const defaults = JSON.parse(fs.readFileSync(path.join(root, 'config/data.json'), 'utf8'));
  const interactions = JSON.parse(fs.readFileSync(path.join(root, 'config/interaction.json'), 'utf8'));
  const configSource = fs.readFileSync(path.join(root, 'utils/get-config.ts'), 'utf8');
  const compiled = ts.transpileModule(configSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText;
  const scope = { exports: {} };
  new Function('module', 'exports', compiled)(scope, scope.exports);
  const { getConfigs } = scope.exports;
  assert.strictEqual(settings.base.moduleName, item.module);
  assert.strictEqual(defaults.data.length, item.dataCount);
  assert.deepStrictEqual(interactions.value, []);
  const result = getConfigs(settings);
  assert.deepStrictEqual([result.style.left, result.style.top, result.style.width, result.style.height],
    [item.bounds[0] + 'px', item.bounds[1] + 'px', item.bounds[2] + 'px', item.bounds[3] + 'px']);
  for (const fragment of item.expected) {
    assert.ok(JSON.stringify(defaults).includes(fragment) || JSON.stringify(settings).includes(fragment) || fs.readFileSync(path.join(root, 'index.html'), 'utf8').includes(fragment), `${item.folder} 缺少 ${fragment}`);
  }
  const updated = JSON.parse(JSON.stringify(settings));
  const screen = updated.configuration.find(entry => entry.name === 'screen');
  screen.value.find(entry => entry.name === 'width').value = 777;
  assert.strictEqual(getConfigs(updated).style.width, '777px');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /v-for=/);
  assert.doesNotMatch(html, /<img\b|地图服务|数字人/);
  for (const file of ['index.ts', 'utils/get-config.ts']) {
    const compiled = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
      fileName: file, reportDiagnostics: true,
      compilerOptions: { target: ts.ScriptTarget.ES2019, experimentalDecorators: true },
    });
    assert.deepStrictEqual(compiled.diagnostics, []);
  }
  sass.renderSync({ file: path.join(root, 'index.scss') });
  console.log(item.module + ' 数据、配置和源码检查通过');
}
