import {
    Fog,
    Group,
    MeshBasicMaterial,
    DirectionalLight,
    AmbientLight,
    PointLight,
    Vector3,
    MeshLambertMaterial,
    LineBasicMaterial,
    Color,
    MeshStandardMaterial,
    PlaneGeometry,
    Mesh,
    DoubleSide,
    RepeatWrapping,
    SRGBColorSpace,
    AdditiveBlending,
    VideoTexture,
    NearestFilter,
    BoxGeometry,
    TubeGeometry,
    QuadraticBezierCurve3,
    PointsMaterial,
    Sprite,
    SpriteMaterial,
    TextureLoader,
    CanvasTexture,
    PointLightHelper,
    DirectionalLightHelper
} from "three";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { Mini3d, ExtrudeMap, BaseMap, Line, Grid, Label2d, Label3d, Plane, Particles, GradientShader, transfromMapGeoJSON } from "./mini3d";

import { geoMercator } from "d3-geo";
import labelIcon from "../assets/resource/texture/label-icon.png";
import chinaData from "../assets/data/chinaData";
import gsap from "gsap";
import { InteractionManager } from "three.interactive/src";
function sortByValue(data) {
    data.sort((a, b) => b.value - a.value);
    return data;
}
export class World extends Mini3d {
    /**
     *
     * @param {*} canvas canvas Dom
     * @param {*} assets 静态资源
     * @param {*} data 地图数据
     * @param {*} config 地图配置
     */
    constructor(canvas, assets, config) {
        super(canvas);
        // 图层映射
        this.layerNameMap = {};
        // 中心坐标
        this.geoProjectionCenter = [112.271301, 30.987527];
        // 缩放比例
        this.geoProjectionScale = 30;
        // 飞线中心
        this.flyLineCenter = [114.348204, 30.623025];
        // 显示数据（省级图层数据）
        this.mapConfig = config;
        this.displayData = [];
        // 地图拉伸高度
        this.depth = 0.5;
        this.mapFocusLabelInfo = {
            name: "湖北省",
            enName: "Hubei Province",
            center: [112.271301, 28.987527]
        };
        // 是否点击
        this.clicked = false;
        // 雾
        // this.scene.fog = new Fog(0x102736, 1, 50);
        // 背景
        this.scene.background = null;

        // 相机初始位置
        this.camera.instance.position.set(-13.767695123014105, 12.990152163077308, 39.28228164159694);
        this.camera.instance.near = 1;
        this.camera.instance.far = 10000;
        this.camera.instance.updateProjectionMatrix();
        // 创建交互管理
        this.interactionManager = new InteractionManager(this.renderer.instance, this.camera.instance, this.canvas);
        // 播放状态
        this.playing = false;
        this.assets = assets;
        // 创建环境光
        this.initEnvironment();
        this.init();
        window.getPosition = function() {
            const { x: x1, y: y1, z: z1 } = this.camera.instance.position;
            const { x: x2, y: y2, z: z2 } = this.camera.controls.target;
            console.log(x1, y1, z1, x2, y2, z2);
        }.bind(this);
    }
    init() {
        // 标签组
        this.labelGroup = new Group();
        this.label3d = new Label3d(this);
        this.infoWindow2d = new Label2d({ ...this, renderOrder: 10 });
        this.labelGroup.rotation.x = -Math.PI / 2;
        this.scene.add(this.labelGroup);
        // 飞线焦点光圈组
        this.flyLineFocusGroup = new Group();
        this.flyLineFocusGroup.rotation.x = -Math.PI / 2;
        this.scene.add(this.flyLineFocusGroup);
        // 创建底部高亮
        this.updateGridBackground();

        // 创建地图
        this.createMap();
        // 创建柱状图组
        this.initBarGroup();
        // 创建点图层组
        this.initGraphicGroup();
        // 创建飞线组
        this.initMigrationGroup();
        // 创建动画时间线
        let tl = gsap.timeline();
        // tl.pause();
        this.animateTl = tl;
        tl.addLabel("focusMap", 1.5);
        tl.addLabel("focusMapOpacity", 2);
        tl.addLabel("bar", 3);
        if (this.mapConfig?.center) {
            const { x, y, zoom, rotateX, rotateY, rotateZ } = this.mapConfig?.center || {};
            this.flyTo([x, y, zoom], [rotateX, rotateY, rotateZ]);
        }
    }

    initEnvironment() {
        let sun = new AmbientLight(0xffffff, 6);
        sun.position.set(0, 0, 0);
        this.scene.add(sun);
        let directionalLight = new DirectionalLight(0xffffff, 8, 0);
        directionalLight.position.set(-30, 6, 18);
        directionalLight.castShadow = true;
        directionalLight.shadow.radius = 40;
        directionalLight.shadow.mapSize.width = 2024;
        directionalLight.shadow.mapSize.height = 2024;
        this.scene.add(directionalLight);
        // const sunHelper = new PointLightHelper(sun, 1, 0xff0000);
        // this.scene.add(sunHelper);
        // const helper = new PointLightHelper(directionalLight, 1, 0xff0000);
        // this.scene.add(helper);
        this.createPointLight({
            color: "#1d5e5e",
            intensity: 600,
            distance: 10000,
            x: -9,
            y: 3,
            z: -3
        });
        this.createPointLight({
            color: "#1d5e5e",
            intensity: 230,
            distance: 10000,
            x: 3,
            y: -3,
            z: 6
        });
    }
    createPointLight(pointParams) {
        const pointLight = new PointLight(0x1d5e5e, pointParams.intensity, pointParams.distance);
        pointLight.position.set(pointParams.x, pointParams.y, pointParams.z);
        this.scene.add(pointLight);
        // const helper = new PointLightHelper(pointLight, 1, 0xff0000);
        // this.scene.add(helper);
    }
    createMap() {
        this.mapGroup = new Group();
        this.lineGroup = new Group();
        this.gridGroup = new Group();

        this.gridGroup.position.set(0, 0, -0.01);
        this.gridGroup.scale.set(1, 1, 1);
        this.mapGroup.add(this.gridGroup);
        this.mapGroup.add(this.lineGroup);
        this.mapGroup.rotateX(-Math.PI / 2);
        this.mapGroup.position.set(0, 0.2, 0);
        this.scene.add(this.mapGroup);
        // this.createGuangquan();
    }

    createRotateBorder(point, radius = 12) {
        let [x, y] = this.geoProjection(point);
        let max = radius;
        let rotationBorder1 = this.assets.instance.getResource("rotationBorder1");
        let rotationBorder2 = this.assets.instance.getResource("rotationBorder2");
        let plane01 = new Plane(this, {
            width: max * 1.178,
            needRotate: true,
            rotateSpeed: 0.001,
            material: new MeshBasicMaterial({
                map: rotationBorder1,
                color: 0x2aa8ac,
                transparent: true,
                opacity: 0.2,
                side: DoubleSide,
                depthWrite: false,
                blending: AdditiveBlending
            }),
            position: new Vector3(x, 0.28, y)
        });
        plane01.instance.rotation.x = -Math.PI / 2;
        plane01.instance.renderOrder = 6;
        plane01.instance.scale.set(0, 0, 0);
        plane01.setParent(this.scene);
        let plane02 = new Plane(this, {
            width: max * 1.116,
            needRotate: true,
            rotateSpeed: -0.004,
            material: new MeshBasicMaterial({
                map: rotationBorder2,
                color: 0x2aa8ac,
                transparent: true,
                opacity: 0.4,
                side: DoubleSide,
                depthWrite: false,
                blending: AdditiveBlending
            }),
            position: new Vector3(x, 0.3, y)
        });
        plane02.instance.rotation.x = -Math.PI / 2;
        plane02.instance.renderOrder = 6;
        plane02.instance.scale.set(0, 0, 0);
        plane02.setParent(this.scene);
        this.rotateBorder1 = plane01.instance;
        this.rotateBorder2 = plane02.instance;
        gsap.to(
            this.rotateBorder1.scale,
            {
                delay: 0.4,
                duration: 1,
                x: 1,
                y: 1,
                z: 1,
                ease: "circ.out"
            },
            "focusMapOpacity"
        );
        gsap.to(
            this.rotateBorder2.scale,
            {
                delay: 0.6,
                duration: 1,
                x: 1,
                y: 1,
                z: 1,
                ease: "circ.out"
            },
            "focusMapOpacity"
        );
    }

    removeRotateBorder() {
        if (this.rotateBorder1) {
            this.scene.remove(this.rotateBorder1);
        }
        if (this.rotateBorder2) {
            this.scene.remove(this.rotateBorder2);
        }
    }

    /**
     * 创建网格图层
     * data: 网格图层数据，
     * color: 网格表面颜色
     * emissiveColor: 网格发光颜色
     * depth: 网格深度
     */
    createGridLayer(options) {
        const { color, opacity = 1, emissiveColor, emissiveOpacity = 1, depth, data, layerName, onClick, config, fontStyle = {} } = options;
        const sourceData = typeof data === "string" ? JSON.parse(data) : data;
        const parseData = transfromMapGeoJSON(sourceData);
        const projection = geoMercator().center(this.geoProjectionCenter).scale(this.geoProjectionScale).translate([0, 0]);
        const projectedData = {
            ...parseData,
            features: parseData.features.map(feature => ({
                ...feature,
                geometry: {
                    ...feature.geometry,
                    coordinates: feature.geometry.coordinates.map(multiPolygon =>
                        multiPolygon.map(polygon => polygon.map(point => projection(point)))
                    )
                }
            }))
        };
        let bounds = null;
        projectedData.features.forEach(feature => {
            feature.geometry.coordinates.forEach(multiPolygon => {
                const polygonBounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
                multiPolygon.forEach(ring =>
                    ring.forEach(point => {
                        if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return;
                        polygonBounds.minX = Math.min(polygonBounds.minX, point[0]);
                        polygonBounds.maxX = Math.max(polygonBounds.maxX, point[0]);
                        polygonBounds.minY = Math.min(polygonBounds.minY, point[1]);
                        polygonBounds.maxY = Math.max(polygonBounds.maxY, point[1]);
                    })
                );
                if (polygonBounds.maxX <= polygonBounds.minX || polygonBounds.maxY <= polygonBounds.minY) return;
                if (!bounds) bounds = { ...polygonBounds };
                else {
                    bounds.minX = Math.min(bounds.minX, polygonBounds.minX);
                    bounds.maxX = Math.max(bounds.maxX, polygonBounds.maxX);
                    bounds.minY = Math.min(bounds.minY, polygonBounds.minY);
                    bounds.maxY = Math.max(bounds.maxY, polygonBounds.maxY);
                }
            });
        });
        const mapOptions = { data: projectedData, normalizedData: true, projectedData: true, projection };
        const previousLayer = this.layerNameMap[layerName];
        const wasVisible = previousLayer ? previousLayer.group.visible : this.gridLayerVisibility?.[layerName];
        if (previousLayer) this.removeGridLayer(layerName, false);
        this.layerNameMap[layerName] = {
            group: new Group(),
            eventElement: [],
            data: sourceData,
            bounds,
            onClick
        };
        if (wasVisible !== undefined) {
            this.layerNameMap[layerName].group.visible = wasVisible;
            delete this.gridLayerVisibility?.[layerName];
        }
        let [topMaterial, sideMaterial] = this.createGridMaterial();
        let map = new ExtrudeMap(this, {
            geoProjectionCenter: this.geoProjectionCenter,
            geoProjectionScale: this.geoProjectionScale,
            position: new Vector3(0, 0, 0),
            ...mapOptions,
            depth,
            topFaceMaterial: topMaterial,
            sideMaterial: sideMaterial,
            renderOrder: 9
        });
        this.layerNameMap[layerName].faceMaterial = new MeshBasicMaterial({
            color,
            transparent: opacity < 1,
            opacity
        });
        this.layerNameMap[layerName].faceLightMaterial = this.layerNameMap[layerName].faceMaterial.clone();
        this.layerNameMap[layerName].faceLightMaterial.transparent = emissiveOpacity < 1;
        this.layerNameMap[layerName].faceLightMaterial.opacity = emissiveOpacity;
        this.layerNameMap[layerName].faceLightMaterial.color.setRGB(...emissiveColor, SRGBColorSpace);
        let mapTop = new BaseMap({
            geoProjectionCenter: this.geoProjectionCenter,
            geoProjectionScale: this.geoProjectionScale,
            position: new Vector3(0, 0, depth + 0.01),
            ...mapOptions,
            material: this.layerNameMap[layerName].faceMaterial,
            renderOrder: 2
        });
        mapTop.mapGroup.children.forEach(group => {
            group.children.forEach(mesh => {
                if (mesh.type === "Mesh") {
                    if (config.openCondition === true) {
                        const value = parseFloat(mesh.userData.value);
                        const conditionColor = Object.entries(config.condition || {}).find(([key]) => {
                            return !value || value <= parseFloat(key);
                        });
                        if (conditionColor) {
                            const selectedColor = conditionColor[1];
                            if (Array.isArray(selectedColor)) {
                                mesh.material.color.setRGB(...selectedColor.slice(0, 3).map(channel => channel / 255), SRGBColorSpace);
                                if (selectedColor.length > 3) mesh.material.opacity = selectedColor[3];
                            } else {
                                const hex = /^#[\da-f]{6}([\da-f]{2})?$/i.exec(selectedColor);
                                const rgba = /^rgba?\(([^)]+)\)$/.exec(selectedColor);
                                if (hex) {
                                    mesh.material.color.set(selectedColor.slice(0, 7));
                                    if (hex[1]) mesh.material.opacity = parseInt(hex[1], 16) / 255;
                                } else if (rgba) {
                                    const channels = rgba[1].split(",").map(channel => Number(channel.trim()));
                                    mesh.material.color.setRGB(...channels.slice(0, 3).map(channel => channel / 255), SRGBColorSpace);
                                    if (channels.length > 3) mesh.material.opacity = channels[3];
                                }
                            }
                        }
                    }
                    mesh.material.transparent = mesh.material.opacity < 1;
                    mesh.material.needsUpdate = true;
                    this.layerNameMap[layerName].eventElement.push(mesh);
                }
            });
        });
        this.mapLineMaterial = new LineBasicMaterial({
            color: 0xffffff,
            opacity: 1,
            transparent: true,
            fog: false
        });
        let mapLine = new Line({
            geoProjectionCenter: this.geoProjectionCenter,
            geoProjectionScale: this.geoProjectionScale,
            ...mapOptions,
            material: this.mapLineMaterial,
            renderOrder: 3
        });
        let labelGroup = new Group();
        this.createGridNameLabel(parseData.features, labelGroup, fontStyle);
        mapLine.lineGroup.position.z += depth + 0.02;
        map.setParent(this.layerNameMap[layerName].group);
        mapTop.setParent(this.layerNameMap[layerName].group);
        mapLine.setParent(this.layerNameMap[layerName].group);
        this.layerNameMap[layerName].group.add(labelGroup);
        this.layerNameMap[layerName].labelGroup = labelGroup;
        this.gridGroup.add(this.layerNameMap[layerName].group);
        this.updateGridBackground();
        this.createGridEvent(this.layerNameMap[layerName]);
        if (parseData.position && parseData.rotation) {
            this.flyTo(parseData.position, parseData.rotation);
        }
        // this.flyTo(parseData.position, parseData.rotation);
        this.removeRotateBorder();
        if (parseData.centerPoint) {
            this.createRotateBorder(parseData.centerPoint, parseData.circleRadius);
        }
    }
    createWoodTexture() {
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 256;
        const context = canvas.getContext("2d");

        // 绘制木纹背景
        context.fillStyle = "#8B4513";
        context.fillRect(0, 0, 256, 256);

        // 添加木纹纹理
        for (let i = 0; i < 256; i += 3) {
            context.strokeStyle = `rgba(101, 67, 33, ${Math.random() * 0.5 + 0.3})`;
            context.lineWidth = Math.random() * 3 + 1;
            context.beginPath();
            context.moveTo(i, 0);
            context.bezierCurveTo(i + 20, 128, i - 20, 128, i, 256);
            context.stroke();
        }
        document.body.appendChild(canvas);
        const texture = new CanvasTexture(canvas);
        texture.wrapS = RepeatWrapping;
        texture.wrapT = RepeatWrapping;
        return texture;
    }
    createGridMaterial() {
        let topMaterial = new MeshBasicMaterial({
            color: 0xff0000,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            side: DoubleSide
        });
        // topMaterial.map = gridTexture;
        // topMaterial.onBeforeCompile = shader => {
        //     shader.uniforms = {
        //         ...shader.uniforms,
        //         uColor1: { value: new Color(0x2a6e92) },
        //         uColor2: { value: new Color(0x102736) }
        //     };
        //     shader.vertexShader = shader.vertexShader.replace(
        //         "void main() {",
        //         `
        //             attribute float alpha;
        //             varying vec3 vPosition;
        //             varying float vAlpha;
        //             void main() {
        //             vAlpha = alpha;
        //             vPosition = position;
        //         `
        //     );
        //     shader.fragmentShader = shader.fragmentShader.replace(
        //         "void main() {",
        //         `
        //             varying vec3 vPosition;
        //             varying float vAlpha;
        //             uniform vec3 uColor1;
        //             uniform vec3 uColor2;
        //             void main() {
        //         `
        //     );
        //     shader.fragmentShader = shader.fragmentShader.replace(
        //         "#include <opaque_fragment>",
        //         /* glsl */ `
        //             #ifdef OPAQUE
        //             diffuseColor.a = 1.0;
        //             #endif
        //                     #ifdef USE_TRANSMISSION
        //             diffuseColor.a *= transmissionAlpha + 0.1;
        //             #endif
        //             vec3 gradient = mix(uColor1, uColor2, vPosition.x/15.78);       outgoingLight = outgoingLight*gradient;
        //             float topAlpha = 0.5;
        //             if(vPosition.z>0.3){
        //                 diffuseColor.a *= topAlpha;
        //             }
        //             gl_FragColor = vec4( outgoingLight, diffuseColor.a  );
        //         `
        //     );
        // };
        let sideMap = this.assets.instance.getResource("side");
        sideMap.wrapS = RepeatWrapping;
        sideMap.wrapT = RepeatWrapping;
        sideMap.repeat.set(1, 1.5);
        sideMap.offset.y += 0.065;
        let sideMaterial = new MeshStandardMaterial({
            color: 0xffffff,
            map: sideMap,
            fog: false,
            opacity: 0,
            side: DoubleSide
        });
        sideMaterial.onBeforeCompile = shader => {
            shader.uniforms = {
                ...shader.uniforms,
                uColor1: { value: new Color(0x2a6e92) },
                uColor2: { value: new Color(0x2a6e92) }
            };
            shader.vertexShader = shader.vertexShader.replace(
                "void main() {",
                `
                    attribute float alpha;
                    varying vec3 vPosition;
                    varying float vAlpha;
                    void main() {
                    vAlpha = alpha;
                    vPosition = position;
                `
            );
            shader.fragmentShader = shader.fragmentShader.replace(
                "void main() {",
                `
                    varying vec3 vPosition;
                    varying float vAlpha;
                    uniform vec3 uColor1;
                    uniform vec3 uColor2;
                    void main() {
                `
            );
            shader.fragmentShader = shader.fragmentShader.replace(
                "#include <opaque_fragment>",
                /* glsl */ `
                    #ifdef OPAQUE
                    diffuseColor.a = 1.0;
                    #endif
                            #ifdef USE_TRANSMISSION
                    diffuseColor.a *= transmissionAlpha + 0.1;
                    #endif
                    vec3 gradient = mix(uColor1, uColor2, vPosition.z/1.2);
                    outgoingLight = outgoingLight*gradient;
                    gl_FragColor = vec4( outgoingLight, diffuseColor.a  );
                `
            );
        };
        this.handleBorderAnimate();
        return [topMaterial, sideMaterial];
    }
    createGridEvent(layerOptions) {
        const { eventElement, data, onClick, faceMaterial, faceLightMaterial } = layerOptions;
        let objectsHover = [];
        let lastMaterial = null;
        const reset = mesh => {
            mesh.traverse(obj => {
                if (obj.isMesh && lastMaterial) {
                    // obj.material = lastMaterial;
                    // console.log(1, lastMaterial);
                    // lastMaterial = null;
                    obj.material = obj.originMaterial;
                }
            });
        };
        const move = mesh => {
            mesh.traverse(obj => {
                if (obj.isMesh) {
                    lastMaterial = obj.material;
                    obj.material = faceLightMaterial;
                }
            });
        };
        eventElement.map(mesh => {
            this.interactionManager.add(mesh);
            mesh.addEventListener("mousedown", ev => {
                const name = ev.target.userData.name;
                const curData = data.features.find(item => item.properties.name === name);
                onClick(curData);
            });
            mesh.addEventListener("mouseover", event => {
                // 信息框显示
                if (this.infoLabelMap?.[event.target.userData.name]) {
                    this.infoLabelMap[event.target.userData.name].visible = true;
                }
                // 高亮
                if (!objectsHover.includes(event.target.parent)) {
                    objectsHover.push(event.target.parent);
                }
                document.body.style.cursor = "pointer";
                move(event.target.parent);
            });
            mesh.addEventListener("mouseout", event => {
                // 信息框隐藏
                for (let key in this.infoLabelMap) {
                    this.infoLabelMap[key].visible = false;
                }
                objectsHover = objectsHover.filter(n => n.userData.name !== event.target.parent.userData.name);
                if (objectsHover.length > 0) {
                    const mesh = objectsHover[objectsHover.length - 1];
                }
                reset(event.target.parent);
                document.body.style.cursor = "default";
            });
        });
    }
    handleBorderAnimate() {
        let sideMap = this.assets.instance.getResource("side");
        if (!this.borderAnimateFunc) {
            this.borderAnimateFunc = () => {
                sideMap.offset.y += 0.005;
            };
        }
        this.time.off("tick", this.borderAnimateFunc);
        if (this.mapConfig.otherConfig?.showBorderAnimate) {
            this.time.on("tick", this.borderAnimateFunc);
        }
    }
    removeGridLayer(layerName, updateBackground = true) {
        const layer = this.layerNameMap[layerName];
        if (layer) {
            this.gridLayerVisibility = this.gridLayerVisibility || {};
            this.gridLayerVisibility[layerName] = layer.group.visible;
            layer.labelGroup.children.forEach(label => {
                label.remove();
            });
            this.gridGroup.remove(layer.group);
            layer.eventElement.forEach(mesh => {
                this.interactionManager.remove(mesh);
            });
            const geometries = new Set();
            const materials = new Set([layer.faceMaterial, layer.faceLightMaterial]);
            layer.group.traverse(object => {
                if (object.geometry) geometries.add(object.geometry);
                const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
                objectMaterials.forEach(material => {
                    if (material && material !== layer.faceMaterial && material !== layer.faceLightMaterial) {
                        materials.add(material);
                    }
                });
            });
            geometries.forEach(geometry => geometry.dispose());
            materials.forEach(material => material?.dispose());
            this.removeRotateBorder();
            this.layerNameMap[layerName] = null;
            if (updateBackground) this.updateGridBackground();
        }
    }
    showGridLayer(layerName) {
        if (this.layerNameMap[layerName]) {
            const data = this.layerNameMap[layerName].data;
            this.layerNameMap[layerName].group.visible = true;
            this.updateGridBackground();
            this.createGridEvent(this.layerNameMap[layerName]);
            this.layerNameMap[layerName].labelGroup.children.forEach(label => {
                label.show();
            });
            if (data.centerPoint) {
                this.createRotateBorder(data.centerPoint, data.circleRadius);
            }
            this.flyTo(data.position, data.rotation);
        }
    }
    hideGridLayer(layerName) {
        if (this.layerNameMap[layerName]) {
            this.layerNameMap[layerName].group.visible = false;
            this.updateGridBackground();
            this.layerNameMap[layerName].eventElement.map(mesh => {
                this.interactionManager.remove(mesh);
            });
            this.layerNameMap[layerName].labelGroup.children.forEach(label => {
                label.hide();
            });
            this.removeRotateBorder();
        }
    }
    focusGridLayer(layerName, gridId) {
        if (!this.layerNameMap[layerName]) return;
        this.layerNameMap[layerName].eventElement.forEach(mesh => mesh.dispatchEvent({ type: "mouseout" }));
        this.layerNameMap[layerName].eventElement.find(mesh => mesh.userData.id === gridId)?.dispatchEvent({ type: "mouseover" });
        this.layerNameMap[layerName].eventElement.find(mesh => mesh.userData.id === gridId)?.dispatchEvent({ type: "mousedown" });
    }
    // 创建点图层显示弹窗
    createGridNameLabel(data, group, fontStyle = {}) {
        const { fontSize = 24, color = "#ffffff", offsetZ = 1.2 } = fontStyle;
        data.forEach(item => {
            const { name, center } = item.properties || {};
            if (!name || !center) {
                return;
            }
            const label = this.infoWindow2d.create("", "grid-name-label");
            const [x, y] = this.geoProjection(center);
            label.init("", new Vector3(x, -y, offsetZ));
            const text = document.createElement("div");
            text.textContent = name;
            text.style.fontSize = `${fontSize}px`;
            text.style.fontWeight = "bold";
            text.style.textAlign = "center";
            text.style.color = color;
            label.element.appendChild(text);
            label.setParent(group);
        });
    }
    /**
     *
     * @param {*} position 摄像机位置
     * @param {*} rotation 目标视角位置
     */
    flyTo(position, rotation) {
        if (Array.isArray(position)) {
            gsap.to(this.camera.instance.position, {
                x: position[0],
                y: position[1],
                z: position[2],
                duration: 1
            });
        }
        if (Array.isArray(rotation)) {
            gsap.to(this.camera.controls.target, {
                x: rotation[0],
                y: rotation[1],
                z: rotation[2],
                duration: 1
            });
        }
    }

    /**
     * 绘制线
     * color,widht: 线的颜色和宽度
     * depth: 线的z轴位置
     * layerName: 图层id,唯一即可
     * data: 线图层数据
     * */
    createLineLayer(layerOptions) {
        const { color, width, depth, layerName, data } = layerOptions;
        this.mapBorderLineMaterial = new LineMaterial({
            color,
            linewidth: width
        });
        this.mapBorderLineMaterial.resolution.set(window.innerWidth, window.innerHeight);
        this.layerNameMap[layerName] = new Line({
            geoProjectionCenter: this.geoProjectionCenter,
            geoProjectionScale: this.geoProjectionScale,
            data,
            material: this.mapBorderLineMaterial,
            renderOrder: 4,
            type: "Line2"
        });
        this.layerNameMap[layerName].lineGroup.position.z += depth;
        this.layerNameMap[layerName].setParent(this.lineGroup);
    }
    // 清除线图层 todo: 应该增加visible的显隐控制
    removeLineLayer(layerName) {
        if (this.layerNameMap[layerName]) {
            this.layerNameMap[layerName].destroy();
            this.layerNameMap[layerName] = null;
        }
    }
    showLineLayer(layerName) {
        if (this.layerNameMap[layerName]) {
            this.layerNameMap[layerName].visible = true;
        }
    }
    hideLineLayer(layerName) {
        if (this.layerNameMap[layerName]) {
            this.layerNameMap[layerName].visible = false;
        }
    }

    initMigrationGroup() {
        this.flyLineGroup = new Group();
        this.scene.add(this.flyLineGroup);
    }
    /**
     * 绘制迁移图
     * layerName: 图层id,唯一即可
     * data: 线图层数据,
     * width: 迁移线宽度
     * color： 迁移线颜色
     * depth: 迁移线高度
     * */
    createMigrationLine(layerOptions) {
        const { width, color, depth, layerName, data } = layerOptions;
        this.layerNameMap[layerName] = new Group();
        const texture = this.assets.instance.getResource("mapFlyline");
        texture.wrapS = texture.wrapT = RepeatWrapping;
        texture.repeat.set(1, 1);
        const tubeRadius = width;
        const tubeSegments = 32;
        const tubeRadialSegments = 8;
        const closed = false;
        const material = new MeshBasicMaterial({
            map: texture,
            alphaMap: texture,
            color,
            transparent: true,
            fog: false,
            opacity: 1,
            depthTest: false,
            blending: AdditiveBlending
        });
        this.time.on("tick", () => {
            texture.offset.x -= 0.006;
        });
        data.map(cityItem => {
            const { startPoint, endPoint } = cityItem;
            let [endX, endY] = this.geoProjection(endPoint);
            let endPointVector = new Vector3(endX, -endY, 0);
            let [startX, startY] = this.geoProjection(startPoint);
            let startPointVector = new Vector3(startX, -startY, 0);
            const center = new Vector3();
            center.addVectors(startPointVector, endPointVector).multiplyScalar(0.5);
            center.setZ(3);
            const curve = new QuadraticBezierCurve3(startPointVector, center, endPointVector);
            const tubeGeometry = new TubeGeometry(curve, tubeSegments, tubeRadius, tubeRadialSegments, closed);
            const mesh = new Mesh(tubeGeometry, material);
            mesh.rotation.x = -Math.PI / 2;
            mesh.position.set(0, depth + 0.44, 0);
            mesh.renderOrder = 21;
            this.layerNameMap[layerName].add(mesh);
        });
        this.flyLineGroup.add(this.layerNameMap[layerName]);
    }
    removeMigrationLine(layerName) {
        if (this.layerNameMap[layerName]) {
            this.flyLineGroup.remove(this.layerNameMap[layerName]);
            this.layerNameMap[layerName] = null;
        }
    }
    showMigrationLine(layerName) {
        if (this.layerNameMap[layerName]) {
            this.layerNameMap[layerName].visible = true;
        }
    }
    hideMigrationLine(layerName) {
        if (this.layerNameMap[layerName]) {
            this.layerNameMap[layerName].visible = false;
        }
    }
    createFlyLineFocus() {
        let [x, y] = this.geoProjection(this.flyLineCenter);
        this.flyLineFocusGroup.position.set(x, this.depth + 0.442, y);
        const flyLineFocus = this.assets.instance.getResource("flyLineFocus");
        const geometry = new PlaneGeometry(1, 1);
        const material = new MeshBasicMaterial({
            color: 0xffffff,
            map: flyLineFocus,
            alphaMap: flyLineFocus,
            transparent: true,
            fog: false,
            depthTest: false,
            blending: AdditiveBlending
        });
        const mesh = new Mesh(geometry, material);
        mesh.scale.set(0, 0, 0);
        const mesh2 = mesh.clone();
        mesh2.material = material.clone();
        this.flyLineFocusGroup.add(mesh, mesh2);
        gsap.to(mesh.material, {
            opacity: 0,
            repeat: -1,
            yoyo: false,
            duration: 1
        });
        gsap.to(mesh.scale, {
            x: 1.5,
            y: 1.5,
            z: 1.5,
            repeat: -1,
            yoyo: false,
            duration: 1
        });
        gsap.to(mesh2.material, {
            delay: 0.5,
            opacity: 0,
            repeat: -1,
            yoyo: false,
            duration: 1
        });
        gsap.to(mesh2.scale, {
            delay: 0.5,
            x: 1.5,
            y: 1.5,
            z: 1.5,
            repeat: -1,
            yoyo: false,
            duration: 1
        });
    }

    initBarGroup() {
        this.barName3d = this.label3d;
    }
    /**
     * 绘制柱状图层
     * layerName: 图层id,唯一即可
     * data: 图层数据,
     * fontShow: 是否展示图标
     * fontStyleList: 标签文字样式列表
     * fontBgStyle: 标签背景配置
     * circleStyle: 底部光圈样式
     * width: 柱状图宽度
     * height: 柱状图高度
     * colorList： 柱状图颜色列表
     * lightColor: 柱体光颜色
     * depth: 柱状图高度
     * */
    createBarLayer(layerOptions) {
        const { layerName, data, width, height, depth, colorList, lightColor, fontShow, fontStyleList, fontBgStyle, circleStyle } = layerOptions;
        const labelStyle04 = (data, position, otherData) => {
            let label = this.barName3d.create("", "bar-label", false, otherData);
            label.init(
                `<div class="provinces-label">
                  <div class="provinces-label-wrap" style="${fontBgStyle}">
                    ${fontStyleList.map(item => (this.isHTML(data[item.name]) ? data[item.name] : `<span style="${item.style}">${data[item.name]}</span>`)).join("")}
                  </div>
                </div>`,
                position
            );
            // label.element.querySelector(".name").addEventListener("click", () => {
            //     self.mouseDownCb(otherData, "label");
            // });
            self.label3d.setLabelStyle(label, 0.01, "x");
            // label.setParent(self.labelGroup);
            return label;
        };
        let self = this;
        this.layerNameMap[layerName] = {
            circleGroup: new Group(),
            barGroup: new Group(),
            barLabelGroup: new Group()
        };
        const max = Math.max(...data.map(item => item.value));
        data.sort((pre, next) => next.value - pre.value).map((item, index) => {
            let barHeight = height * (item.value / max);
            let material = new MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 1,
                depthTest: false,
                fog: false
            });
            new GradientShader(material, {
                uColor1: colorList[index]?.bottomBarColor,
                uColor2: colorList[index]?.topBarColor,
                size: barHeight,
                dir: "y"
            });
            const bar = new BoxGeometry(width, width, barHeight);
            // 不知道这里为啥要上移这部分
            bar.translate(0, 0, barHeight / 2);
            const areaBar = new Mesh(bar, material);
            areaBar.renderOrder = 5;
            let [x, y] = this.geoProjection(item.point);
            areaBar.position.set(x, -y, depth);
            areaBar.scale.set(0, 0, 0);
            // 创建光圈
            if (circleStyle.show) {
                let circleGroup = this.createCircle(new Vector3(x, depth, y), circleStyle);
                this.layerNameMap[layerName].circleGroup.add(circleGroup);
            }
            // 创建柱状图文字
            if (fontShow) {
                let barLabel = labelStyle04(item, new Vector3(x, -y, depth + 0.2 + barHeight), item);
                barLabel.scale.set(0, 0, 0);
                this.layerNameMap[layerName].barLabelGroup.add(barLabel);
            }
            let hg = this.createHUIGUANG(barHeight, lightColor);
            areaBar.add(...hg);
            this.layerNameMap[layerName].barGroup.add(areaBar);
            this.layerNameMap[layerName].barGroup.rotation.x = -Math.PI / 2;
        });
        this.scene.add(this.layerNameMap[layerName].barGroup);
        this.scene.add(this.layerNameMap[layerName].circleGroup);
        // 动画
        this.layerNameMap[layerName].barGroup.children.forEach((barMesh, index) => {
            gsap.to(barMesh.scale, {
                duration: 1,
                delay: 0.2 * index,
                x: 1,
                y: 1,
                z: 1,
                ease: "circ.out"
            });
        });
        this.layerNameMap[layerName].barLabelGroup.children.forEach((barLabelMesh, index) => {
            gsap.to(barLabelMesh.scale, {
                duration: 1,
                delay: 0.2 * index,
                x: 0.01,
                y: 0.01,
                z: 0.01,
                ease: "circ.out"
            });
        });
        this.layerNameMap[layerName].circleGroup.children.forEach((circleMesh, index) => {
            gsap.to(circleMesh.children[0].scale, {
                duration: 1,
                delay: 0.2 * index,
                x: circleStyle.scale,
                y: circleStyle.scale,
                z: 1,
                ease: "circ.out"
            });
            gsap.to(circleMesh.children[1].scale, {
                duration: 1,
                delay: 0.2 * index,
                x: circleStyle.scale,
                y: circleStyle.scale,
                z: 1,
                ease: "circ.out"
            });
        });
        // 不知道为啥要做个这个操作
        this.layerNameMap[layerName].barLabelGroup.rotation.x = -Math.PI / 2;
        this.scene.add(this.layerNameMap[layerName].barLabelGroup);
    }
    removeBarLayer(layerName) {
        if (this.layerNameMap[layerName]) {
            this.scene.remove(this.layerNameMap[layerName].barGroup);
            this.scene.remove(this.layerNameMap[layerName].barLabelGroup);
            this.scene.remove(this.layerNameMap[layerName].circleGroup);
            this.layerNameMap[layerName].barLabelGroup.children.forEach(item => item.remove());
            this.layerNameMap[layerName] = null;
        }
        // this.scene.remove(this.barGroup);
        // this.allGuangquan?.forEach(guangquanItem => guangquanItem.parent.remove(guangquanItem));
        // this.allProvinceLabel?.forEach(labelItem => labelItem.remove());
    }
    showBarLayer(layerName) {
        if (this.layerNameMap[layerName]) {
            this.layerNameMap[layerName].barGroup.visible = true;
            this.layerNameMap[layerName].circleGroup.visible = true;
            this.layerNameMap[layerName].barLabelGroup.children.forEach(item => item.show());
        }
    }
    hideBarLayer(layerName) {
        if (this.layerNameMap[layerName]) {
            this.layerNameMap[layerName].barGroup.visible = false;
            this.layerNameMap[layerName].circleGroup.visible = false;
            this.layerNameMap[layerName].barLabelGroup.children.forEach(item => item.hide());
        }
    }
    createHUIGUANG(h, color) {
        let geometry = new PlaneGeometry(0.35, h);
        geometry.translate(0, h / 2, 0);
        const texture = this.assets.instance.getResource("huiguang");
        texture.colorSpace = SRGBColorSpace;
        texture.wrapS = RepeatWrapping;
        texture.wrapT = RepeatWrapping;
        let material = new MeshBasicMaterial({
            color: color,
            map: texture,
            transparent: true,
            opacity: 0.4,
            depthWrite: false,
            side: DoubleSide,
            blending: AdditiveBlending
        });
        let mesh = new Mesh(geometry, material);
        mesh.renderOrder = 10;
        mesh.rotateX(Math.PI / 2);
        let mesh2 = mesh.clone();
        let mesh3 = mesh.clone();
        mesh2.rotateY((Math.PI / 180) * 60);
        mesh3.rotateY((Math.PI / 180) * 120);
        return [mesh, mesh2, mesh3];
    }
    createCircle(position, style) {
        const { color, scale } = style;
        const circle1 = this.assets.instance.getResource("guangquan1");
        const circle2 = this.assets.instance.getResource("guangquan2");
        let geometry = new PlaneGeometry(0.2, 0.2);
        let material1 = new MeshBasicMaterial({
            color,
            map: circle1,
            alphaMap: circle1,
            opacity: 1,
            transparent: true,
            depthTest: false,
            fog: false,
            blending: AdditiveBlending
        });
        let material2 = new MeshBasicMaterial({
            color,
            map: circle2,
            alphaMap: circle2,
            opacity: 1,
            transparent: true,
            depthTest: false,
            fog: false,
            blending: AdditiveBlending
        });
        let mesh1 = new Mesh(geometry, material1);
        let mesh2 = new Mesh(geometry, material2);
        mesh1.renderOrder = 6;
        mesh2.renderOrder = 6;
        mesh1.rotateX(-Math.PI / 2);
        mesh2.rotateX(-Math.PI / 2);
        // mesh1.scale.set(scale, scale, 1);
        // mesh2.scale.set(scale, scale, 1);
        mesh1.position.copy(position);
        mesh2.position.copy(position);
        mesh2.position.y -= 0.001;
        mesh1.scale.set(0, 0, 0);
        mesh2.scale.set(0, 0, 0);
        const circleGroup = new Group();
        circleGroup.add(mesh1, mesh2);
        this.time.on("tick", () => {
            mesh1.rotation.z += 0.05;
        });
        return circleGroup;
    }
    isHTML(str) {
        const htmlRegex = /<[a-z][\s\S]*>/i;
        return htmlRegex.test(str);
    }

    initGraphicGroup() {
        // 存放点图层元素
        this.InfoPointGroup = new Group();
        this.scene.add(this.InfoPointGroup);
        this.InfoPointGroup.rotation.x = -Math.PI / 2;
        // 点图层弹窗存放
        this.pointLabelList = [];
    }
    /**
     * layerName: 图层id,唯一即可
     * data: 图层数据,
     * scale: 图标大小
     * color: 图标颜色
     * picSrc: 图标地址
     * onClick: 点击回调
     */
    createGraphicLayer(layerOptions) {
        const { data, layerName, scale, color, depth, picSrc, onClick } = layerOptions;
        const texture = new TextureLoader().load(picSrc);
        const material = new SpriteMaterial({
            map: texture,
            color,
            fog: false,
            transparent: true,
            depthTest: false
        });
        this.layerNameMap[layerName] = {
            data,
            depth,
            onClick,
            pointGroup: new Group(),
            textGroup: new Group(),
            labelGroup: new Group()
        };
        this.InfoPointGroup.add(this.layerNameMap[layerName].pointGroup);
        this.InfoPointGroup.add(this.layerNameMap[layerName].labelGroup);
        this.InfoPointGroup.add(this.layerNameMap[layerName].textGroup);
        data.map((data, index) => {
            const sprite = new Sprite(material);
            sprite.renderOrder = 23;
            sprite.scale.set(scale, scale, scale);
            let [x, y] = this.geoProjection([data.lng, data.lat]);
            let position = [x, -y, depth];
            sprite.position.set(...position);
            sprite.userData.position = [...position];
            sprite.userData = {
                position: [x, -y, depth],
                name: data.name,
                value: data.value,
                level: data.level,
                index: index
            };
            this.layerNameMap[layerName].pointGroup.add(sprite);
        });
        this.createPointText(layerName, layerOptions);
        this.createPointLabel(layerName);
        this.addGraphicEvent(layerName);
    }
    // 创建点图层显示文字
    createPointText(layerName, layerOptions) {
        const { depth, data, textGroup } = this.layerNameMap[layerName];
        const { textStyle, textShow } = layerOptions;
        if (!textShow) return;
        data.forEach(item => {
            if (item.text === undefined) return;
            let label = this.infoWindow2d.create("", "three-point-text", true);
            const [x, y] = this.geoProjection([item.lng, item.lat]);
            label.init(`<div style="${textStyle}">${item.text}</div>`, new Vector3(x, -y, depth));
            // this.infoWindow2d.setLabelStyle(label, 15, "x");
            label.setParent(textGroup);
        });
    }
    // 创建点图层显示弹窗
    createPointLabel(layerName) {
        const { depth, data, labelGroup } = this.layerNameMap[layerName];
        data.forEach(item => {
            let label = this.label3d.create("", "three-info-point", true);
            const [x, y] = this.geoProjection([item.lng, item.lat]);
            label.init(
                `  
                <div class="three-info-point-wrap">
                    <div class="three-info-point-wrap-inner">
                        <div class="three-info-point-line">
                            <div class="line"></div>
                            <div class="line"></div>
                            <div class="line"></div>
                        </div>
                        <div class="three-info-point-content">
                            <div class="content-item"><span class="label">名称</span><span class="value">${item.name}</span></div>
                            <div class="content-item"><span class="label">PM2.5</span><span class="value">${item.value}ug/m²</span></div>
                            <div class="content-item"><span class="label">等级</span><span class="value">${item.level}</span></div>
                        </div>
                    </div>
                </div>
            `,
                new Vector3(x, -y, depth + 1.2)
            );
            label.visible = false;
            this.label3d.setLabelStyle(label, 0.015, "x");
            label.setParent(labelGroup);
        });
    }
    addGraphicEvent(layerName) {
        const { data, onClick, pointGroup, labelGroup } = this.layerNameMap[layerName];
        data.forEach((item, index) => {
            const pointSprite = pointGroup.children[index];
            const pointLabel = labelGroup.children[index];
            this.pointLabelList.push(pointLabel);
            this.interactionManager.add(pointSprite);
            pointSprite.addEventListener("mousedown", ev => {
                if (this.clicked || !this.InfoPointGroup.visible) return false;
                this.pointLabelList.map(label => {
                    label.visible = false;
                });
                pointLabel.visible = true;
                onClick(item);
            });
            pointSprite.addEventListener("mouseover", () => {
                document.body.style.cursor = "pointer";
            });
            pointSprite.addEventListener("mouseout", () => {
                document.body.style.cursor = "default";
            });
        });
    }
    removeGraphicLayer(layerName) {
        if (this.layerNameMap[layerName]) {
            const { pointGroup, labelGroup, textGroup } = this.layerNameMap[layerName];
            this.InfoPointGroup.remove(pointGroup);
            this.InfoPointGroup.remove(labelGroup);
            this.InfoPointGroup.remove(textGroup);
            labelGroup.children.forEach(label => label.remove());
            textGroup.children.forEach(label => label.remove());
            pointGroup.children.forEach(mesh => {
                this.interactionManager.remove(mesh);
            });
            this.layerNameMap[layerName] = null;
        }
    }
    showGraphicLayer(layerName) {
        if (this.layerNameMap[layerName]) {
            const { pointGroup, labelGroup } = this.layerNameMap[layerName];
            pointGroup.visible = true;
            labelGroup.children.forEach(label => label.show());
            this.addGraphicEvent(layerName);
        }
    }
    hideGraphicLayer(layerName) {
        if (this.layerNameMap[layerName]) {
            const { pointGroup, labelGroup } = this.layerNameMap[layerName];
            pointGroup.visible = false;
            labelGroup.children.forEach(label => label.hide());
            pointGroup.children.forEach(mesh => {
                this.interactionManager.remove(mesh);
            });
        }
    }

    createGuangquan() {
        this.allGuangquan = [];
        let tl = gsap.timeline();
        this.animateTl = tl;
        let data = sortByValue(this.displayData);
        data.map((item, index) => {
            let [x, y] = this.geoProjection(item.centroid);
            let guangQuan = this.createQuan(new Vector3(x, this.depth + 0.44, y), index);
            this.allGuangquan.push(guangQuan);
        });
        this.allGuangquan.map((item, index) => {
            this.animateTl.to(
                item.children[0].scale,
                {
                    duration: 1,
                    delay: 0.1 * index,
                    x: 1,
                    y: 1,
                    z: 1,
                    ease: "circ.out"
                },
                "bar"
            );
            this.animateTl.to(
                item.children[1].scale,
                {
                    duration: 1,
                    delay: 0.1 * index,
                    x: 1,
                    y: 1,
                    z: 1,
                    ease: "circ.out"
                },
                "bar"
            );
        });
    }

    updateGridBackground(style = this.mapConfig?.bgStyle || {}) {
        let bounds = null;
        if (style.sizeMode !== "fixed") {
            Object.values(this.layerNameMap).forEach(layer => {
                if (!layer?.bounds || !layer.group.visible) return;
                const current = layer.bounds;
                if (!bounds) bounds = { ...current };
                else {
                    bounds.minX = Math.min(bounds.minX, current.minX);
                    bounds.maxX = Math.max(bounds.maxX, current.maxX);
                    bounds.minY = Math.min(bounds.minY, current.minY);
                    bounds.maxY = Math.max(bounds.maxY, current.maxY);
                }
            });
        }
        if (!bounds && style.sizeMode !== "fixed") {
            this.gridBackgroundBounds = null;
            this.removeGrid();
            this.bottomBgRequestId = (this.bottomBgRequestId || 0) + 1;
            if (this.bottomBg) {
                this.scene.remove(this.bottomBg);
                this.bottomBg.geometry.dispose();
                this.bottomBg.material.map?.dispose();
                this.bottomBg.material.dispose();
                this.bottomBg = null;
            }
            return;
        }
        const padding = Number.isFinite(style.autoPadding) && style.autoPadding >= 0 ? style.autoPadding : 10;
        const size = Number.isFinite(style.fixedSize) && style.fixedSize > 0 ? style.fixedSize : 100;
        let next;
        if (style.sizeMode === "fixed") {
            next = { width: size, height: size, x: 0, z: 0 };
        } else {
            next = {
                width: (bounds.maxX - bounds.minX) * (1 + (2 * padding) / 100),
                height: (bounds.maxY - bounds.minY) * (1 + (2 * padding) / 100),
                x: (bounds.minX + bounds.maxX) / 2,
                z: (bounds.minY + bounds.maxY) / 2
            };
        }
        const old = this.gridBackgroundBounds;
        const changed = !old || Object.keys(next).some(key => next[key] !== old[key]);
        this.gridBackgroundBounds = next;
        if (changed) {
            if (this.bottomBg) {
                this.bottomBg.geometry.dispose();
                this.bottomBg.geometry = new PlaneGeometry(next.width, next.height);
                this.bottomBg.position.set(next.x, 0, next.z);
            }
            this.removeGrid();
        }
        if (style.isShowBG) {
            if (!this.bottomBg) this.createBottomBg();
        } else if (this.bottomBg) {
            this.bottomBgRequestId = (this.bottomBgRequestId || 0) + 1;
            this.scene.remove(this.bottomBg);
            this.bottomBg.geometry.dispose();
            this.bottomBg.material.map?.dispose();
            this.bottomBg.material.dispose();
            this.bottomBg = null;
        }
        if (style.isShowGrid) this.createGrid(style);
        else this.removeGrid();
    }
    createGrid(style = this.mapConfig?.bgStyle) {
        if (!style?.isShowGrid || !this.gridBackgroundBounds) return;
        if (this.auxiliaryGrid) return this.auxiliaryGrid;
        const { width, height, x, z } = this.gridBackgroundBounds;
        this.auxiliaryGrid = new Grid(this, {
            width,
            height,
            position: new Vector3(x, 0, z),
            gridDivision: 40,
            gridColor: "0x1b4b70",
            shapeSize: 0.5,
            shapeColor: "0x2a5f8a",
            pointSize: 0.1,
            pointColor: "0x154d7d",
            diffuse: true,
            diffuseSpeed: 10.0,
            diffuseColor: "0x2e8bd9"
        });
        return this.auxiliaryGrid;
    }
    removeGrid() {
        if (!this.auxiliaryGrid) return;
        this.auxiliaryGrid.destroy();
        this.auxiliaryGrid = null;
    }
    createBottomBg() {
        const style = this.mapConfig?.bgStyle || {};
        if (!style.isShowBG || !this.gridBackgroundBounds) {
            return;
        }
        const color = style.tintColor || "#0a1626";
        const colorMatch = /^#([\da-fA-F]{6})([\da-fA-F]{2})?$/.exec(color);
        const rgb = colorMatch ? `#${colorMatch[1]}` : color;
        const opacity = colorMatch && colorMatch[2] ? parseInt(colorMatch[2], 16) / 255 : 1;
        const material = new MeshBasicMaterial({
            color: new Color(rgb),
            transparent: opacity < 1,
            opacity
        });
        const { width, height, x, z } = this.gridBackgroundBounds;
        const mesh = new Mesh(new PlaneGeometry(width, height), material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(x, 0, z);
        mesh.renderOrder = 1;
        this.scene.add(mesh);
        this.bottomBg = mesh;
        this.updateBottomBg(style);
    }
    updateBottomBg(style = this.mapConfig?.bgStyle || {}) {
        const requestId = (this.bottomBgRequestId || 0) + 1;
        this.bottomBgRequestId = requestId;
        const mesh = this.bottomBg;
        if (style.isShowGrid) {
            this.createGrid(style);
        } else {
            this.removeGrid();
        }
        if (!style.isShowBG || !this.gridBackgroundBounds) {
            if (mesh) {
                this.scene.remove(mesh);
                mesh.geometry.dispose();
                mesh.material.map?.dispose();
                mesh.material.dispose();
                this.bottomBg = null;
            }
            return;
        }
        if (!mesh) {
            this.createBottomBg();
            return;
        }
        const material = mesh.material;
        material.map?.dispose();
        material.map = null;
        if (style.mode !== "image") {
            const color = style.tintColor || "#0a1626";
            const colorMatch = /^#([\da-fA-F]{6})([\da-fA-F]{2})?$/.exec(color);
            const rgb = colorMatch ? `#${colorMatch[1]}` : color;
            const opacity = colorMatch && colorMatch[2] ? parseInt(colorMatch[2], 16) / 255 : 1;
            material.color.set(rgb);
            material.opacity = opacity;
            material.transparent = opacity < 1;
            material.needsUpdate = true;
            mesh.visible = true;
            return;
        }
        mesh.visible = false;
        material.color.set(0xffffff);
        material.opacity = 1;
        material.transparent = true;
        material.needsUpdate = true;
        if (!style.imageUrl) return;
        new TextureLoader().load(
            style.imageUrl,
            texture => {
                if (this.bottomBg !== mesh || this.bottomBgRequestId !== requestId || !this.gridBackgroundBounds) {
                    texture.dispose();
                    return;
                }
                texture.colorSpace = SRGBColorSpace;
                material.map = texture;
                material.color.set(0xffffff);
                material.opacity = 1;
                material.transparent = true;
                material.needsUpdate = true;
                mesh.visible = true;
            },
            undefined,
            () => {
                // 图片加载失败时背景面保持隐藏。
            }
        );
    }

    geoProjection(args) {
        return geoMercator()
            .center(this.geoProjectionCenter)
            .scale(this.geoProjectionScale)
            .translate([0, 0])(args);
    }
    update() {
        super.update();
        this.interactionManager && this.interactionManager.update();
    }
    destroy() {
        this.bottomBgRequestId = (this.bottomBgRequestId || 0) + 1;
        this.removeGrid();
        if (this.bottomBg) {
            this.scene.remove(this.bottomBg);
            this.bottomBg.geometry.dispose();
            this.bottomBg.material.map?.dispose();
            this.bottomBg.material.dispose();
            this.bottomBg = null;
        }
        super.destroy();
        this.label3d && this.label3d.destroy();
        this.infoWindow2d && this.infoWindow2d.destroy();
    }
}
