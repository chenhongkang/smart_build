const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const skill = __dirname;
const workspace = path.join(skill, 'workspace');
const guide = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8');
assert(!/[A-Za-z]:[\\/]|\/Users\/|\/home\//.test(guide), '技能说明包含机器专属路径');
for (const file of [
    'package.json', 'pnpm-lock.yaml', 'babel.config.js', 'tsconfig.json', 'vue.config.js',
    'scripts/addto.cjs', 'scripts/build.cjs', 'scripts/package-component.py',
    'scripts/package-page.py', 'scripts/page-style.json',
    'src/template/index.ts', 'src/template/index.html', 'src/template/index.scss',
    'src/template/utils/get-config.ts', 'src/template/config/settings.json',
    'src/template/config/data.json', 'src/template/config/interaction.json',
    'src/template/assets/resource/cover.png',
    'src/common/mixins/component.ts', 'src/common/mixins/events.ts',
    'src/common/utils/function.ts', 'src/common/utils/form-data.ts',
    'src/assets/styles/common/_mixin.scss',
    'src/components/treasure-no-data/index.ts',
    'src/components/treasure-no-data/index.html',
    'src/components/treasure-no-data/index.scss',
    'src/components/treasure-no-data/assets/images/notData.png',
    'src/components/treasure-data-loading/index.ts',
    'src/components/treasure-data-loading/index.html',
    'src/components/treasure-data-loading/index.scss',
    'src/components/treasure-data-loading/assets/images/treasure-loading.gif',
    'tests/scaffold.test.cjs', 'tests/build.test.cjs',
]) assert(fs.statSync(path.join(workspace, file)).isFile(), `缺少固化文件：${file}`);
for (const file of ['config/settings.json', 'utils/get-config.ts', 'index.ts']) {
    assert(fs.statSync(path.join(skill, 'references', 'examples', 'basic-info-25', file)).isFile(), `缺少示例文件：${file}`);
}
for (const name of ['processing', 'text', 'color', 'image']) {
    const standard = path.join(skill, 'references', `component-config-${name}-standard.md`);
    assert(fs.statSync(standard).isFile());
    const text = fs.readFileSync(standard, 'utf8');
    assert(!text.includes('packages/basic-info/basic-info-25/'), `${name} 规范仍引用外部仓库`);
    for (const file of ['config/settings.json', 'utils/get-config.ts', 'index.ts']) {
        assert(text.includes(`examples/basic-info-25/${file}`), `${name} 规范缺少固化示例引用：${file}`);
    }
}
assert(!guide.includes('尚未固化'), '技能说明仍将示例标记为未固化');
const check = spawnSync(process.execPath, [path.join(workspace, 'tests/scaffold.test.cjs')], {
    cwd: workspace, encoding: 'utf8',
});
assert.strictEqual(check.status, 0, check.stderr || check.stdout);
console.log('通过：技能目录包含可独立运行的脚手架与规范');
