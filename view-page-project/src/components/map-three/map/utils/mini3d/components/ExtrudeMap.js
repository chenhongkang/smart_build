import {
    Mesh,
    Vector2,
    Vector3,
    Color,
    Group,
    Object3D,
    BufferAttribute,
    RepeatWrapping,
    Shape,
    Path,
    ExtrudeGeometry,
    MeshBasicMaterial,
    DoubleSide,
    MeshLambertMaterial,
    AdditiveBlending,
    MultiplyBlending,
    MeshStandardMaterial
} from "three";
import { transfromMapGeoJSON } from "../index";
import { geoMercator } from "d3-geo";
export class ExtrudeMap {
    constructor({ assets, time }, config = {}) {
        this.mapGroup = new Group();
        this.assets = assets;
        this.time = time;
        this.coordinates = [];
        this.config = Object.assign(
            {
                position: new Vector3(0, 0, 0),
                geoProjectionCenter: new Vector2(0, 0),
                geoProjectionScale: 120,
                data: "",
                renderOrder: 1,
                topFaceMaterial: new MeshBasicMaterial({
                    color: 0xff0000,
                    transparent: true,
                    opacity: 0,
                    depthWrite: false,
                    side: DoubleSide
                }),
                sideMaterial: new MeshBasicMaterial({
                    color: 0x07152b,
                    transparent: true,
                    opacity: 1
                }),
                depth: 0.1
            },
            config
        );
        this.mapGroup.position.copy(this.config.position);

        let mapData = this.config.normalizedData ? this.config.data : transfromMapGeoJSON(this.config.data);
        this.projection = this.config.projection || geoMercator().center(this.config.geoProjectionCenter).scale(this.config.geoProjectionScale).translate([0, 0]);
        this.create(mapData);
    }
    geoProjection(args) {
        return this.projection(args);
    }
    create(mapData) {
        mapData.features.forEach(feature => {
            const group = new Object3D();

            let { name, center = [], centroid = [] } = feature.properties;
            this.coordinates.push({ name, center, centroid, enName: "", value: 0 });

            const extrudeSettings = {
                depth: this.config.depth,
                bevelEnabled: false,
                bevelSegments: 0,
                bevelThickness: 0
            };
            let materials = [this.config.topFaceMaterial, this.config.sideMaterial];
            feature.geometry.coordinates.forEach(multiPolygon => {
                const shape = new Shape();
                multiPolygon.forEach((polygon, index) => {
                    const ring = index === 0 ? shape : new Path();
                    polygon.forEach((point, pointIndex) => {
                        if (point[0] == null || point[1] == null) return;
                        const [x, y] = this.config.projectedData ? point : this.geoProjection(point);
                        if (pointIndex === 0) ring.moveTo(x, -y);
                        else ring.lineTo(x, -y);
                    });
                    if (index > 0) shape.holes.push(ring);
                });

                const geometry = new ExtrudeGeometry(shape, extrudeSettings);
                const mesh = new Mesh(geometry, materials);
                group.add(mesh);
            });
            this.mapGroup.add(group);
        });
        // console.log(JSON.stringify(this.coordinates))
    }

    getCoordinates() {
        return this.coordinates;
    }
    setParent(parent) {
        parent.add(this.mapGroup);
    }
}
