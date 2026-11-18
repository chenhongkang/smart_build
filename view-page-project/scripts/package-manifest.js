const fs = require("fs");
const path = require("path");

function scanPackages(root) {
    if (!fs.existsSync(root)) return [];
    return fs.readdirSync(root, { withFileTypes: true })
        .filter(entry => entry.isDirectory() && fs.existsSync(path.join(root, entry.name, "style.json")))
        .map(entry => entry.name)
        .sort();
}

class PackageManifestPlugin {
    constructor(root) {
        this.root = root;
    }

    apply(compiler) {
        compiler.hooks.emit.tap("PackageManifestPlugin", compilation => {
            if (fs.existsSync(this.root)) compilation.contextDependencies.add(this.root);
            else compilation.missingDependencies.add(this.root);
            const manifest = JSON.stringify(scanPackages(this.root));
            compilation.assets["packages/manifest.json"] = {
                source: () => manifest,
                size: () => Buffer.byteLength(manifest)
            };
        });
    }
}

module.exports = { scanPackages, PackageManifestPlugin };
