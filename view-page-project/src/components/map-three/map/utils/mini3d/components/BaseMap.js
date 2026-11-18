import { Mesh, Vector2, Color, Group, Object3D, BufferAttribute, Shape, Path, ExtrudeGeometry, MeshBasicMaterial, DoubleSide, ShapeGeometry, Vector3 } from "three";
import { transfromMapGeoJSON, getBoundBox } from "../index";
import { geoMercator } from "d3-geo";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils";
export class BaseMap {
    constructor(config = {}) {
        this.mapGroup = new Group();
        this.coordinates = [];
        this.config = Object.assign(
            {
                position: new Vector3(0, 0, 0),
                geoProjectionCenter: new Vector2(0, 0),
                geoProjectionScale: 120,
                data: "",
                renderOrder: 1,
                merge: false,
                material: new MeshBasicMaterial({
                    color: 0x18263b,
                    transparent: true,
                    opacity: 1
                })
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
        let { merge } = this.config;
        let shapes = [];
        mapData.features.forEach(feature => {
            const group = new Object3D();

            let { name, value, id, center = [], centroid = [] } = feature.properties;
            this.coordinates.push({ name, center, centroid });
            group.userData.name = name;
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

                const geometry = new ShapeGeometry(shape);
                if (merge) {
                    shapes.push(geometry);
                } else {
                    const mesh = new Mesh(geometry, this.config.material.clone());
                    mesh.renderOrder = this.config.renderOrder;
                    mesh.userData.name = name;
                    mesh.userData.value = value;
                    mesh.userData.id = id;
                    mesh.originMaterial = mesh.material;
                    group.add(mesh);
                }
            });
            if (!merge) {
                this.mapGroup.add(group);
            }
        });
        if (merge) {
            let geometry = mergeGeometries(shapes);
            const mesh = new Mesh(geometry, this.config.material);
            mesh.renderOrder = this.config.renderOrder;
            this.mapGroup.add(mesh);
        }
    }

    getCoordinates() {
        return this.coordinates;
    }
    setParent(parent) {
        this.parent = parent;
        parent.add(this.mapGroup);
    }

    destroy() {
        this.parent.remove(this.mapGroup);
    }
}
