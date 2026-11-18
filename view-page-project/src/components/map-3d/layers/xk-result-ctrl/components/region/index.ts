import { Vue, Component, Prop, Emit } from "vue-property-decorator";
import Service from "../xk-services";

const WithRender = require("./index.html");
const componentOpts = {};

interface ArcPolygon {
    attributes: { [k: string]: string | number };
    geometry: {
        type: string;
        rings: any;
    };
}

interface MeshClickInfo {
    properties: { code: number; index: number; num: number; id: string };
    position: { x: number; y: number }[];
}

@WithRender
@Component(componentOpts)
export class RegionLayer extends Vue {
    @Prop() emap!: any;

    layerName = "xk-region-c-layer";
    radiusUnit = 37;
    colorBar: { [k: number]: string } = {
        0: "rgba(255, 255, 255,0.4)",
        1: "rgba(55, 170, 253,0.4)",
        2: "rgba(242, 242, 119,0.4)",
        3: "rgba(255, 162, 72,0.4)",
        4: "rgba(249, 91, 91,0.4)"
    };

    @Emit("click")
    gridClick(info: any) {
        return { ...info };
    }

    drawMeshArea(data: ArcPolygon[], min: number, max: number) {
        this.emap.clearLayer(this.layerName);
        const separationColor = this.colorBar;
        const interval = this.calColorBar(min, max);
        data.forEach((item, index) => {
            const num = <number>item.attributes.num;
            let colorIndex = 0;
            if (interval > 0) {
                colorIndex = Math.ceil(num / interval);
            }
            if (colorIndex > 4) {
                colorIndex = 4;
            }
            item.attributes.color = colorIndex;
            item.attributes.id = "mesh-area-" + index;
        });
        const params = {
            layerName: this.layerName,
            useSeparation: true,
            commonSetting: {
                zoom: true,
                clear: true,
                pitch: -86,
                duration: 2 // zoom过程的时长
            },
            separationField: "color",
            separationColor,
            appearanceSetting: {
                surface: true, // 是否显示区域面
                extrudedHeight: 5, // 面厚度
                height: -10, // 区域面高度
                outline: true, // 是否显示区域外边框
                outlineHeight: 5,
                outlineWidth: 2,
                stroke: "rgba(0,255,249,0.6)"
            },
            labelSetting: {
                showLabel: true,
                font: "14px",
                labelColorString: "rgba(0,255,249,0.8)",
                labelScale: 1,
                stroke: false,
                strokeWidth: 0,
                strokeColorString: "rgba(0,255,249,0.8)",
                labelFieldName: "num"
            },
            keyFieldName: "num",
            eventSetting: {
                activeColorChange: true, // 点击或者hover事件对应的polygon是否变色
                activeColorString: "rgba(0, 204, 0, 0.6)", // 激活颜色，activeColorChange为true时使用的颜色
                activeOutlineColorString: "rgba(0, 204, 0, 0.6)", // 激活后边界线颜色
                heightDynamicEffect: true, // 点击或者hover事件对应的polygon是否高度变化
                activeLabelChange: false,
                showLabel: false, // 点击后是否显示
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

    calColorBar = (min: number, max: number) => {
        const colorBar = this.colorBar;
        const stemp = max - min;
        let divier = 4;
        if (stemp < 100) {
            divier = 3;
        }
        if (stemp < 20) {
            divier = 2;
        }
        let interval = 0;
        const barCache: { min: number; max: number; label: string; color: string }[] = [];
        interval = Math.floor(stemp / divier);
        barCache.push({
            min: 0,
            max: 0,
            label: "无照片",
            color: colorBar[0]
        });
        if (interval <= 0) {
            return interval;
        }
        for (let i = 1; i <= divier; i++) {
            const start = (i - 1) * interval + 1;
            const end = i * interval;
            const text = i === divier ? `照片数量>=${start}` : `${start}=<照片数量<${end}`;
            barCache.push({
                min: start,
                max: end,
                label: text,
                color: colorBar[i]
            });
        }
        return interval;
    };

    // 获取网格数据
    async getGridData() {
        const radiusUnit = this.radiusUnit;
        const result = <any>await Service.getGridStat(radiusUnit);
        if (result.hasError) {
            console.warn("获取网格数据失败");
            return;
        }
        const data = <{ code: number; num: number }[]>result.result || [];
        const dataCahce: ArcPolygon[] = [];
        let minNum = 0;
        let maxNum = 0;
        let numZise = 0;
        let init = false;
        data.forEach(item => {
            const { code, num } = item;
            if (!code) {
                return;
            }

            const coor = this.decodeBboxInt(code, radiusUnit);
            const miny = coor[0];
            const minx = coor[1];
            const maxy = coor[2];
            const maxx = coor[3];
            if (minx < 10) {
                return;
            }
            const rings = [
                [
                    [minx, miny],
                    [maxx, miny],
                    [maxx, maxy],
                    [minx, maxy],
                    [minx, miny]
                ]
            ];
            if (!init) {
                minNum = num;
                maxNum = num;
                init = true;
            } else {
                minNum = Math.min(minNum, num);
                maxNum = Math.max(maxNum, num);
            }
            numZise += num;
            const feature = {
                attributes: item,
                geometry: {
                    type: "polygon",
                    rings
                }
            };
            dataCahce.push(feature);
        });
        if (data.length > 4) {
            const average = Math.floor(numZise / data.length);
            const maxMultiple = maxNum / average;
            if (maxMultiple > 10) {
                maxNum = Math.floor(average * 10);
            }
            const minMultiple = average / minNum;
            if (minMultiple > 10) {
                minNum = Math.floor(average / 10);
            }
        }
        this.drawMeshArea(dataCahce, minNum, maxNum);
    }

    getBit(bits: number, position: number) {
        return (bits / Math.pow(2, position)) & 0x01;
    }

    decodeBboxInt(hashInt: number, bitDepth: number) {
        bitDepth = bitDepth || 52;
        let maxLat = 90;
        let minLat = -90;
        let maxLon = 180;
        let minLon = -180;
        let latBit = 0;
        let lonBit = 0;
        let isEventBit = true;
        for (let i = bitDepth - 1; i >= 0; i--) {
            if (isEventBit) {
                lonBit = this.getBit(hashInt, i);
                if (lonBit === 0) {
                    maxLon = (maxLon + minLon) / 2;
                } else {
                    minLon = (maxLon + minLon) / 2;
                }
            } else {
                latBit = this.getBit(hashInt, i);
                if (latBit === 0) {
                    maxLat = (maxLat + minLat) / 2;
                } else {
                    minLat = (maxLat + minLat) / 2;
                }
            }
            isEventBit = !isEventBit;
        }
        return [minLat, minLon, maxLat, maxLon];
    }

    clickCallBack(e: MeshClickInfo) {
        const { properties } = e;
        const { code } = properties;
        this.gridClick({ code, radiusUnit: this.radiusUnit });
    }

    mounted() {
        this.getGridData();
    }

    beforeDestroy() {
        this.emap.clearLayer(this.layerName);
    }
}
