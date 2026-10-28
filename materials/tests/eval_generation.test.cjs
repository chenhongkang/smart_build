const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const generator = path.join(root, 'scripts', 'generate_eval.py');
const html = path.resolve('C:/Users/陈鸿康/Downloads/ui_skill_test/已生成页面/综合评价-单屏-风格1-3x3.html');
const manifestPath = path.join(root, 'eval-page', 'manifest.json');
const expected = [
    'EvalMap', 'EvalBackground', 'EvalHeader', 'EvalCaption',
    'EvalOverview', 'EvalWaterLevel', 'EvalRanking',
    'EvalDimension', 'EvalRegionScore', 'EvalDistrictCompare',
];

assert(fs.existsSync(html), 'HTML 输入不存在');
const result = spawnSync('python', ['-I', generator, '--check', html], {
    cwd: root, encoding: 'utf8', maxBuffer: 1024 * 1024,
});
assert.strictEqual(result.status, 0, result.stderr || result.stdout);
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
assert.deepStrictEqual(manifest.canvas, [1920, 1080]);
assert.deepStrictEqual(manifest.components.map(item => item.code), expected);
for (const item of manifest.components) {
    const folder = path.join(root, 'components', item.code);
    const settings = JSON.parse(fs.readFileSync(path.join(folder, 'config', 'settings.json'), 'utf8'));
    const data = JSON.parse(fs.readFileSync(path.join(folder, 'config', 'data.json'), 'utf8'));
    const htmlSource = fs.readFileSync(path.join(folder, 'index.html'), 'utf8');
    const componentSource = fs.readFileSync(path.join(folder, 'index.ts'), 'utf8');
    const style = fs.readFileSync(path.join(folder, 'index.scss'), 'utf8');
    assert.strictEqual(settings.base.moduleName, item.code);
    assert.strictEqual(settings.base.moduleText, item.name);
    assert.deepStrictEqual(settings.configuration.find(group => group.name === 'screen').value
        .filter(field => ['x', 'y', 'width', 'height'].includes(field.name)).map(field => field.value), item.bounds);
    assert(htmlSource.includes('TreasureDataLoading') && htmlSource.includes('TreasureNoData'));
    assert(componentSource.includes('loadStaticMeta'));
    assert(style.includes(item.code));
    if (item.code === 'EvalHeader' || (item.code.startsWith('Eval') && !['EvalBackground', 'EvalMap', 'EvalCaption'].includes(item.code))) {
        const fields = settings.configuration.find(group => group.name === '页面内容').value;
        for (const name of ['titleSingleColorType', 'titleColor', 'titleGradientStart', 'titleGradientEnd']) {
            assert(fields.some(field => field.name === name), `${item.code} 缺少标题色模式字段 ${name}`);
        }
        const getConfig = fs.readFileSync(path.join(folder, 'utils', 'get-config.ts'), 'utf8');
        assert(getConfig.includes('titleSingleColorType') && getConfig.includes('titleGradientStart'), `${item.code} 未转译标题颜色模式`);
        assert(!/\bh[12]\s*\{[^}]*-webkit-text-fill-color:transparent/.test(style), `${item.code} 标题的透明文字阻断纯色配置`);
    }
    assert(!style.includes('url("./static/resource/'), `${item.code} 中的 CSS 资源未走构建器解析`);
    assert(Array.isArray(data.dataMapping));
    const built = path.join(root, 'dist', item.code);
    if (fs.existsSync(built)) {
        const generated = fs.readdirSync(built);
        assert(generated.includes(`${item.code}.umd.min.js`));
        assert(generated.includes(`${item.code}.umd.js`));
        assert(['settings', 'data', 'interaction'].every(name =>
            generated.includes(`${item.code}.umd.${name}.js`) && generated.includes(`${item.code}.umd.min.${name}.js`)),
        `${item.code} 异步配置资源缺失`);
    }
    if (item.code.startsWith('Eval') && !['EvalBackground', 'EvalMap', 'EvalHeader', 'EvalCaption'].includes(item.code)) {
        assert(htmlSource.includes('data-component='), `${item.code} 缺少源图形`);
        assert(htmlSource.includes('displayData.text'), `${item.code} 图中文字未绑定数据`);
        assert(!/<(?:p|span|b|h1)None\b/.test(htmlSource), `${item.code} 出现无效的文字标签`);
        assert(data.dataMapping.length > 0, `${item.code} 缺少可编辑数据映射`);
        assert(style.includes('@font-face') && style.includes('data:font/'), `${item.code} 未自包含原 HTML 字体`);
        if (item.code === 'EvalDistrictCompare') {
            const columns = [...htmlSource.matchAll(/<rect class="districtbar-column"[^>]+>/g)].map(match => match[0]);
            assert.strictEqual(columns.length, 25);
            columns.forEach((column, index) => {
                assert(column.includes(`:y="416 - displayData.columnHeights[${index}]"`), `第 ${index + 1} 个柱体没有固定底线`);
            });
        }
    }
}
console.log('通过：HTML 页面拆分为十个可编辑悟空组件');
