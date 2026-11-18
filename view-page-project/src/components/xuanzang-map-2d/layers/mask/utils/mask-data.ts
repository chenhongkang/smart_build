type Ring = number[][];

function ringArea(ring: Ring) {
    // 相对首点计算，减少大坐标、小范围数据的浮点消减误差。
    const [originX, originY] = ring[0];
    let area = 0;
    for (let i = 1; i < ring.length; i++) {
        area += (ring[i - 1][0] - originX) * (ring[i][1] - originY) - (ring[i][0] - originX) * (ring[i - 1][1] - originY);
    }
    return Math.abs(area / 2);
}

function containsPoint(ring: Ring, point: number[]) {
    const [x, y] = point;
    let inside = false;
    for (let i = 1; i < ring.length; i++) {
        const [ax, ay] = ring[i - 1];
        const [bx, by] = ring[i];
        if ((x - ax) * (by - ay) === (y - ay) * (bx - ax) && x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= Math.min(ay, by) && y <= Math.max(ay, by)) return true;
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    return inside;
}

function normalizeRing(value: any): Ring | null {
    if (!Array.isArray(value)) return null;
    const ring: Ring = [];
    for (const point of value) {
        if (!Array.isArray(point) || point.length < 2 || point[0] == null || point[1] == null) return null;
        const coordinate = [Number(point[0]), Number(point[1])];
        if (!coordinate.every(Number.isFinite)) return null;
        ring.push(coordinate);
    }
    if (ring.length < 3) return null;
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) ring.push([...first]);
    return ringArea(ring) > 0 ? ring : null;
}

/** mapv26 的 rings 兼容入口会丢失内环；按包含层级转成保留内洞的 GeoJSON。 */
export function normalizeMaskData(data: any) {
    if (!Array.isArray(data)) return data;
    return data.map(feature => {
        if (!Array.isArray(feature?.geometry?.rings)) return feature;
        const rings = feature.geometry.rings.map(normalizeRing).filter((ring: Ring | null): ring is Ring => !!ring) as Ring[];
        const nodes = rings.map(ring => ({ ring, area: ringArea(ring), parent: -1, depth: 0 })).sort((a, b) => b.area - a.area);
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i - 1; j >= 0; j--) {
                if (nodes[j].area > nodes[i].area && nodes[i].ring.every(point => containsPoint(nodes[j].ring, point))) {
                    nodes[i].parent = j;
                    nodes[i].depth = nodes[j].depth + 1;
                    break;
                }
            }
        }
        // 偶数层是外环（含洞中的岛），奇数层是对应外环的内洞；不依赖环顺序或绕向。
        const polygons = nodes
            .filter(node => node.depth % 2 === 0)
            .map(node => [node.ring, ...nodes.filter(child => child.parent >= 0 && nodes[child.parent] === node && child.depth % 2 === 1).map(child => child.ring)]);
        const { rings: originalRings, ...geometry } = feature.geometry;
        return { ...feature, geometry: { ...geometry, type: "MultiPolygon", coordinates: polygons } };
    });
}
