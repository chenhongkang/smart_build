import { hexToRgbaArray } from "@/common/utils/function";

const DEFAULT_FOCUS_STYLE = {
    color: "rgb(255, 115, 0)",
    alpha: 1
};

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

function normalizeRgbValue(value: any) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 0;
    return Math.max(0, Math.min(255, Math.round(num)));
}

function normalizeAlpha(value: any) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 1;
    return Math.max(0, Math.min(1, Math.round(num * 100) / 100));
}

function buildFocusStyle(r: any, g: any, b: any, alpha: any) {
    const rgb = [normalizeRgbValue(r), normalizeRgbValue(g), normalizeRgbValue(b)];
    return {
        color: `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`,
        alpha: normalizeAlpha(alpha)
    };
}

export function parseFocusColor(color: string) {
    if (!color || typeof color !== "string") return { ...DEFAULT_FOCUS_STYLE };
    const value = color.trim();
    const rgbaArray = hexToRgbaArray(value);
    if (Array.isArray(rgbaArray)) {
        return buildFocusStyle(rgbaArray[0], rgbaArray[1], rgbaArray[2], rgbaArray.length > 3 ? rgbaArray[3] : 1);
    }

    const rgbMatch = value.match(/^rgba?\(([^)]+)\)$/i);
    const rgbaValues = rgbMatch?.[1]?.match(/[\d.]+/g) || [];
    if (rgbaValues.length >= 3) {
        return buildFocusStyle(rgbaValues[0], rgbaValues[1], rgbaValues[2], rgbaValues.length > 3 ? rgbaValues[3] : 1);
    }

    return { ...DEFAULT_FOCUS_STYLE };
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common = {}, focusStyle = {}, developer = {} } = reduceConfig(config.configuration);
    const { zoom, clickEnable } = common;
    const fieldMapping = developer?.code?.fieldMapping || {};
    const focusStyleEnable = focusStyle?.focusStyleEnable === true;
    const setting: any = {
        zoom,
        clickEnable: clickEnable === "click",
        focusStyleEnable,
        fieldMapping
    };
    if (focusStyleEnable) {
        setting.focusStyle = parseFocusColor(focusStyle?.focusStyleColor);
    }
    return { layer, common: setting };
}
