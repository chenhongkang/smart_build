const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const skills = path.resolve(__dirname, '..');
const splitter = path.join(skills, 'split-wukong-page', 'SKILL.md');
const expert = fs.readFileSync(path.join(__dirname, 'SKILL.md'), 'utf8');
const readme = fs.readFileSync(path.join(skills, '..', 'README.md'), 'utf8');

assert.ok(fs.existsSync(splitter), '缺少拆分页面技能');
assert.match(fs.readFileSync(splitter, 'utf8'), /^---\r?\nname: split-wukong-page\r?\n/);
assert.ok(fs.existsSync(path.join(skills, 'generate-wukong-page', 'workspace/scripts/package-page.py')), '新技能缺少页面封包脚本');
assert.match(fs.readFileSync(path.join(skills, 'generate-wukong-page', 'SKILL.md'), 'utf8'), /^---\r?\nname: generate-wukong-page\r?\n/);
assert.ok(!fs.existsSync(path.join(skills, 'generate-wukong-comp')), '旧技能目录仍存在');
assert.match(expert, /使用 `split-wukong-page\/` 拆分/);
assert.match(readme, /skills\/split-wukong-page\/SKILL\.md/);
const splitterContent = fs.readFileSync(splitter, 'utf8');
assert.match(splitterContent, /已确认的预览/);
assert.match(splitterContent, /page-manifest\.json/);
assert.ok(!splitterContent.includes('本试点不实现地图和数字人'));
assert.ok(!splitterContent.includes('提前提供该页面专属的独立整页背景图片'));
assert.ok(expert.includes('generate-wukong-page/'));
assert.ok(splitterContent.includes('generate-wukong-page/'));
assert.ok(!expert.includes('generate-wukong-comp/'));
assert.ok(!splitterContent.includes('generate-wukong-comp/'));
assert.ok(!readme.includes('generate-wukong-comp/'));
console.log('拆分技能目录、标识和流程引用一致');
