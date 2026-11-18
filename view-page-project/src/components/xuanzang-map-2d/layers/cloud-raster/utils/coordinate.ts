export type Coordinate = [number, number];

export interface RasterCoordinateTransform {
    convert: (x: number, y: number) => Coordinate;
    axisAligned: boolean;
    affine?: boolean;
}

interface ConvertFactory {
    convert(x: number, y: number): unknown;
}

// 库内组合类型没有全部出现在 ConvertType 枚举中。
const COMPOSITE_TYPES = [
    "84ll2bdmc",
    "84ll2gcjmc",
    "84mc2gcjll",
    "84mc2gcjmc",
    "84mc2bdll",
    "84mc2bdmc",
    "84mc2xy",
    "gcjll284mc",
    "gcjll2bdmc",
    "gcjll2xy",
    "gcjmc284ll",
    "gcjmc284mc",
    "gcjmc2bdll",
    "gcjmc2bdmc",
    "gcjmc2xy",
    "bdll284mc",
    "bdll2gcjmc",
    "bdll2xy",
    "bdmc284ll",
    "bdmc284mc",
    "bdmc2gcjll",
    "bdmc2gcjmc",
    "bdmc2xy",
    "xy284mc",
    "xy2gcjll",
    "xy2gcjmc",
    "xy2bdll",
    "xy2bdmc"
];

function numericParts(params: string, separator: string, min: number, max = min): number[] {
    const parts = params.split(separator);
    if (parts.length < min || parts.length > max || parts.some(part => !part.trim() || !Number.isFinite(Number(part)) || Number(part) !== parseFloat(part))) {
        throw new Error("云图坐标转换参数格式错误");
    }
    return parts.map(Number);
}

function validateParams(type: string, params: string) {
    if (type === "6parms") {
        const [a0, a1, a2, b0, b1, b2] = numericParts(params, "#", 6);
        const determinant = a1 * b2 - a2 * b1;
        if (!Number.isFinite(a0 + b0 + determinant) || determinant === 0) throw new Error("云图六参数转换不可退化");
    } else if (["BJ54", "XA80", "WGS84", "YDCL"].includes(type)) {
        numericParts(params, "#", 4, 6);
    } else if (["7BJ54", "7XA80", "7WGS84"].includes(type)) {
        const parts = params.split("@");
        if (parts.length > 2) throw new Error("云图七参数转换格式错误");
        numericParts(parts[0], "#", 7);
        if (parts.length === 2) numericParts(parts[1], "#", 1, 6);
    } else if (type === "84ll2xy" || type.endsWith("2xy") || type.startsWith("xy2")) {
        if (!params.trim()) throw new Error("云图城市坐标转换缺少参数");
        if (params.includes(",")) {
            const parts = params.split(",");
            if (parts.length !== 2 || !["BJ54", "XA80", "WGS84", "YDCL", "7BJ54", "7XA80", "7WGS84"].includes(parts[0])) {
                throw new Error("云图城市坐标转换参数格式错误");
            }
            validateParams(parts[0], parts[1]);
            // 库内反算逼近算法没有中央经线时会返回 [-1,-1]。
            if (type.startsWith("xy2") && parts[1].split("#").length < 6) throw new Error("云图城市坐标反算缺少中央经线");
        } else if (type.startsWith("xy2")) {
            numericParts(params, "#", 4, 6);
        } else {
            throw new Error("云图城市坐标正算参数应包含转换子类型和参数");
        }
    } else if ((type === "GPS" || type === "NULL") && params) {
        numericParts(params, "#", 2, 3);
    }
}

export function createCoordinateTransform(coordType?: unknown, coordParams?: unknown): RasterCoordinateTransform | null {
    if (coordType == null || (typeof coordType === "string" && !coordType.trim())) return null;
    if (typeof coordType !== "string") throw new Error("云图坐标转换类型必须为字符串");
    const type = coordType.trim();
    if (coordParams != null && typeof coordParams !== "string") throw new Error("云图坐标转换参数必须为字符串");
    const params = (coordParams as string) ?? "";
    const library = require("egovacoordconvert") as {
        ConvertType: Record<string, string>;
        getConvertFactory: (type: string, params: string) => ConvertFactory | null;
    };
    if (![...Object.values(library.ConvertType), ...COMPOSITE_TYPES].includes(type)) throw new Error(`云图坐标转换类型不支持：${type}`);
    validateParams(type, params);
    const factory = library.getConvertFactory(type, params);
    if (!factory || typeof factory.convert !== "function") throw new Error(`云图坐标转换器不可用：${type}`);
    const affine = type === "6parms" ? params.split("#").map(Number) : null;
    const axisAligned = ["MKT", "84ll284mc", "84mc284ll"].includes(type) || !!(affine && affine[2] === 0 && affine[4] === 0);
    return {
        axisAligned,
        affine: ["6parms", "GPS", "NULL"].includes(type),
        convert(x, y) {
            // 不对原坐标统一限制经纬度；仅在明确选择了经纬度转换时校验其定义域。
            if ((type.startsWith("84ll2") || type === "MKT") && (Math.abs(x) > 180 || Math.abs(y) >= 90)) throw new Error("云图经纬度超出坐标转换定义域");
            const result = factory.convert(x, y);
            if (!Array.isArray(result) || result.length < 2 || !Number.isFinite(result[0]) || !Number.isFinite(result[1])) throw new Error("云图坐标转换产生无效坐标");
            return [result[0], result[1]];
        }
    };
}
