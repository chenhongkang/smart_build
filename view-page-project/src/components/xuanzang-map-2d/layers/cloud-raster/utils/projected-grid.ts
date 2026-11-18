import { Coordinate, RasterCoordinateTransform } from "./coordinate";
import { RasterExtent } from "./raster";
import { fillPixelPolygon } from "./pixel-polygon";

const MAX_POINTS = 262144;
const MAX_DEPTH = 8;
const MAX_CELLS = 131072;

export function selectGridAxis(start: number, end: number, count: number, clipStart: number, clipEnd: number) {
    const first = Math.max(0, Math.floor(((clipStart - start) * count) / (end - start)));
    const last = Math.min(count, Math.ceil(((clipEnd - start) * count) / (end - start)));
    const bounds = Array.from({ length: last - first + 1 }, (_, index) => start + ((first + index) * (end - start)) / count);
    bounds[0] = clipStart;
    bounds[bounds.length - 1] = clipEnd;
    return { first, bounds };
}

/** 网格先转换再绘图；返回范围与 Canvas 使用同一坐标空间。 */
export function createProjectedGrid(xs: number[], ys: number[], transform: RasterCoordinateTransform, width: number, height: number) {
    const extent: RasterExtent = { xmin: Infinity, ymin: Infinity, xmax: -Infinity, ymax: -Infinity };
    const include = ([x, y]: Coordinate) => {
        extent.xmin = Math.min(extent.xmin, x);
        extent.xmax = Math.max(extent.xmax, x);
        extent.ymin = Math.min(extent.ymin, y);
        extent.ymax = Math.max(extent.ymax, y);
    };
    const validateExtent = () => {
        if (!(extent.xmax > extent.xmin) || !(extent.ymax > extent.ymin) || !Number.isFinite(extent.xmax - extent.xmin + extent.ymax - extent.ymin)) {
            throw new Error("云图转换后的范围无效或退化");
        }
    };
    const pixel = ([x, y]: Coordinate): Coordinate => [(width * (x - extent.xmin)) / (extent.xmax - extent.xmin), (height * (extent.ymax - y)) / (extent.ymax - extent.ymin)];
    const fillPolygon = (context: CanvasRenderingContext2D, ring: Coordinate[]) => {
        fillPixelPolygon(context, ring.map(pixel), width, height);
    };

    if (transform.axisAligned) {
        const tx = xs.map(x => transform.convert(x, ys[0])[0]);
        const ty = ys.map(y => transform.convert(xs[0], y)[1]);
        tx.forEach(x => include([x, ty[0]]));
        ty.forEach(y => include([tx[0], y]));
        validateExtent();
        const monotonic = (values: number[]) => values.slice(1).every((value, i) => (value - values[i]) * Math.sign(values[1] - values[0]) > 0);
        if (!monotonic(tx) || !monotonic(ty)) throw new Error("云图转换网格不连续或发生折叠");
        // 共享边界统一取整；小数坐标逐格填充会在抗锯齿边缘留下透明接缝。
        // 不扩大矩形覆盖范围，避免半透明像元重叠或侵入空值像元。
        const px = tx.map(x => Math.round((width * (x - extent.xmin)) / (extent.xmax - extent.xmin)));
        const py = ty.map(y => Math.round((height * (extent.ymax - y)) / (extent.ymax - extent.ymin)));
        return {
            extent,
            draw(context: CanvasRenderingContext2D, x: number, y: number) {
                const cellWidth = Math.abs(px[x + 1] - px[x]);
                const cellHeight = Math.abs(py[y + 1] - py[y]);
                if (cellWidth && cellHeight) context.fillRect(Math.min(px[x], px[x + 1]), Math.min(py[y], py[y + 1]), cellWidth, cellHeight);
            }
        };
    }

    // 仿射变换可由行列向量精确重建，旋转大网格也无需逐单元采样。
    if (transform.affine) {
        const tx = xs.map(x => transform.convert(x, ys[0]));
        const ty = ys.map(y => transform.convert(xs[0], y));
        const point = (x: number, y: number): Coordinate => [tx[x][0] + ty[y][0] - tx[0][0], tx[x][1] + ty[y][1] - tx[0][1]];
        [point(0, 0), point(xs.length - 1, 0), point(xs.length - 1, ys.length - 1), point(0, ys.length - 1)].forEach(include);
        validateExtent();
        return {
            extent,
            draw(context: CanvasRenderingContext2D, x: number, y: number) {
                fillPolygon(context, [point(x, y), point(x + 1, y), point(x + 1, y + 1), point(x, y + 1)]);
            }
        };
    }

    if ((xs.length - 1) * (ys.length - 1) > MAX_CELLS) throw new Error("云图转换网格超过几何处理预算");
    const points = new Map<string, Coordinate>();
    const project = (x: number, y: number): Coordinate => {
        const key = `${x},${y}`;
        let point = points.get(key);
        if (!point) {
            if (points.size >= MAX_POINTS) throw new Error("云图转换网格超过采样点预算");
            point = transform.convert(x, y);
            points.set(key, point);
            include(point);
        }
        return point;
    };
    ys.forEach(y => xs.forEach(x => project(x, y)));
    validateExtent();
    // 固定初始比例；后续采样扩展范围只会让最终像素误差更小。
    const sx = width / (extent.xmax - extent.xmin);
    const sy = height / (extent.ymax - extent.ymin);
    const distance = (p: Coordinate, a: Coordinate, b: Coordinate) => {
        const dx = (b[0] - a[0]) * sx;
        const dy = (b[1] - a[1]) * sy;
        const px = (p[0] - a[0]) * sx;
        const py = (p[1] - a[1]) * sy;
        const t = dx * dx + dy * dy === 0 ? 0 : Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy)));
        return Math.hypot(px - t * dx, py - t * dy);
    };
    const edge = (a: Coordinate, b: Coordinate, depth = 0): Coordinate[] => {
        const pa = project(...a);
        const pb = project(...b);
        const probes = [0.25, 0.5, 0.75].map(t => project(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])));
        if (probes.every(point => distance(point, pa, pb) <= 0.25)) return [pa, pb];
        if (depth >= MAX_DEPTH) throw new Error("云图转换边界无法在细分预算内收敛");
        const mid: Coordinate = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        return [...edge(a, mid, depth + 1).slice(0, -1), ...edge(mid, b, depth + 1)];
    };
    // 每条相邻单元共用边只采样一次，反向复用，避免边界不一致。
    const horizontal = ys.map(y => xs.slice(1).map((x, i) => edge([xs[i], y], [x, y])));
    const vertical = ys.slice(1).map((y, j) => xs.map(x => edge([x, ys[j]], [x, y])));
    const polygon = (x: number, y: number) => [
        ...horizontal[y][x].slice(0, -1),
        ...vertical[y][x + 1].slice(0, -1),
        ...horizontal[y + 1][x]
            .slice()
            .reverse()
            .slice(0, -1),
        ...vertical[y][x]
            .slice()
            .reverse()
            .slice(0, -1)
    ];
    let orientation = 0;
    for (let y = 0; y < ys.length - 1; y++) {
        for (let x = 0; x < xs.length - 1; x++) {
            const center = project((xs[x] + xs[x + 1]) / 2, (ys[y] + ys[y + 1]) / 2);
            const ring = polygon(x, y);
            ring.forEach((a, i) => {
                const b = ring[(i + 1) % ring.length];
                const cross = ((a[0] - center[0]) * (b[1] - center[1]) - (a[1] - center[1]) * (b[0] - center[0])) * sx * sy;
                if (!Number.isFinite(cross) || Math.abs(cross) < 1e-12) throw new Error("云图转换网格退化");
                if (!orientation) orientation = Math.sign(cross);
                if (Math.sign(cross) !== orientation) throw new Error("云图转换网格不连续或发生折叠");
            });
        }
    }
    validateExtent();
    return {
        extent,
        draw(context: CanvasRenderingContext2D, x: number, y: number) {
            fillPolygon(context, polygon(x, y));
        }
    };
}
