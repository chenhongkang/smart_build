const fs = require("fs");
const path = require("path");

function scanPackages(root) {
    if (!fs.existsSync(root)) return [];
    return fs.readdirSync(root, { withFileTypes: true })
        .filter(entry => entry.isDirectory() && fs.existsSync(path.join(root, entry.name, "style.json")))
        .map(entry => entry.name)
        .sort();
}

function ensurePackageManifest(root) {
    const manifestPath = path.join(root, "manifest.json");
    let content;
    try {
        content = fs.readFileSync(manifestPath, "utf8");
    } catch (error) {
        if (error.code !== "ENOENT") throw error;
        const names = scanPackages(root);
        fs.mkdirSync(root, { recursive: true });
        fs.writeFileSync(manifestPath, `${JSON.stringify(names, null, 2)}\n`, { flag: "wx" });
        return names;
    }

    let names;
    try {
        names = JSON.parse(content.charCodeAt(0) === 0xfeff ? content.slice(1) : content);
    } catch {
        throw new Error(`${manifestPath} 格式无效：不是有效的 JSON`);
    }
    if (!Array.isArray(names) || names.some(name =>
        typeof name !== "string" || !name || name === "." || name === ".." || name.includes("/") || name.includes("\\")
    )) {
        throw new Error(`${manifestPath} 格式无效：应为组件目录名数组`);
    }
    return names;
}

module.exports = { scanPackages, ensurePackageManifest };
