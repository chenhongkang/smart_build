const fs = require('fs');
const path = require('path');

const materials = path.resolve(__dirname, '..');
const source = path.resolve(process.argv[2] || 'D:/workspace/egova-welcon-materials');
const demo = path.resolve(materials, '..');
const candidates = path.join(demo, 'city-lifeline-components-01');
const files = [
    'src/assets/styles/common/_mixin.scss',
    'src/common/mixins/component.ts',
    'src/common/mixins/events.ts',
    'src/common/utils/function.ts',
    'src/common/utils/form-data.ts',
    'src/components/treasure-no-data/assets/images/notData.png',
    'src/components/treasure-data-loading/assets/images/treasure-loading.gif',
    'src/components/treasure-no-data/index.ts',
    'src/components/treasure-no-data/index.html',
    'src/components/treasure-no-data/index.scss',
    'src/components/treasure-data-loading/index.ts',
    'src/components/treasure-data-loading/index.html',
    'src/components/treasure-data-loading/index.scss',
];

function main() {
    if (!fs.existsSync(path.join(source, 'config/lib.js')) || !fs.existsSync(path.join(source, 'src/common/mixins/component.ts'))) {
        throw new Error('原组件库路径无效');
    }
    const copies = files.map(file => [path.join(source, file), path.join(materials, file)]);
    for (const code of fs.readdirSync(candidates)) {
        const directory = path.join(candidates, code);
        if (!fs.statSync(directory).isDirectory() || !/^Lifeline[A-Za-z]+$/.test(code)) continue;
        for (const relative of ['index.ts', 'index.html', 'index.scss', 'utils/get-config.ts',
            'config/settings.json', 'config/data.json', 'config/interaction.json']) {
            copies.push([path.join(directory, relative), path.join(materials, 'components', code, relative)]);
        }
        const resource = path.join(directory, 'assets', 'resource');
        if (fs.existsSync(resource)) {
            for (const name of fs.readdirSync(resource)) {
                copies.push([path.join(resource, name), path.join(materials, 'components', code, 'assets', 'resource', name)]);
            }
        }
    }
    for (const [from, dest] of copies) {
        if (!fs.existsSync(from) || fs.existsSync(dest) || fs.lstatSync(from).isSymbolicLink()) {
            throw new Error('缺少输入、输入为链接或输出已存在：' + from);
        }
    }
    for (const [from, dest] of copies) {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(from, dest, fs.constants.COPYFILE_EXCL);
    }
    console.log('已将只读原库依赖源码和候选组件复制至独立工作区');
}

try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
