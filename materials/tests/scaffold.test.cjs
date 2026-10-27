const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const materials = path.resolve(__dirname, '..');
const script = path.join(materials, 'scripts', 'addto.cjs');
const template = path.join(materials, 'src', 'template');
const source = path.resolve('D:/workspace/egova-welcon-materials/src/template');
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

test('保留原仓库模板的八个必要文件及元数据钩子', () => {
    for (const file of files) {
        const target = path.join(template, file);
        assert(fs.existsSync(target), file);
        assert.deepStrictEqual(fs.readFileSync(target), fs.readFileSync(path.join(source, file)), file);
    }
});

test('按照 addto 规则在隔离目录生成组件并保持模板功能', () => {
    const folder = fs.mkdtempSync(path.join(materials, 'components', '.scaffold-test-'));
    try {
        const result = run('lifeline-test', folder);
        assert.strictEqual(result.status, 0, result.stderr);
        const dest = path.join(folder, 'lifeline-test');
        for (const file of files) assert(fs.existsSync(path.join(dest, file)), file);
        assert(fs.readFileSync(path.join(dest, 'index.ts'), 'utf8').includes('class LifelineTest'));
        assert(fs.readFileSync(path.join(dest, 'index.ts'), 'utf8').includes('loadStaticMeta'));
        assert(fs.readFileSync(path.join(dest, 'index.html'), 'utf8').includes('class="lifeline-test"'));
        assert(fs.readFileSync(path.join(dest, 'index.html'), 'utf8').includes('TreasureDataLoading'));
        assert(fs.readFileSync(path.join(dest, 'index.scss'), 'utf8').includes('.lifeline-test'));
        assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(dest, 'config/settings.json'), 'utf8')).base.moduleName, 'LifelineTest');
        assert.deepStrictEqual(fs.readFileSync(path.join(dest, 'config/interaction.json')),
            fs.readFileSync(path.join(template, 'config/interaction.json')));
        const again = run('lifeline-test', folder);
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
        const dest = path.join(folder, 'LifelineSample');
        assert(fs.readFileSync(path.join(dest, 'index.ts'), 'utf8').includes('class LifelineSample'));
        assert(fs.readFileSync(path.join(dest, 'index.html'), 'utf8').includes('class="LifelineSample"'));
        assert.strictEqual(JSON.parse(fs.readFileSync(path.join(dest, 'config/settings.json'), 'utf8')).base.moduleName, 'LifelineSample');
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
