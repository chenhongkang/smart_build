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
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });
const moduleRef = { exports: {} };
vm.runInNewContext(compiled.outputText, { module: moduleRef, exports: moduleRef.exports, Error });
const { preparePackageCard, loadPreviewCards, getPackagePage, getGridLayout, getPreviewFrame } = moduleRef.exports;

const fixture = {
    base: { moduleName: "Swiper14", version: "v0.1.48", width: 420, height: 320 },
    configuration: { screen: { x: 0, y: 44, width: 464, height: 360 } }
};

test("从目录名和 style.json 生成本地脚本地址与版本化组件名", () => {
    const card = preparePackageCard({ name: "Swiper14-v0.1.48", style: { top: 0, left: 100 } }, fixture, "/wukongview/");
    assert.equal(card.scriptUrl, "/wukongview/packages/Swiper14-v0.1.48/Swiper14.umd.min.js");
    assert.equal(card.componentName, "Swiper14v0148");
    assert.equal(card.packagePath, "/wukongview/packages/Swiper14-v0.1.48/");
    assert.equal(card.config.configuration, fixture.configuration);
    assert.equal(card.position.left, "100px");
    assert.equal(card.position.top, "0px");
    assert.equal(card.config.configuration.screen.x, 0);
});

test("包目录名可以与组件编码和版本不同", () => {
    const card = preparePackageCard({ name: "PM202409140", style: {} }, fixture, "/");
    assert.equal(card.scriptUrl, "/packages/PM202409140/Swiper14.umd.min.js");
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
    assert.deepEqual(requests, ["/packages/Swiper14-v0.1.48/style.json", "/packages/Broken-v1.0.0/style.json"]);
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
    assert.equal(result[1].packagePath, "/packages/PM202409142/");
    assert.equal(result[1].position.left, "600px");
    assert.deepEqual(loadedScripts, ["/packages/PM202409140/Bar3d1.umd.min.js"]);
});

test("分页保留清单顺序，重复项以首次出现的位置为准", () => {
    const names = ["A2025162", ...Array.from({ length: 24 }, (_, i) => `P${String(i).padStart(2, "0")}`), "A2025162"];
    names[1] = "1111oiu";
    const first = getPackagePage(names, 1);
    assert.equal(first.total, 25);
    assert.equal(first.totalPages, 2);
    assert.equal(first.names.length, 24);
    assert.equal(first.names[0], "A2025162");
    assert.equal(first.names[1], "1111oiu");
    assert.equal(first.names[23], "P22");
    const last = getPackagePage(names, 3);
    assert.equal(last.page, 2);
    assert.equal(last.names.join(","), "P23");
    assert.equal(getPackagePage([], 1).names.length, 0);
});

test("模板搜索先匹配整个清单，再按原顺序分页和去重", () => {
    const names = ["A2025162", ...Array.from({ length: 24 }, (_, i) => `B${i}`), "A202501", "A2025162", "数据轮播"];
    const matches = getPackagePage(names, 1, "  a2025  ");
    assert.equal(matches.total, 2);
    assert.equal(matches.names.join(","), "A2025162,A202501");
    assert.equal(getPackagePage(names, 1, "轮播").names.join(","), "数据轮播");
});

test("无匹配时结果为空，清空关键词后恢复完整清单", () => {
    const names = ["A2025162", "数据轮播"];
    const empty = getPackagePage(names, 2, "未录入");
    assert.equal(empty.total, 0);
    assert.equal(empty.page, 1);
    assert.equal(empty.names.length, 0);
    assert.equal(getPackagePage(names, 1, "  ").names.join(","), "A2025162,数据轮播");
});

test("网格随可用宽度换列，宽屏组件按比例缩小且窄屏不溢出", () => {
    const wide = getGridLayout(992);
    assert.equal(wide.columns, 3);
    assert.equal(wide.width, 320);
    const narrow = getGridLayout(280);
    assert.equal(narrow.columns, 1);
    assert.equal(narrow.width, 280);
    const frame = getPreviewFrame({ style: { width: "1920px", height: "1080px" } }, { base: fixture.base }, 320);
    assert.equal(frame.width, 1920);
    assert.equal(frame.height, 1080);
    assert.equal(frame.displayWidth, 320);
    assert.equal(frame.displayHeight, 180);
    const tall = getPreviewFrame({ style: { width: "100%", height: "960px" } }, fixture, 320);
    assert.equal(tall.width, 420);
    assert.ok(Math.abs(tall.displayHeight - 320) < 0.001);
});

test("中文目录使用编码后的独立路径，预览优先使用各包的数据", async () => {
    const jsonRequests = [];
    const [result] = await loadPreviewCards([{ name: "数据轮播", style: {} }], "/wukongview/", {
        async fetchStyle(url) { jsonRequests.push(url); return fixture; },
        async fetchData(url) { jsonRequests.push(url); return [{ label: "包内数据" }]; },
        async loadScript() {},
        getExport() { return { getConfigs() { return {}; }, staticData: { data: [{ label: "默认数据" }] } }; },
        register() {}
    });
    const root = "/wukongview/packages/%E6%95%B0%E6%8D%AE%E8%BD%AE%E6%92%AD/";
    assert.equal(result.name, "数据轮播");
    assert.equal(result.scriptUrl, `${root}Swiper14.umd.min.js`);
    assert.equal(result.data.cardData[0].label, "包内数据");
    assert.deepEqual(jsonRequests, [`${root}style.json`, `${root}data.json`]);
});

test("翻页时复用已注册的组件，不复用上一页的样例数据", async () => {
    const cache = new Map();
    let scripts = 0;
    let registrations = 0;
    const loader = {
        async fetchStyle() { return fixture; },
        async fetchData(url) { return [url]; },
        async loadScript() { scripts++; },
        getExport() { return { getConfigs() { return {}; } }; },
        register() { registrations++; }
    };
    await loadPreviewCards([{ name: "First", style: {} }], "/", loader, cache);
    const [second] = await loadPreviewCards([{ name: "Second", style: {} }], "/", loader, cache);
    assert.equal(second.data.cardData[0], "/packages/Second/data.json");
    assert.equal(scripts, 1);
    assert.equal(registrations, 1);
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
