const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Vue = require('vue');
const { parseComponent, compileToFunctions } = require('vue-template-compiler');

// 通过真实模板的事件绑定驱动组件，而不是直接修改组件状态。
function menu() {
    const file = path.join(__dirname, '../src/views/project-wuzhong/page-lifeline/GasMenu.vue');
    assert.ok(fs.existsSync(file), '页面应提供可展开的燃气二级导航');
    const { template, script } = parseComponent(fs.readFileSync(file, 'utf8'));
    const options = Function(script.content.replace('export default', 'return'))();
    const vm = new Vue({ ...options, ...compileToFunctions(template.content) });
    const tree = () => vm._render();
    const trigger = () => tree().children.find(n => n.tag === 'button');
    return { tree, trigger, expanded: () => trigger().data.attrs['aria-expanded'] };
}

test('燃气菜单默认收起，悬停展开，鼠标离开后关闭', () => {
    const m = menu();
    assert.equal(m.expanded(), 'false');
    m.tree().data.on.mouseenter();
    assert.equal(m.expanded(), 'true');
    m.tree().data.on.mouseleave();
    assert.equal(m.expanded(), 'false');
});

test('键盘进入菜单后移走鼠标不打断操作，焦点离开整个菜单才关闭', () => {
    const m = menu();
    m.tree().data.on.focusin();
    m.tree().data.on.mouseleave();
    assert.equal(m.expanded(), 'true');
    m.tree().data.on.focusout({ currentTarget: { contains: () => true }, relatedTarget: {} });
    assert.equal(m.expanded(), 'true');
    m.tree().data.on.focusout({ currentTarget: { contains: () => false }, relatedTarget: null });
    assert.equal(m.expanded(), 'false');
});
