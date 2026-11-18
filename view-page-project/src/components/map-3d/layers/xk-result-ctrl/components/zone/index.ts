import { Vue, Component, Prop, Emit } from "vue-property-decorator";
import Service from "../xk-services";

const WithRender = require("./index.html");
const componentOpts = {};

interface GeoJSON {
    properties: { [k: string]: string | number };
    geometry: {
        type: string;
        coordinates: number[][][];
    };
}

interface MeshClickInfo {
    properties: { id: string | number; name: string; zone: string; zoneName: string };
    position: { x: number; y: number }[];
}

interface CustomResult {
    id: number; // ID
    name: string; // 名称
    geomType: number; // 飞行区域(1: 多边形，2: 圆形)
    radius?: number; // 圆形半径
    geom: string; // 几何信息
}

type ZoneKey = "forbid" | "limit" | "enpower" | "warn" | "warn0" | "limitlaw" | "fitlaw" | "custom";

@WithRender
@Component(componentOpts)
export class ZoneLayer extends Vue {
    @Prop() emap!: any;

    layerName = "xk-no-fly-layer";
    zoneLayerNames: { [k: string]: string } = {
        limit: "no-fly-area-limit",
        forbid: "no-fly-area-forbid",
        warn: "no-fly-area-warn",
        warn0: "no-fly-area-warn0",
        enpower: "no-fly-area-enpower",
        limitlaw: "no-fly-area-limitlaw",
        fitlaw: "no-fly-area-fitlaw",
        custom: "no-fly-area-custom"
    };
    areaGeoJson: { [k in "forbid" | "limit" | "enpower" | "warn" | "warn0" | "limitlaw" | "fitlaw" | "custom"]: GeoJSON[] } = {
        limit: [],
        forbid: [],
        warn: [],
        warn0: [],
        enpower: [],
        limitlaw: [],
        fitlaw: [],
        custom: []
    };
    colorBar = {
        forbid: {
            color: "rgba(222,67,41,0.3)",
            outColor: "rgba(222,67,41)",
            clickColor: "rgba(222,67,41,0.6)"
        },
        limit: {
            color: "rgba(151,151,151,0.5)",
            outColor: "rgba(151,151,151)",
            clickColor: "rgba(151,151,151,0.8)"
        },
        warn: {
            color: "rgba(238,136,21,0.3)",
            outColor: "rgba(238,136,21)",
            clickColor: "rgba(238,136,21,0.6)"
        },
        warn0: {
            color: "rgba(255,204,0,0.3)",
            outColor: "rgba(255,204,0)",
            clickColor: "rgba(255,204,0,0.6)"
        },
        enpower: {
            color: "rgba(16,136,242,0.3)",
            outColor: "rgba(16,136,242)",
            clickColor: "rgba(16,136,242,0.6)"
        },
        limitlaw: {
            color: "rgba(116,136,242,0.3)",
            outColor: "rgba(16,136,242)",
            clickColor: "rgba(16,136,242,0.6)"
        },
        fitlaw: {
            color: "rgba(216,136,242,0.3)",
            outColor: "rgba(16,136,242)",
            clickColor: "rgba(16,136,242,0.6)"
        },
        custom: {
            color: "rgba(204,51,0,0.5)",
            outColor: "rgba(204,51,0)",
            clickColor: "rgba(204,51,0,0.8)"
        }
    };

    // 获取禁飞区数据
    async getAreaData() {
        this.areaGeoJson = {
            limit: [],
            forbid: [],
            warn: [],
            warn0: [],
            enpower: [],
            limitlaw: [],
            fitlaw: [],
            custom: []
        };
        await this.getDjiArea();
        await this.getCustomArea();
    }

    async getDjiArea() {
        // 大疆
        const djiResult = <any>await Service.getDjiArea();
        if (djiResult.hasError) {
            console.warn("获取大疆空域信息失败");
            return;
        }
        if (djiResult.result?.features?.length) {
            djiResult.result.features.forEach((feature: GeoJSON) => {
                const level = feature?.properties?.level;
                const height = feature?.properties?.height;
                const featureParams = this.setZoneAndColor(Number(level), Number(height));
                feature.properties = {
                    ...feature.properties,
                    ...featureParams,
                    type: "polygon"
                };
                feature.geometry.type = "polygon";
                this.areaGeoJson[featureParams.zone as ZoneKey].push(feature);
            });
        }
    }

    async getCustomArea() {
        // 自定义禁飞区
        const customResult = <any>await Service.getCustomArea();
        if (customResult.hasError) {
            console.warn("获取自定义禁飞区失败");
            return;
        }
        if (customResult.result?.resultList?.length) {
            const customJson = customResult.result.resultList.map((item: CustomResult) => {
                const itemJson = JSON.parse(item.geom);
                return {
                    properties: {
                        id: item.id,
                        name: item.name,
                        zone: "custom",
                        zoneName: "自定义禁飞区",
                        level: 999
                    },
                    geometry: {
                        type: "polygon",
                        rings: itemJson.coordinates
                    }
                };
            });
            this.areaGeoJson.custom = customJson;
        }
    }

    // 绘制禁飞区
    drawZoneArea(type: "forbid" | "limit" | "enpower" | "warn" | "warn0" | "limitlaw" | "fitlaw" | "custom") {
        this.emap.clearLayer(this.zoneLayerNames[type]);
        const data = this.areaGeoJson[type];
        const separationColor = {
            [type]: this.colorBar[type].color
        };
        const params = {
            layerName: this.zoneLayerNames[type],
            useSeparation: true,
            commonSetting: {
                zoom: false,
                clear: true,
                pitch: -86,
                duration: 2 // zoom过程的时长
            },
            separationField: "zone",
            separationColor,
            appearanceSetting: {
                surface: true, // 是否显示区域面
                extrudedHeight: 50, // 面厚度
                height: -5, // 区域面高度
                outline: true, // 是否显示区域外边框
                outlineHeight: 0,
                outlineWidth: 1,
                stroke: this.colorBar[type].outColor
            },
            labelSetting: {
                showLabel: false,
                font: "14px",
                labelColorString: "rgba(0,255,249,0.8)",
                labelScale: 1,
                stroke: false,
                strokeWidth: 0,
                strokeColorString: "rgba(0,255,249,0.8)",
                labelFieldName: "zoneName"
            },
            keyFieldName: "zoneName",
            eventSetting: {
                activeColorChange: true, // 点击或者hover事件对应的polygon是否变色
                activeColorString: this.colorBar[type].clickColor, // 激活颜色，activeColorChange为true时使用的颜色
                activeOutlineColorString: this.colorBar[type].outColor, // 激活后边界线颜色
                heightDynamicEffect: true, // 点击或者hover事件对应的polygon是否高度变化
                activeLabelChange: true,
                showLabel: true, // 点击后是否显示
                font: "12px", // 文字字体大小等
                labelColorString: "rgba(255,255,255,0.8)", // 文字颜色
                labelScale: 1.0, // 文字缩放比
                stroke: true, // 是否显示描边
                strokeWidth: 2, // 描边线宽
                strokeColorString: "rgb(0,0,0, 0.6)", // 描边颜色
                labelBackgroundColorString: "rgba(0,0,0,0)", // 背景色
                clickCallback: this.clickCallBack
            },
            heightDynamicSetting: {
                minHeight: 0, // 无用
                maxHeight: 10, // 升高效果的最大高度
                duration: 0.8, // 升高效果的动画时长，秒
                type: "polygon"
            }
        };
        this.emap.regionOperation(params, data);
    }

    // 区域配色
    setZoneAndColor(level: number, height: number) {
        if (level === 2 && height === 0) {
            // 禁飞区
            return {
                zone: "forbid",
                zoneName: "禁飞区",
                color: "rgba(222, 67, 41, 0.3)",
                outColor: "rgba(222, 67, 41)",
                clickColor: "rgba(222, 67, 41, 0.6)"
            };
        } else if (level === 2 && height !== 0) {
            // 限高区
            return {
                zone: "limit",
                zoneName: "限高区",
                color: "rgba(151, 151, 151, 0.5)",
                outColor: "rgba(151, 151, 151)",
                clickColor: "rgba(151, 151, 151, 0.8)"
            };
        } else if (level === 3) {
            // 加强警示区
            return {
                zone: "warn",
                zoneName: "加强警示区",
                color: "rgba(238, 136, 21, 0.3)",
                outColor: "rgba(238, 136, 21)",
                clickColor: "rgba(238, 136, 21, 0.6)"
            };
        } else if (level === 0) {
            // 警示区
            return {
                zone: "warn0",
                zoneName: "警示区",
                color: "rgba(255, 204, 0, 0.3)",
                outColor: "rgba(255, 204, 0)",
                clickColor: "rgba(255, 204, 0, 0.6)"
            };
        } else if (level === 1) {
            // 授权区
            return {
                zone: "enpower",
                zoneName: "授权区",
                color: "rgba(16, 136, 242, 0.3)",
                outColor: "rgba(16, 136, 242)",
                clickColor: "rgba(16, 136, 242, 0.6)"
            };
        } else {
            // 未知
            return {
                zone: "unknow",
                zoneName: "未知区域",
                color: "rgba(151, 151, 151, 0.5)",
                outColor: "rgba(151, 151, 151)",
                clickColor: "rgba(151, 151, 151, 0.8)"
            };
        }
    }

    clickCallBack(e: MeshClickInfo) {
        console.log(e);
    }

    onZoneMapHandle(zoneParam: { name: string; check: boolean; zoom: boolean }) {
        if (zoneParam.zoom) {
            this.emap.flyToLayer({ name: zoneParam.name });
            return;
        }
        if (zoneParam.check) {
            this.emap.showLayer(zoneParam.name);
            return;
        }
        this.emap.hideLayer(zoneParam.name);
    }

    onEventBus() {
        this.$bus.$on("xk-no-fly-area-check", this.onZoneMapHandle, this);
    }

    created() {
        this.onEventBus();
    }

    async mounted() {
        await this.getAreaData();
        for (const key in this.areaGeoJson) {
            this.drawZoneArea(key as ZoneKey);
        }
    }

    beforeDestroy() {
        this.$bus.$off("xk-no-fly-area-check", this.onZoneMapHandle, this);
        this.emap.clearLayer(this.layerName);
    }
}
