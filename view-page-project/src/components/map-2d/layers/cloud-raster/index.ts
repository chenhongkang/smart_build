import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { isEmpty, cloneDeep, forEach, isArray, mergeWith, debounce, filter } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import { getStaticData, getPicUrl, getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { List } from "ant-design-vue";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class CloudRaster2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    paramInteraction: any = {};

    //只传参不请求
    showIsRequest: any;
    maxValue: number = 0;
    minValue: number = 0;
    extent: { xmin: number; ymin: number; xmax: number; ymax: number } = {
        xmin: -1,
        ymin: -1,
        xmax: -1,
        ymax: -1
    };

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get cloudRasterOpt() {
        return this.config && getConfigs(this.config)?.cloudRasterOpt;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (this.init && !this.isShow && this.isViewMode) {
            this.loadDataState(false);
            return;
        }
        this.showCloudRaster();
    }

    lerp(start: number, end: number, t: number) {
        return start + (end - start) * t;
    }

    interpolateColor(color1: any, color2: any, factor: number) {
        const rgba1 = color1.rgba.match(/[\d.]+/g).map(Number);
        const rgba2 = color2.rgba.match(/[\d.]+/g).map(Number);

        const r = Math.round(this.lerp(rgba1[0], rgba2[0], factor));
        const g = Math.round(this.lerp(rgba1[1], rgba2[1], factor));
        const b = Math.round(this.lerp(rgba1[2], rgba2[2], factor));
        const a = this.lerp(rgba1[3], rgba2[3], factor);

        return `rgba(${r},${g},${b},${a})`;
    }

    getColor(value: number, colorPoints: { percent: number; rgba: unknown }[], disparity: number) {
        const valuePercent = (value - this.minValue) / disparity; // 计算百分比
        let lower = null;
        // 查找最近的颜色点
        let upper = colorPoints.find(item => {
            if (item.percent >= valuePercent) {
                return true;
            }
            lower = item;
            return false;
        });

        if (!lower) {
            // 如果没有找到下限，则使用第一个颜色点
            lower = colorPoints[0];
        }

        if (!upper) {
            // 如果没有找到上限，则使用最后一个颜色点
            upper = colorPoints[colorPoints.length - 1];
        }

        // 如果正好是某个颜色点的百分比，直接返回该颜色
        if (lower.percent === valuePercent) {
            return lower.rgba;
        }

        if (lower.percent === upper.percent) {
            return lower.rgba;
        }

        // 计算插值因子
        const factor = (valuePercent - lower.percent) / (upper.percent - lower.percent);
        // 插值颜色
        return this.interpolateColor(lower, upper, factor);
    }

    Windy(params: { canvas: any; data: any }) {
        const self = this;
        const start = function() {
            let ctx = params.canvas.getContext("2d");
            const data = params.data;
            const dx = 20;
            const dy = 20;

            let minX = 0;
            let minY = 0;
            let maxX = data.nx;
            let maxY = data.ny;
            let nx = data.nx;
            let ny = data.ny;

            if (self.common?.reSizeImage) {
                const reSizeData = self.reCalSize(data);
                minX = reSizeData.minX;
                minY = reSizeData.minY;
                maxX = reSizeData.maxX;
                maxY = reSizeData.maxY;
                nx = reSizeData.nx;
                ny = reSizeData.ny;
            }

            params.canvas.width = self.common?.interpolation ? (nx * 2 - 1) * dx : nx * dx;
            params.canvas.height = self.common?.interpolation ? (ny * 2 - 1) * dy : ny * dy;

            const data5 = data.dataValue;
            let startX = 0;
            let startY = 0;
            let index = 0;
            const colorPoints = self.cloudRasterOpt?.gradient || [{ percent: 0, rgba: "rgba(0,0,0,1)" }];
            const disparity = self.maxValue - self.minValue; // 最大最小值的差
            for (let i = minY; i < maxY; i++) {
                for (let j = minX; j < maxX; j++) {
                    if (data5.length <= index) {
                        console.log("超出范围");
                        return;
                    }
                    if (j === minX) {
                        const tempY = i - 1 >= 0 ? i - 1 : 0;
                        index = tempY * data.nx + minX;
                    }
                    const value = data5[index];

                    if (self.common?.interpolation) {
                        // 1、先复制原像元值
                        startX = dx * (j - minX) * 2;
                        startY = dy * (i - minY) * 2;
                        ctx.fillStyle = self.getColor(value, colorPoints, disparity);

                        ctx.fillRect(startX, startY, dx, dy);

                        // 2、然后进行插值
                        // 2.1 横向插值
                        if (j < maxX - 1) {
                            const newValue = value + (data5[index + 1] - value) * 0.5;
                            startX = dx * ((j - minX) * 2 + 1);
                            startY = dy * (i - minY) * 2;
                            ctx.fillStyle = self.getColor(newValue, colorPoints, disparity);

                            ctx.fillRect(startX, startY, dx, dy);
                        }
                        // 2.2纵向插值
                        if (i < maxY - 1) {
                            const newValue = value + (data5[index + data.nx] - value) * 0.5;
                            startX = dx * (j - minX) * 2;
                            startY = dy * ((i - minY) * 2 + 1);
                            ctx.fillStyle = self.getColor(newValue, colorPoints, disparity);

                            ctx.fillRect(startX, startY, dx, dy);
                        }
                        // 2.3斜向插值
                        if (j < maxX - 1 && i < maxY - 1) {
                            const newValue = (value + data5[index + 1] + data5[index + data.nx] + data5[index + data.nx + 1]) / 4;
                            startX = dx * ((j - minX) * 2 + 1);
                            startY = dy * ((i - minY) * 2 + 1);
                            ctx.fillStyle = self.getColor(newValue, colorPoints, disparity);

                            ctx.fillRect(startX, startY, dx, dy);
                        }
                    } else {
                        startX = dx * (j - minX);
                        startY = dy * (i - minY);
                        ctx.fillStyle = self.getColor(value, colorPoints, disparity);

                        ctx.fillRect(startX, startY, dx, dy);
                    }
                    index++;
                }
            }
        };
        let windy = {
            params: params,
            start: start
        };

        return windy;
    }

    reCalSize(data: any) {
        let startClipLon = data.startLon;
        let startClipLat = data.startLat;
        let endClipLon = data.endLon;
        let endClipLat = data.endLat;

        // 左上角坐标
        if (this.common?.startClipLon && this.common?.startClipLon > data.startLon) {
            this.extent.xmin = startClipLon = this.common?.startClipLon;
        }
        if (this.common?.startClipLat && this.common?.startClipLat < data.startLat) {
            this.extent.ymax = startClipLat = this.common?.startClipLat;
        }

        // 右下角坐标
        if (this.common?.endClipLon && this.common?.endClipLon < data.endLon) {
            this.extent.xmax = endClipLon = this.common?.endClipLon;
        }
        if (this.common?.endClipLat && this.common?.endClipLat > data.endLat) {
            this.extent.ymin = endClipLat = this.common?.endClipLat;
        }

        // 此处的xy并未经纬度的xy，而是读取数据绘制图片时横纵坐标。因此，x越小越靠近图片左侧，y越小越靠近图片上侧
        const minX = Math.floor((data.nx * (startClipLon - data.startLon)) / (data.endLon - data.startLon));
        const maxX = Math.ceil((data.nx * (endClipLon - data.startLon)) / (data.endLon - data.startLon));
        const minY = Math.floor((data.ny * (data.startLat - startClipLat)) / (data.startLat - data.endLat));
        const maxY = Math.ceil((data.ny * (data.startLat - endClipLat)) / (data.startLat - data.endLat));
        return { minX, maxX, minY, maxY, nx: maxX - minX, ny: maxY - minY };
    }

    dealData(option: any) {
        let min = Number(option.minValue || 0);
        let max = Number(option.maxValue || 0);
        const getMinMaxType = option.getMinMaxType;
        const data: any = cloneDeep(this.cardData);
        if (getMinMaxType === "auto") {
            // 自动计算最大最小值
            min = data.dataValue[0] || 0;
            max = data.dataValue[0] || 0;
            data.dataValue.forEach((value: number) => {
                if (value > max) {
                    max = value;
                } else if (value < min) {
                    min = value;
                }
            });
        } else {
            // 根据配置的最大最小值处理数据
            data.dataValue.forEach((value: number, index: any, array: any) => {
                if (value > max) {
                    array[index] = max;
                } else if (value < min) {
                    array[index] = min;
                }
                return value;
            });
        }
        this.maxValue = max;
        this.minValue = min;
        return data;
    }

    showCloudRaster() {
        this.emap.removeOverlayImageLayer(this.layerName);
        if (!this.id) return;
        if (isEmpty(this.cardData)) return;

        const option = {
            ...this.common
        };
        const canvas = document.createElement("canvas");
        const data = this.dealData(option);

        this.extent = {
            xmin: data.startLon,
            ymin: data.endLat,
            xmax: data.endLon,
            ymax: data.startLat
        };
        // 初始化 Windy 对象并开始绘制
        const windy = this.Windy({
            canvas: canvas,
            data: data
        });
        windy.start();
        const img = new Image();
        img.src = canvas.toDataURL("image/png");
        this.emap.addOverlayImage(img, this.extent, canvas.width, canvas.height, this.layerName);
        this.init = true;
    }

    emitInteractionList(eventName: string, data?: any) {
        const popupList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === eventName, it, data));
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(data, item), getstringifyPara(data, item)));
        const componentList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === eventName, it, data));
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
        const layerList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === eventName, it, data));
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
    }

    clear() {
        this.emap.removeOverlayImageLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.showCloudRaster();
            }
        } else this.getData(this.data, this.paramInteraction);
    }

    hideActiveLayer() {
        this.clearDataTimer();
        this.emap.removeOverlayImageLayer(this.layerName);
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //图层请求数据
    layerRequest() {
        const { awaken } = this.common;
        //组件配置面板控制的被动唤醒
        const awakenControl = typeof awaken !== undefined && awaken === "close" && !this.isShow;
        //兼容上游组件控制被动唤醒的情况
        if (this.showIsRequest) {
            this.isShow && this.getData(this.data, this.paramInteraction);
        } else if (!awakenControl) {
            this.isShow = true; // 被动唤醒需显示图层
            this.getData(this.data, this.paramInteraction);
        }
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data);
    }

    layerHide() {
        this.isShow = false;
        this.init = false;
        this.emap.removeOverlayImageLayer(this.layerName);
        this.clearDataTimer();
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }
    //数据传递
    layerParam(upstreamData: Array<any>) {
        this.getCardDataStatic(this.data, upstreamData);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    this.layerControl(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    this.showIsRequest = item?.layerExtendsSetings?.showIsRequest;
                    this.onInterationBus(idata, other, item);
                },
                this
            );
        });
    }

    onInterationBus(idata: any, other: any, item: any) {
        if (!isArray(idata)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: idata }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
        }
    }

    created() {
        this.layerLoadingEnable = this.common?.layerLoadingEnable || false;
        this.layerLoadTag = "cloudRaster";
        this.onEventBus();
    }

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

CloudRaster2d.staticData = {};
CloudRaster2d.staticConfig = {};
CloudRaster2d.staticInteraction = {};
CloudRaster2d.getConfigs = getConfigs;

export default CloudRaster2d;
