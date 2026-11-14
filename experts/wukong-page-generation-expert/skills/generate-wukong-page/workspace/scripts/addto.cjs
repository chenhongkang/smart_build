const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');

const materials = path.resolve(__dirname, '..');
const components = path.join(materials, 'components');
const template = path.join(materials, 'src', 'template');
fs.mkdirSync(components, { recursive: true });

function className(name) {
    return name.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('');
}

function main() {
    const name = process.argv[2];
    if (!/^(?:[a-z][a-z0-9]*(?:-[a-z0-9]+)*|[A-Z][A-Za-z0-9]*)$/.test(name || '')) {
        throw new Error('组件名称必须为 kebab-case 或 PascalCase 编码');
    }
    const folder = process.argv[3] ? path.resolve(process.argv[3]) : components;
    if (!folder.startsWith(components + path.sep) && folder !== components) {
        throw new Error('目标目录必须位于 materials/components 内');
    }
    if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) {
        throw new Error('目标目录不存在');
    }
    const realComponents = fs.realpathSync(components);
    const realFolder = fs.realpathSync(folder);
    if (realFolder !== realComponents && !realFolder.startsWith(realComponents + path.sep)) {
        throw new Error('目标目录不能通过符号链接指向 materials/components 之外');
    }
    if (!fs.existsSync(path.join(template, 'config', 'settings.json'))) {
        throw new Error('隔离模板不存在');
    }
    const upper = className(name);
    const uniqueCode = /U[a-f0-9]{12}$/i.test(upper) ? upper : upper + 'U' + randomUUID().replace(/-/g, '').slice(0, 12);
    const dest = path.join(folder, uniqueCode);
    fs.mkdirSync(dest);
    try {
        fs.cpSync(template, dest, { recursive: true, errorOnExist: true, force: false });
        for (const [file, oldText, newText] of [
            ['index.ts', /Template/g, uniqueCode],
            ['index.html', /class="template"/g, `class="${uniqueCode}"`],
            ['index.scss', /\.template/g, `.${uniqueCode}`],
        ]) {
            const location = path.join(dest, file);
            const source = fs.readFileSync(location, 'utf8');
            if (!oldText.test(source)) throw new Error('模板缺少预期占位符：' + file);
            fs.writeFileSync(location, source.replace(oldText, newText));
        }
        const settingsPath = path.join(dest, 'config', 'settings.json');
        const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        settings.base.moduleName = uniqueCode;
        settings.base.moduleText = uniqueCode;
        settings.configuration.find(item => item.name === 'title').value.find(item => item.name === 'name').value = uniqueCode;
        fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 4) + '\n');
    } catch (error) {
        fs.rmSync(dest, { recursive: true, force: true });
        throw error;
    }
    console.log('已从隔离模板创建组件：' + dest);
}

try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
