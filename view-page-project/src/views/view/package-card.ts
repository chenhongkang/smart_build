export interface PackageCard {
    name: string;
    style: Record<string, string | number>;
}

interface PackageStyle {
    base: { moduleName: string; version: string; width?: number; height?: number };
    configuration: Record<string, any>;
}

export function getPackageRoot(publicPath: string) {
    return `${publicPath.replace(/\/?$/, "/")}packages/`;
}

function getPackagePath(name: string, publicPath: string) {
    if (!name || name === "." || name === ".." || /[/\\\\]/.test(name)) {
        throw new Error(`无效的组件包目录名：${name}`);
    }
    return `${getPackageRoot(publicPath)}${encodeURIComponent(name)}/`;
}

const pageSize = 24;
const gridGap = 16;
const minCardWidth = 300;
const maxPreviewHeight = 320;

export function getPackagePage(names: string[], requestedPage: number, keyword = "") {
    const query = keyword.trim().toLowerCase();
    const uniqueNames = [...new Set(names.filter(name => !query || name.toLowerCase().includes(query)))];
    const totalPages = Math.max(1, Math.ceil(uniqueNames.length / pageSize));
    const page = Math.min(totalPages, Math.max(1, Math.floor(requestedPage)));
    const start = (page - 1) * pageSize;
    return { names: uniqueNames.slice(start, start + pageSize), page, pageSize, totalPages, total: uniqueNames.length };
}

export function getGridLayout(width: number) {
    const columns = Math.max(1, Math.floor((width + gridGap) / (minCardWidth + gridGap)));
    return { columns, width: (width - gridGap * (columns - 1)) / columns, gap: gridGap };
}

function pixelSize(...values: unknown[]) {
    for (const value of values) {
        const size = typeof value === "number" ? value : typeof value === "string" && /^\d+(?:\.\d+)?(?:px)?$/.test(value) ? parseFloat(value) : 0;
        if (Number.isFinite(size) && size > 0) return size;
    }
    return 1;
}

export function getPreviewFrame(
    moduleConfig: { width?: unknown; height?: unknown; style?: { width?: unknown; height?: unknown } } | undefined,
    config: { base: { width?: unknown; height?: unknown } },
    availableWidth: number
) {
    const width = pixelSize(moduleConfig?.style?.width, moduleConfig?.width, config.base.width, 420);
    const height = pixelSize(moduleConfig?.style?.height, moduleConfig?.height, config.base.height, 300);
    const scale = Math.min(1, availableWidth / width, maxPreviewHeight / height);
    return { width, height, scale, displayWidth: width * scale, displayHeight: height * scale };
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
    if (!base || typeof base.moduleName !== "string" || !/^[\w-]+$/.test(base.moduleName) || typeof base.version !== "string" || !/^[\w.-]+$/.test(base.version)) {
        throw new Error(`组件包缺少有效的组件名或版本：${card.name}`);
    }
    if (!packageStyle.configuration) {
        throw new Error(`组件包缺少 configuration：${card.name}`);
    }
    return {
        name: card.name,
        componentName: `${base.moduleName}${base.version.replaceAll(".", "")}`,
        scriptUrl: `${prefix}${base.moduleName}.umd.min.js`,
        packagePath: prefix,
        config: packageStyle,
        position: getPosition(card.style)
    };
}

export interface PackageLoader {
    fetchStyle(url: string): Promise<PackageStyle>;
    fetchData?(url: string): Promise<unknown>;
    loadScript(url: string, code: string, version: string): Promise<any>;
    getExport(name: string): any;
    register(name: string, component: any): void;
}

export async function loadPreviewCards(
    cards: PackageCard[],
    publicPath: string,
    loader: PackageLoader,
    loadingComponents = new Map<string, Promise<any>>()
) {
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
                }).catch(error => {
                    loadingComponents.delete(componentName);
                    throw error;
                });
                loadingComponents.set(componentName, loading);
            }
            const dataRequest = loader.fetchData?.(`${prepared.packagePath}data.json`).catch(() => undefined);
            const component = await loading;
            const moduleConfig = component.getConfigs(prepared.config) || {};
            const packageData = await dataRequest;
            const staticData = Array.isArray(packageData) ? packageData : component.staticData?.data;
            const data = Array.isArray(staticData)
                ? { type: "StaticData", cardData: staticData }
                : staticData && { ...staticData, type: "StaticData" };
            return { ...prepared, moduleConfig, data };
        } catch (error) {
            return { name: card.name, position: getPosition(card.style), error: error instanceof Error ? error.message : String(error) };
        }
    }));
}
