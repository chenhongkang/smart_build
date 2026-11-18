const assert = require("node:assert/strict");
const tests = [];
function test(name, run) {
    tests.push({ name, run });
}
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const source = fs.readFileSync(path.join(__dirname, "../src/views/view/package-card.ts"), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
const moduleRef = { exports: {} };
vm.runInNewContext(compiled.outputText, { module: moduleRef, exports: moduleRef.exports, Error });
const { preparePackageCard, loadPreviewCards } = moduleRef.exports;

const fixture = {
    base: { moduleName: "Swiper14", version: "v0.1.48", width: 420, height: 320 },
    configuration: { screen: { x: 0, y: 44, width: 464, height: 360 } }
};

test("从目录名和 style.json 生成本地脚本地址与版本化组件名", () => {
    const card = preparePackageCard({ name: "Swiper14-v0.1.48", style: { top: 0, left: 100 } }, fixture, "/wukongview/");
    assert.equal(card.scriptUrl, "/wukongview/package/Swiper14-v0.1.48/Swiper14.umd.min.js");
    assert.equal(card.componentName, "Swiper14v0148");
    assert.equal(card.packagePath, "/wukongview/package/Swiper14-v0.1.48/");
    assert.equal(card.config.configuration, fixture.configuration);
    assert.equal(card.position.left, "100px");
    assert.equal(card.position.top, "0px");
    assert.equal(card.config.configuration.screen.x, 0);
});

test("包目录名可以与组件编码和版本不同", () => {
    const card = preparePackageCard({ name: "PM202409140", style: {} }, fixture, "/");
    assert.equal(card.scriptUrl, "/package/PM202409140/Swiper14.umd.min.js");
    assert.equal(card.componentName, "Swiper14v0148");
});

test("拒绝缺少配置的包", () => {
    assert.throws(() => preparePackageCard({ name: "Swiper14-v0.1.48", style: {} }, { base: fixture.base }, "/"), /configuration/);
});

test("独立加载多个包：失败卡片保留错误，成功卡片保留配置和静态数据", async () => {
    const cards = [
        { name: "Swiper14-v0.1.48", style: { top: 10, left: 20 } },
        { name: "Broken-v1.0.0", style: { top: 30, left: 40 } }
    ];
    const requests = [];
    const loadedScripts = [];
    const registered = [];
    const result = await loadPreviewCards(cards, "/", {
        async fetchStyle(url) {
            requests.push(url);
            if (url.includes("Broken")) throw new Error("HTTP 404");
            return fixture;
        },
        async loadScript(url, code, version) {
            loadedScripts.push({ url, code, version });
        },
        getExport(name) {
            if (name === "Swiper14v0148") return {
                default: {
                    getConfigs(config) { return { style: { width: config.configuration.screen.width + "px" } }; },
                    staticData: { data: { type: "StaticData", cardData: [{ label: "样例" }] } }
                }
            };
        },
        register(name, component) { registered.push(name); }
    });
    assert.equal(result.length, 2);
    assert.equal(result[0].componentName, "Swiper14v0148");
    assert.equal(result[0].moduleConfig.style.width, "464px");
    assert.equal(result[0].config, fixture);
    assert.equal(result[0].data.type, "StaticData");
    assert.equal(result[0].position.left, "20px");
    assert.equal(result[1].position.left, "40px");
    assert.equal(result[1].error, "HTTP 404");
    assert.deepEqual(requests, ["/package/Swiper14-v0.1.48/style.json", "/package/Broken-v1.0.0/style.json"]);
    assert.equal(loadedScripts.length, 1);
    assert.equal(registered.length, 1);
});

test("将 Swiper14 这类组件导出的原始数据数组作为 cardData 传入", async () => {
    const rows = [{ label: "轮播样例" }];
    const [result] = await loadPreviewCards([{ name: "Swiper14-v0.1.48", style: {} }], "/", {
        async fetchStyle() { return fixture; },
        async loadScript() {},
        getExport() { return { getConfigs() { return {}; }, staticData: { data: rows } }; },
        register() {}
    });
    assert.equal(result.data.type, "StaticData");
    assert.equal(result.data.cardData, rows);
});

test("不同目录的同版本 Bar3d1 等待同一次脚本执行，并保留各自配置和目录", async () => {
    const cards = [
        { name: "PM202409140", style: { top: 500 } },
        { name: "PM202409142", style: { left: 600 } }
    ];
    const base = { moduleName: "Bar3d1", version: "v0.1.45" };
    const loadedScripts = [];
    let exported;
    const result = await loadPreviewCards(cards, "/", {
        async fetchStyle(url) {
            const width = url.includes("PM202409140") ? 420 : 464;
            return { base, configuration: { screen: { width } } };
        },
        async loadScript(url) {
            loadedScripts.push(url);
            // 模拟 loadScript 看到同名脚本标签后立即返回，但首个脚本尚未执行。
            if (loadedScripts.length > 1) return;
            await new Promise(resolve => setImmediate(resolve));
            exported = { getConfigs: config => ({ width: config.configuration.screen.width }) };
        },
        getExport(name) { return name === "Bar3d1v0145" ? exported : undefined; },
        register() {}
    });
    assert.equal(result[0].error, undefined);
    assert.equal(result[1].error, undefined);
    assert.equal(result[0].moduleConfig.width, 420);
    assert.equal(result[1].moduleConfig.width, 464);
    assert.equal(result[1].packagePath, "/package/PM202409142/");
    assert.equal(result[1].position.left, "600px");
    assert.deepEqual(loadedScripts, ["/package/PM202409140/Bar3d1.umd.min.js"]);
});

(async () => {
    for (const { name, run } of tests) {
        await run();
        process.stdout.write(`PASS ${name}\n`);
    }
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
