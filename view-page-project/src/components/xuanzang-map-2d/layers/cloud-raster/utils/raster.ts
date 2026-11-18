import { createCoordinateTransform } from "./coordinate";
import { createProjectedGrid, selectGridAxis } from "./projected-grid";

export interface RasterExtent {
    xmin: number;
    ymin: number;
    xmax: number;
    ymax: number;
}

export interface RasterResult {
    sourceExtent: RasterExtent;
    imageExtent: RasterExtent;
}

interface RasterData {
    startLon: number;
    endLon: number;
    startLat: number;
    endLat: number;
    nx: number;
    ny: number;
    dataValue: Array<number | null>;
}

interface RasterOptions {
    coordType?: unknown;
    coordParams?: unknown;
    getMinMaxType?: string;
    minValue?: number;
    maxValue?: number;
    interpolation?: boolean;
    reSizeImage?: boolean;
    startClipLon?: number;
    endClipLon?: number;
    startClipLat?: number;
    endClipLat?: number;
}

interface ColorStop {
    percent: number;
    rgba: unknown;
}

interface ParsedStop {
    percent: number;
    color: number[];
}

const MAX_SIDE = 4096;
const MAX_PIXELS = 16 * 1024 * 1024;
const DEFAULT_COLOR = [0, 0, 0, 1];

function parseColor(value: unknown): number[] | null {
    if (typeof value !== "string") return null;
    const match = value.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
    if (!match) return null;
    const color = match.slice(1).map((part, index) => (index === 3 && part === undefined ? 1 : Number(part)));
    return color.every(Number.isFinite) ? color : null;
}

function getStops(gradient: ColorStop[]): ParsedStop[] {
    const stops = (Array.isArray(gradient) ? gradient : [])
        .map(stop => ({ percent: Number(stop?.percent), color: parseColor(stop?.rgba) }))
        .filter((stop): stop is ParsedStop => Number.isFinite(stop.percent) && !!stop.color)
        .sort((a, b) => a.percent - b.percent);
    return stops.length ? stops : [{ percent: 0, color: DEFAULT_COLOR }];
}

function getColor(value: number, min: number, max: number, stops: ParsedStop[]): string {
    const percent = max === min ? 0 : Math.max(0, Math.min(1, (value - min) / (max - min)));
    let upperIndex = stops.findIndex(stop => stop.percent >= percent);
    if (upperIndex < 0) upperIndex = stops.length - 1;
    const upper = stops[upperIndex];
    const lower = stops[Math.max(0, upperIndex - 1)];
    const factor = upper.percent === lower.percent ? 0 : Math.max(0, Math.min(1, (percent - lower.percent) / (upper.percent - lower.percent)));
    const channels = lower.color.map((channel, index) => channel + (upper.color[index] - channel) * factor);
    return `rgba(${Math.round(channels[0])},${Math.round(channels[1])},${Math.round(channels[2])},${channels[3]})`;
}

export function getCanvasSize(columns: number, rows: number) {
    const pixelSize = Math.min(20, MAX_SIDE / columns, MAX_SIDE / rows, Math.sqrt(MAX_PIXELS / (columns * rows)));
    return {
        width: Math.max(1, Math.floor(columns * pixelSize)),
        height: Math.max(1, Math.floor(rows * pixelSize))
    };
}

export function renderRaster(canvas: HTMLCanvasElement, data: RasterData, options: RasterOptions = {}, gradient: ColorStop[] = []): RasterResult | null {
    if (!data || !Number.isInteger(data.nx) || !Number.isInteger(data.ny) || data.nx <= 0 || data.ny <= 0 || !Array.isArray(data.dataValue) || data.dataValue.length !== data.nx * data.ny) return null;

    const { startLon, endLon, startLat, endLat } = data;
    if (![startLon, endLon, startLat, endLat].every(Number.isFinite) || startLon >= endLon || endLat >= startLat) return null;
    if (!Number.isFinite(endLon - startLon + startLat - endLat)) return null;
    if (data.dataValue.some(value => value !== null && (typeof value !== "number" || !Number.isFinite(value)))) return null;

    const left = options.reSizeImage && Number.isFinite(options.startClipLon) ? Math.max(startLon, Number(options.startClipLon)) : startLon;
    const right = options.reSizeImage && Number.isFinite(options.endClipLon) ? Math.min(endLon, Number(options.endClipLon)) : endLon;
    const top = options.reSizeImage && Number.isFinite(options.startClipLat) ? Math.min(startLat, Number(options.startClipLat)) : startLat;
    const bottom = options.reSizeImage && Number.isFinite(options.endClipLat) ? Math.max(endLat, Number(options.endClipLat)) : endLat;
    if (left >= right || bottom >= top) return null;

    const minX = Math.max(0, Math.floor((data.nx * (left - startLon)) / (endLon - startLon)));
    const maxX = Math.min(data.nx, Math.ceil((data.nx * (right - startLon)) / (endLon - startLon)));
    const minY = Math.max(0, Math.floor((data.ny * (startLat - top)) / (startLat - endLat)));
    const maxY = Math.min(data.ny, Math.ceil((data.ny * (startLat - bottom)) / (startLat - endLat)));
    if (minX >= maxX || minY >= maxY) return null;

    let autoMin = Infinity;
    let autoMax = -Infinity;
    data.dataValue.forEach(value => {
        if (value !== null) {
            autoMin = Math.min(autoMin, value);
            autoMax = Math.max(autoMax, value);
        }
    });
    if (!Number.isFinite(autoMin)) return null;
    const auto = options.getMinMaxType === "auto";
    const min = auto ? autoMin : Number(options.minValue ?? 0);
    const max = auto ? autoMax : Number(options.maxValue ?? 100);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) return null;

    const nx = maxX - minX;
    const ny = maxY - minY;
    const interpolation = options.interpolation === true;
    const transform = createCoordinateTransform(options.coordType, options.coordParams);
    const sourceExtent = { xmin: left, xmax: right, ymax: top, ymin: bottom };
    // 转换路径保留整幅源网格的几何位置，裁剪只截断边缘单元，不重分配像元。
    const xAxis = transform ? selectGridAxis(startLon, endLon, interpolation ? data.nx * 2 - 1 : data.nx, left, right) : null;
    const yAxis = transform ? selectGridAxis(startLat, endLat, interpolation ? data.ny * 2 - 1 : data.ny, top, bottom) : null;
    const columns = xAxis ? xAxis.bounds.length - 1 : interpolation ? nx * 2 - 1 : nx;
    const rows = yAxis ? yAxis.bounds.length - 1 : interpolation ? ny * 2 - 1 : ny;
    const size = getCanvasSize(columns, rows);
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const projected = transform && xAxis && yAxis ? createProjectedGrid(xAxis.bounds, yAxis.bounds, transform, size.width, size.height) : null;

    const stops = getStops(gradient);
    const colors = new Map<number, string>();
    const draw = (x: number, y: number, value: number | null) => {
        if (value === null) return;
        const clamped = Math.max(min, Math.min(max, value));
        let color = colors.get(clamped);
        if (!color) {
            color = getColor(clamped, min, max, stops);
            colors.set(clamped, color);
        }
        context.fillStyle = color;
        if (projected) {
            projected.draw(context, x, y);
            return;
        }
        const x0 = Math.floor((x * size.width) / columns);
        const y0 = Math.floor((y * size.height) / rows);
        context.fillRect(x0, y0, Math.max(1, Math.ceil(((x + 1) * size.width) / columns) - x0), Math.max(1, Math.ceil(((y + 1) * size.height) / rows) - y0));
    };
    const at = (x: number, y: number) => {
        const value = data.dataValue[y * data.nx + x];
        // 与旧版保持一致：先限制原始值范围，再计算相邻像元插值。
        return value === null ? null : Math.max(min, Math.min(max, value));
    };
    const average = (...values: Array<number | null>) => (values.every(value => value !== null) ? values.reduce<number>((sum, value) => sum + Number(value), 0) / values.length : null);

    if (projected && xAxis && yAxis) {
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < columns; x++) {
                const gx = xAxis.first + x;
                const gy = yAxis.first + y;
                const ix = interpolation ? Math.floor(gx / 2) : gx;
                const iy = interpolation ? Math.floor(gy / 2) : gy;
                const values = [at(ix, iy)];
                if (interpolation && gx % 2) values.push(at(ix + 1, iy));
                if (interpolation && gy % 2) values.push(at(ix, iy + 1));
                if (interpolation && gx % 2 && gy % 2) values.push(at(ix + 1, iy + 1));
                draw(x, y, average(...values));
            }
        }
        return { sourceExtent, imageExtent: projected.extent };
    }

    for (let y = minY; y < maxY; y++) {
        for (let x = minX; x < maxX; x++) {
            const localX = x - minX;
            const localY = y - minY;
            const step = interpolation ? 2 : 1;
            draw(localX * step, localY * step, at(x, y));
            if (!interpolation) continue;
            if (x + 1 < maxX) draw(localX * 2 + 1, localY * 2, average(at(x, y), at(x + 1, y)));
            if (y + 1 < maxY) draw(localX * 2, localY * 2 + 1, average(at(x, y), at(x, y + 1)));
            if (x + 1 < maxX && y + 1 < maxY) {
                draw(localX * 2 + 1, localY * 2 + 1, average(at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)));
            }
        }
    }

    return { sourceExtent, imageExtent: sourceExtent };
}
