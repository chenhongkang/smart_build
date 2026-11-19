const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { scanPackages, ensurePackageManifest } = require("../scripts/package-manifest");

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

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "preview-manifest-"));
try {
    const manifestPath = path.join(tempRoot, "manifest.json");
    fs.mkdirSync(path.join(tempRoot, "中文组件"));
    fs.writeFileSync(path.join(tempRoot, "中文组件", "style.json"), "{}");
    fs.mkdirSync(path.join(tempRoot, "无配置"));

    assert.deepEqual(ensurePackageManifest(tempRoot), ["中文组件"]);
    const original = fs.readFileSync(manifestPath, "utf8");
    assert.deepEqual(JSON.parse(original), ["中文组件"]);
    console.log("PASS 首次生成并保存清单");

    const readdirSync = fs.readdirSync;
    fs.readdirSync = () => { throw new Error("复用清单时不应访问目录列表"); };
    try {
        assert.deepEqual(ensurePackageManifest(tempRoot), ["中文组件"]);
        assert.equal(fs.readFileSync(manifestPath, "utf8"), original);
    } finally {
        fs.readdirSync = readdirSync;
    }
    console.log("PASS 已有清单时不扫描也不改写");

    for (const invalid of ["{", '[123]', '["../外部目录"]']) {
        fs.writeFileSync(manifestPath, invalid);
        assert.throws(() => ensurePackageManifest(tempRoot), /manifest\.json.*格式无效/);
        assert.equal(fs.readFileSync(manifestPath, "utf8"), invalid);
    }
    console.log("PASS 无效清单报错且不会被覆盖");
} finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
}
