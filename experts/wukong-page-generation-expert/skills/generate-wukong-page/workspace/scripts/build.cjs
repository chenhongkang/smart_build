const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const materials = path.resolve(__dirname, '..');
const dist = path.resolve(process.env.MATERIALS_DIST || path.join(materials, 'dist'));

function main() {
    const code = process.argv[2];
    if (!/^(?:Lifeline|Eval)[A-Za-z]+(?:U[a-f0-9]{12})?$/.test(code || '')) throw new Error('组件编码无效');
    const source = path.join(materials, 'components', code);
    if (!fs.existsSync(path.join(source, 'index.ts'))) throw new Error('组件源码不存在');
    const config = JSON.parse(fs.readFileSync(path.join(source, 'config/settings.json'), 'utf8'));
    if (config.base.moduleName !== code || !/^v\d+\.\d+\.\d+$/.test(config.base.version) || !config.base.developer) {
        throw new Error('组件包信息无效');
    }
    if (!dist.startsWith(path.join(materials, 'dist') + path.sep) && dist !== path.join(materials, 'dist')) {
        throw new Error('输出目录必须位于 materials/dist');
    }
    const output = path.join(dist, code);
    if (fs.existsSync(output)) throw new Error('输出目录已存在，不覆盖：' + output);
    const cli = require.resolve('@vue/cli-service/bin/vue-cli-service.js');
    if (!path.resolve(cli).startsWith(path.join(materials, 'node_modules') + path.sep)) {
        throw new Error('CLI 必须由 materials 内的独立依赖提供');
    }
    const args = [cli, 'build', '--target', 'lib', '--name', code,
        '--dest', output, path.join(source, 'index.ts'), '--formats', 'umd-min,umd'];
    const result = spawnSync(process.execPath, args, {
        cwd: materials, env: { ...process.env, NODE_ENV: 'production' }, stdio: 'inherit',
    });
    if (result.error || result.status !== 0 || !fs.existsSync(path.join(output, code + '.umd.min.js'))) {
        throw new Error('真实 UMD 构建失败：' + (result.error ? result.error.message : result.status));
    }
    console.log('已构建：' + output);
}

try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
