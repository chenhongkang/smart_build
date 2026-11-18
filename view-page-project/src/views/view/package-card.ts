export interface PackageCard {
    name: string;
    style: Record<string, string | number>;
}

interface PackageStyle {
    base: { moduleName: string; version: string };
    configuration: Record<string, any>;
}

function getPackagePath(name: string, publicPath: string) {
    return `${publicPath.replace(/\/?$/, "/")}package/${name}/`;
}

function getPosition(style: PackageCard["style"]) {
    const position = { ...style };
    for (const key of ["top", "left", "right", "bottom", "width", "height"]) {
        if (typeof position[key] === "number") position[key] = `${position[key]}px`;
    }
    return position;
}

export function preparePackageCard(card: PackageCard, packageStyle: PackageStyle, publicPath: string) {
    const prefix = getPackagePath(card.name, publicPath);
    const base = packageStyle?.base;
    if (!packageStyle.configuration) {
        throw new Error(`组件包缺少 configuration：${card.name}`);
    }
    return {
        componentName: `${base.moduleName}${base.version.replaceAll(".", "")}`,
        scriptUrl: `${prefix}${base.moduleName}.umd.min.js`,
        packagePath: prefix,
        config: packageStyle,
        position: getPosition(card.style)
    };
}

export interface PackageLoader {
    fetchStyle(url: string): Promise<PackageStyle>;
    loadScript(url: string, code: string, version: string): Promise<any>;
    getExport(name: string): any;
    register(name: string, component: any): void;
}

export async function loadPreviewCards(cards: PackageCard[], publicPath: string, loader: PackageLoader) {
    const loadingComponents = new Map<string, Promise<any>>();
    return Promise.all(cards.map(async card => {
        try {
            const packageStyle = await loader.fetchStyle(`${getPackagePath(card.name, publicPath)}style.json`);
            const prepared = preparePackageCard(card, packageStyle, publicPath);
            const { componentName, scriptUrl } = prepared;
            let loading = loadingComponents.get(componentName);
            if (!loading) {
                // 同名同版本的 UMD 共用同一个全局导出，等待脚本真正执行后再读取。
                loading = loader.loadScript(scriptUrl, packageStyle.base.moduleName, packageStyle.base.version).then(() => {
                    const exported = loader.getExport(componentName);
                    if (!exported) throw new Error(`组件未导出 ${componentName}`);
                    const component = exported.default || exported;
                    if (typeof component.getConfigs !== "function") throw new Error(`组件缺少 getConfigs：${componentName}`);
                    loader.register(componentName, component);
                    return component;
                });
                loadingComponents.set(componentName, loading);
            }
            const component = await loading;
            const moduleConfig = component.getConfigs(prepared.config);
            const staticData = component.staticData?.data;
            const data = Array.isArray(staticData)
                ? { type: "StaticData", cardData: staticData }
                : staticData && { ...staticData, type: "StaticData" };
            return { ...prepared, moduleConfig, data };
        } catch (error) {
            return { name: card.name, position: getPosition(card.style), error: error instanceof Error ? error.message : String(error) };
        }
    }));
}
