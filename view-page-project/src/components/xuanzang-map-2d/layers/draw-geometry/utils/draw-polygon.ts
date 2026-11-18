const { geoCircle, geoMercator } = require("d3-geo");

const EARTH_RADIUS_KM = 6371.0088;
const WEB_MERCATOR_RADIUS = 6378137;

function circleRings(geometry: any): number[][][] | null {
    const center = geometry.center;
    const radius = Number(geometry.radius);
    const wkid = Number(geometry.spatialReference?.wkid);
    if (!Number.isFinite(center?.x) || !Number.isFinite(center?.y) || !Number.isFinite(radius) || radius <= 0) return null;

    const radiusKm = geometry.radiusUnit === "meters" ? radius / 1000 : radius;
    let longitude = center.x;
    let latitude = center.y;
    const mercator = geoMercator()
        .scale(WEB_MERCATOR_RADIUS)
        .translate([0, 0]);
    if (wkid === 3857) {
        const geographicCenter = mercator.invert?.([center.x, -center.y]);
        if (!geographicCenter) return null;
        [longitude, latitude] = geographicCenter;
    } else if (wkid !== 4490 && wkid !== 4326) {
        return null;
    }

    const rings = geoCircle()
        .center([longitude, latitude])
        .radius((radiusKm / EARTH_RADIUS_KM) * (180 / Math.PI))
        .precision(5)().coordinates;
    const projectedRings =
        wkid !== 3857
            ? rings
            : rings.map((ring: number[][]) =>
                  ring.map((point: number[]) => {
                      const [x, y] = mercator(point) as [number, number];
                      return [x, -y];
                  })
              );
    return projectedRings.map((ring: number[][]) => [...ring.slice(0, -1), [...ring[0]]]);
}

export function toDrawPolygon(geometry: any): { type: "polygon"; rings: number[][][]; spatialReference: any } | null {
    if (!geometry || typeof geometry !== "object") return null;
    const rings = Array.isArray(geometry.rings) ? geometry.rings : geometry.type === "circle" ? circleRings(geometry) : null;
    if (
        !Array.isArray(rings) ||
        !rings.length ||
        !rings.every(ring => Array.isArray(ring) && ring.length >= 4 && ring.every(point => Array.isArray(point) && point.length >= 2 && Number.isFinite(point[0]) && Number.isFinite(point[1])))
    )
        return null;
    return { type: "polygon", rings, spatialReference: geometry.spatialReference };
}
