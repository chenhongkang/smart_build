const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const materials = path.resolve(__dirname, '..');
const script = path.join(materials, 'scripts', 'addto.cjs');
const template = path.join(materials, 'src', 'template');
const components = path.join(materials, 'components');
fs.mkdirSync(components, { recursive: true });
const files = [
    'index.ts', 'index.html', 'index.scss', 'utils/get-config.ts',
    'config/settings.json', 'config/data.json', 'config/interaction.json',
    'assets/resource/cover.png',
];
function run(code, folder) {
    return spawnSync(process.execPath, [script, code, folder], {
        cwd: materials, encoding: 'utf8',
    });
}
function test(name, action) {
    action();
    console.log('通过：' + name);
}

test('固化模板包含八个必要文件及元数据钩子', () => {
    for (const file of files) assert(fs.statSync(path.join(template, file)).isFile(), file);
    assert(fs.readFileSync(path.join(template, 'index.ts'), 'utf8').includes('loadStaticMeta'));
    assert(fs.readFileSync(path.join(template, 'index.html'), 'utf8').includes('TreasureNoData'));
});

test('按照 addto 规则在隔离目录生成组件并保持模板功能', () => {
    const folder = fs.mkdtempSync(path.join(materials, 'components', '.scaffold-test-'));
    try {
        const result = run('lifeline-test', folder);
        assert.strictEqual(result.status, 0, result.stderr);
        const code = fs.readdirSync(folder)[0];
        assert.match(code, /^LifelineTestU[a-f0-9]{12}$/);
        const dest = path.join(folder, code);
        for (const file of files) assert(fs.existsSync(path.join(dest, file)), file);
        assert(fs.readFileSync(path.join(dest, 'index.ts'), 'utf8').includes(`class ${code}`));
        assert(fs.readFileSync(path.join(dest, 'index.ts'), 'utf8').includes('loadStaticMeta'));
        assert(fs.readFileSync(path.join(dest, 'index.html'), 'utf8').includes(`class="${code}"`));
        assert(fs.readFileSync(path.join(dest, 'index.html'), 'utf8').includes('TreasureDataLoading'));
        assert(fs.readFileSync(path.join(dest, 'index.scss'), 'utf8').includes(`.${code}`));
        assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(dest, 'config/settings.json'), 'utf8')).base.moduleName, code);
        assert.deepStrictEqual(fs.readFileSync(path.join(dest, 'config/interaction.json')),
            fs.readFileSync(path.join(template, 'config/interaction.json')));
        const again = run(code, folder);
        assert.notStrictEqual(again.status, 0);
        assert(fs.existsSync(path.join(dest, 'config/settings.json')));
    } finally {
        fs.rmSync(folder, { recursive: true, force: true });
    }
});

test('支持可直接交给隔离构建脚本的 PascalCase 编码', () => {
    const folder = fs.mkdtempSync(path.join(materials, 'components', '.scaffold-test-'));
    try {
        const result = run('LifelineSample', folder);
        assert.strictEqual(result.status, 0, result.stderr);
        const code = fs.readdirSync(folder)[0];
        assert.match(code, /^LifelineSampleU[a-f0-9]{12}$/);
        const dest = path.join(folder, code);
        assert(fs.readFileSync(path.join(dest, 'index.ts'), 'utf8').includes(`class ${code}`));
        assert(fs.readFileSync(path.join(dest, 'index.html'), 'utf8').includes(`class="${code}"`));
        assert.strictEqual(JSON.parse(fs.readFileSync(path.join(dest, 'config/settings.json'), 'utf8')).base.moduleName, code);
    } finally {
        fs.rmSync(folder, { recursive: true, force: true });
    }
});

test('相同名称生成唯一编码且可复用固定编码', () => {
    const folder = fs.mkdtempSync(path.join(materials, 'components', '.scaffold-test-'));
    try {
        const first = run('LifelineSample', folder);
        const second = run('LifelineSample', folder);
        assert.strictEqual(first.status, 0, first.stderr);
        assert.strictEqual(second.status, 0, second.stderr);
        const codes = [first, second].map(result => {
            const match = result.stdout.trim().match(/LifelineSampleU[a-f0-9]{12}$/);
            assert(match, result.stdout);
            return match[0];
        });
        assert.notStrictEqual(codes[0], codes[1]);
        for (const code of codes) {
            const settings = JSON.parse(fs.readFileSync(path.join(folder, code, 'config/settings.json'), 'utf8'));
            assert.strictEqual(settings.base.moduleName, code);
            assert.strictEqual(settings.base.moduleText, code);
            assert.strictEqual(settings.configuration.find(item => item.name === 'title').value[0].value, code);
            assert(fs.readFileSync(path.join(folder, code, 'index.ts'), 'utf8').includes(`class ${code}`));
        }
        const reused = run(codes[0], folder);
        assert.notStrictEqual(reused.status, 0);
        assert(fs.existsSync(path.join(folder, codes[0], 'config/settings.json')));
    } finally {
        fs.rmSync(folder, { recursive: true, force: true });
    }
});

test('已有固定唯一编码按原名称拒绝覆盖', () => {
    const folder = fs.mkdtempSync(path.join(materials, 'components', '.scaffold-test-'));
    try {
        const code = 'LifelineSampleU123456789abc';
        const first = run(code, folder);
        assert.strictEqual(first.status, 0, first.stderr);
        assert(fs.existsSync(path.join(folder, code, 'config/settings.json')));
        assert.notStrictEqual(run(code, folder).status, 0);
    } finally {
        fs.rmSync(folder, { recursive: true, force: true });
    }
});

test('拒绝通过隔离目录内的符号链接写入外部目录', () => {
    const outside = fs.mkdtempSync(path.join(materials, '..', '.scaffold-outside-'));
    const link = path.join(materials, 'components', '.scaffold-link-' + process.pid);
    try {
        fs.symlinkSync(outside, link, 'junction');
        const result = run('LifelineUnsafe', link);
        assert.notStrictEqual(result.status, 0);
        assert.strictEqual(fs.existsSync(path.join(outside, 'LifelineUnsafe')), false);
    } finally {
        if (fs.existsSync(link)) fs.unlinkSync(link);
        fs.rmSync(outside, { recursive: true, force: true });
    }
});

test('拒绝路径逃逸和无效组件编码，不在隔离目录以外写入', () => {
    const before = fs.existsSync(path.join(materials, 'escaped-scaffold'));
    for (const name of ['../escaped-scaffold', 'a/b', 'a\\b', '.']) {
        const result = run(name, path.join(materials, 'components'));
        assert.notStrictEqual(result.status, 0, name);
    }
    assert.strictEqual(fs.existsSync(path.join(materials, 'escaped-scaffold')), before);
    const outside = run('lifeline-unsafe', path.resolve(materials, '..'));
    assert.notStrictEqual(outside.status, 0);
});
