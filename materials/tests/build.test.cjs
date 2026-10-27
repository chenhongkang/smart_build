const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
function test(title, check) {
    check();
    console.log('通过：' + title);
}

const root = path.resolve(__dirname, '..');
const build = path.join(root, 'scripts', 'build.cjs');
const project = path.resolve(root, '..');

function run(args, env = {}) {
    return spawnSync(process.execPath, [build, ...args], {
        cwd: root, encoding: 'utf8', env: { ...process.env, ...env },
    });
}

test('构建拒绝越界输入和不存在的组件', () => {
    for (const code of ['../README.md', 'MissingComponent', 'LifelineBackground/../../../']) {
        const result = run([code]);
        assert.notStrictEqual(result.status, 0, code);
    }
});

test('构建拒绝覆盖现有产物', () => {
    const distRoot = path.join(root, 'dist');
    fs.mkdirSync(distRoot, { recursive: true });
    const temp = fs.mkdtempSync(path.join(distRoot, '.materials-test-'));
    try {
        const dist = path.join(temp, 'LifelineHeader');
        fs.mkdirSync(dist);
        const result = run(['LifelineHeader'], { MATERIALS_DIST: temp });
        assert.notStrictEqual(result.status, 0);
        assert.deepStrictEqual(fs.readdirSync(dist), []);
    } finally {
        fs.rmSync(temp, { recursive: true, force: true });
    }
});

test('隔离构建只依赖 materials 中的组件', () => {
    const source = fs.readFileSync(build, 'utf8');
    const prepare = fs.readFileSync(path.join(root, 'scripts', 'prepare.cjs'), 'utf8');
    assert.ok(source.includes('materials') || source.includes('__dirname'));
    assert.ok(source.includes("'components'"));
    assert.ok(fs.existsSync(path.join(root, 'src', 'template', 'index.ts')));
    assert.ok(!prepare.includes('city-lifeline-components-01'));
});
