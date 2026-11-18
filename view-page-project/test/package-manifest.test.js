const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { scanPackages } = require("../scripts/package-manifest");

const root = path.join(__dirname, "../public/packages");
const names = scanPackages(root);
assert.ok(names.includes("数据轮播"));
assert.ok(names.includes("PM202409140"));
assert.ok(names.includes("PM202409142"));
const expected = fs.readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && fs.existsSync(path.join(root, entry.name, "style.json")))
    .map(entry => entry.name).sort();
assert.deepEqual(names, expected);
console.log(`PASS 扫描到 ${names.length} 个组件包，保留原目录名`);
