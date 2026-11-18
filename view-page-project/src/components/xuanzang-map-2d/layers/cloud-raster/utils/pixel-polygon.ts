import { Coordinate } from "./coordinate";

/** 按像素中心栅格化，使用半开区间确保共边像元既不漏填也不重复叠色。 */
export function fillPixelPolygon(context: CanvasRenderingContext2D, ring: Coordinate[], width: number, height: number) {
    const edges: Array<{ low: Coordinate; high: Coordinate }> = [];
    let minY = height;
    let maxY = 0;
    ring.forEach((a, index) => {
        const b = ring[(index + 1) % ring.length];
        if (a[1] === b[1]) return;
        // 共边始终使用同一方向计算交点，避免反向浮点运算导致边界归属不同。
        const low = a[1] < b[1] ? a : b;
        const high = a[1] < b[1] ? b : a;
        edges.push({ low, high });
        minY = Math.min(minY, low[1]);
        maxY = Math.max(maxY, high[1]);
    });
    let pending: { left: number; right: number; top: number; bottom: number } | null = null;
    const flush = () => {
        if (pending) context.fillRect(pending.left, pending.top, pending.right - pending.left, pending.bottom - pending.top);
        pending = null;
    };
    const firstRow = Math.max(0, Math.ceil(minY - 0.5));
    const lastRow = Math.min(height, Math.ceil(maxY - 0.5));
    for (let row = firstRow; row < lastRow; row++) {
        const centerY = row + 0.5;
        const intersections: number[] = [];
        edges.forEach(({ low, high }) => {
            if (centerY >= low[1] && centerY < high[1]) intersections.push(low[0] + ((centerY - low[1]) * (high[0] - low[0])) / (high[1] - low[1]));
        });
        intersections.sort((a, b) => a - b);
        let hasSpan = false;
        for (let index = 0; index + 1 < intersections.length; index += 2) {
            const left = Math.max(0, Math.ceil(intersections[index] - 0.5));
            const right = Math.min(width, Math.ceil(intersections[index + 1] - 0.5));
            if (left >= right) continue;
            hasSpan = true;
            if (pending && pending.left === left && pending.right === right && pending.bottom === row) {
                pending.bottom = row + 1;
            } else {
                flush();
                pending = { left, right, top: row, bottom: row + 1 };
            }
        }
        if (!hasSpan) flush();
    }
    flush();
}
