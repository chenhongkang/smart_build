const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ts = require('D:/workspace/egova-welcon-materials/node_modules/typescript');

const root = path.join(__dirname, 'components/epidemic-header');
const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'), 'utf8'));
const defaults = JSON.parse(fs.readFileSync(path.join(root, 'config/data.json'), 'utf8'));
const interactions = JSON.parse(fs.readFileSync(path.join(root, 'config/interaction.json'), 'utf8'));
const source = fs.readFileSync(path.join(root, 'utils/get-config.ts'), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText;
const moduleScope = { exports: {} };
new Function('module', 'exports', compiled)(moduleScope, moduleScope.exports);
const { getConfigs } = moduleScope.exports;

const config = getConfigs(settings);
const headerFields = settings.configuration.find(item => item.name === 'pageHeader').value;
assert.deepStrictEqual(headerFields.find(item => item.name === 'titleSingleColorType').options.map(item => item.value), ['titleNormal', 'titleGradient']);
assert.strictEqual(headerFields.some(item => item.name === 'chooseTitleColor' || item.name === 'titleMapType'), false);
assert.strictEqual(settings.base.moduleName, 'EpidemicHeader');
assert.deepStrictEqual(config.style, { width: '1540px', height: '146px', left: '190px', top: '14px' });
assert.strictEqual(config.title.text, '北辰区疫情防控指挥平台');
assert.strictEqual(config.title.style.fontSize, '40px');
assert.strictEqual(config.title.style.color, '#F2FCFF');
assert.strictEqual(config.motto.text, '科学防控，动态清零');
assert.strictEqual(defaults.data.length, 6);
assert.deepStrictEqual(defaults.data.map(({ label, value }) => [label, value]), [
  ['筛查街镇', 17], ['核酸采样点', 333], ['核酸采样台数', 1283],
  ['筛查总人数', 928226], ['医护人员', 2292], ['疫苗接种点', 15]
]);
assert.deepStrictEqual(interactions.value, []);

const updated = JSON.parse(JSON.stringify(settings));
const screen = updated.configuration.find(item => item.name === 'screen');
screen.value.find(item => item.name === 'width').value = 900;
const heading = updated.configuration.find(item => item.name === 'pageHeader');
heading.value.find(item => item.name === 'titleFontSize').value = 46;
heading.value.find(item => item.name === 'titleColor').value = '#00FFFF';
assert.strictEqual(getConfigs(updated).style.width, '900px');
assert.strictEqual(getConfigs(updated).title.style.fontSize, '46px');
assert.strictEqual(getConfigs(updated).title.style.color, '#00FFFF');
heading.value.find(item => item.name === 'titleSingleColorType').value = 'titleGradient';
const gradient = getConfigs(updated).title.style;
assert.match(gradient.backgroundImage, /linear-gradient\(to bottom, #FFFFFF 0%, #FFFFFF 30%, #69DEFB 100%\)/);
assert.strictEqual(gradient['-webkit-text-fill-color'], 'transparent');
assert.strictEqual(Object.prototype.hasOwnProperty.call(gradient, 'color'), false);

const preview = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.match(preview, /v-for="\(item, index\) in cardData"/);
assert.match(preview, /\{\{\s*item\.label\s*\}\}/);
assert.match(preview, /\{\{\s*item\.value\s*\}\}/);
assert.doesNotMatch(preview, /地图|数字人|<img\b/);
console.log('页眉组件配置、动态指标和排除边界检查通过');
