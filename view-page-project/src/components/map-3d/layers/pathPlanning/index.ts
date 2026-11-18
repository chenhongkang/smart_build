import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isEqual, mergeWith, isBoolean, isArray } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
interface LineData {
    geometry: {
        coordinates: number[][];
        type: string;
    };
    properties: {
        [propName: string]: any;
    };
}
interface PointData {
    x: number;
    y: number;
    id: number;
    symbolUrl: string;
    textValue?: string;
}

interface LineClickData {
    position: {
        latitude: number;
        longitude: number;
    };
    properties: any;
}
interface ResultData {
    lineData?: LineData[];
    pointData?: any;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class PathPlanning extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    layerName?: string = undefined;
    createMode: boolean = this.$route.name !== "view";
    gisServerURL: string = "";
    lineLayerName?: string = undefined;
    pointLayerName?: string = undefined;

    constructor() {
        super();
        this.layerName = `wukong-${this.id}`;
        this.lineLayerName = `${this.layerName}-line`;
        this.pointLayerName = `${this.layerName}-point`;
    }
    created() {
        this.onEventBus();
        this.emap.getMapConfig("serverURL", (key: string, data: any) => {
            this.gisServerURL = data;
        });
    }

    beforeDestroy() {
        this.clearLayer();
    }

    getDataDefault() {
        if (this.isShow) {
            this.getData(this.data);
        } else {
            this.hideActiveLayer();
        }
    }

    // 和config一起发生改变
    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.createMode && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData() {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        // 清除图层
        this.clearLayer();
        this.renderLine();
    }

    clearLayer() {
        this.emap.clearLayer(this.lineLayerName);
        this.emap.clearLayer(this.pointLayerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    async getPathData(developer: any): Promise<ResultData> {
        const { startPoint, endPoint, pathType, primitiveSetting } = developer;
        const heightOffset = primitiveSetting?.heightOffset || 6;
        if (isNaN(Number(startPoint.lon)) || isNaN(Number(startPoint.lat)) || isNaN(Number(endPoint.lat)) || isNaN(Number(endPoint.lon))) {
            return {};
        }
        const requestURL = `${this.gisServerURL}/home/gis/map/baidudirectionlite/getBaiduDirectionLite`;
        const result: any = await this.service.get(requestURL, {
            params: {
                originPointX: startPoint.lon,
                originPointY: startPoint.lat,
                endPointX: endPoint.lon,
                endPointY: endPoint.lat,
                travelModel: pathType,
                inConvertType: "84ll2bdll",
                outConvertType: "bdll284ll"
            }
        });

        if (!result || result.hasError || result.totalCount !== 1) {
            console.log(`路径规划查询错误,异常信息`);
            return {};
        } else {
            const resultData = result.result[0];
            const { start_location, end_location, standard } = resultData;
            const startPointSymbolName = "pathStartPoint.png";
            const endPointSymbolName = "pathEndPoint.png";

            const lineData = {
                geometry: {
                    type: "LineString",
                    coordinates: []
                },
                properties: {}
            } as LineData;
            const pointData: PointData[] = [];

            // 格式化线数据
            let tmpPointsArr;
            let tmpPoint;
            for (let el of standard) {
                tmpPointsArr = el.path.split(";");
                for (let point of tmpPointsArr) {
                    tmpPoint = point.split(",");
                    lineData.geometry.coordinates.push(Array.from(tmpPoint, x => Number(x)));
                }
            }

            // 格式化点数据
            const stPoint = {
                x: Number(start_location.lng),
                y: Number(start_location.lat),
                z: heightOffset,
                id: 1,
                symbolUrl: `${this.gisServerURL}/symbol/${startPointSymbolName}`,
                textValue: "起点"
            };
            pointData.push(stPoint);
            const endPoint = {
                x: Number(end_location.lng),
                y: Number(end_location.lat),
                z: heightOffset,
                id: 2,
                symbolUrl: `${this.gisServerURL}/symbol/${endPointSymbolName}`,
                textValue: "终点"
            };
            pointData.push(endPoint);

            return {
                lineData: [lineData],
                pointData
            };
        }
    }

    async renderLine(): Promise<void> {
        // 再次执行
        const { lineOpt, pointOpt, developer } = this.dealOptions();
        // const data = cloneDeep(this.cardData);
        const data = await this.getPathData(developer);
        if (!data.lineData || !data.pointData) {
            return;
        }
        this.emap.lineOperation(lineOpt, data.lineData);

        this.emap.drawPoints(pointOpt.layerName, data.pointData, pointOpt);
        this.init = true;
    }

    isStaticData() {
        return isEqual(this.cardData, this.data.cardData);
    }

    dealOptions() {
        const { lineOpt, pointOpt, developer } = cloneDeep(getConfigs(this.config));
        lineOpt.layerName = this.lineLayerName;
        pointOpt.layerName = this.pointLayerName;

        // 考虑交互参数进去，通过交互可以设定起点终点等
        const para = this.paramInteraction;
        if (para) {
            for (let k in para) {
                if (Object.hasOwnProperty.call(para, k) && para[k]) {
                    developer[k] = para[k];
                }
            }
        }
        // 回调事件
        return { lineOpt, pointOpt, developer };
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clickCb(featureInfo: LineClickData) {
        const { position, properties } = featureInfo;
        const point = {
            x: position.longitude,
            y: position.latitude,
            ...properties
        };
        const popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        const infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        const componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        const layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    clearOther() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    flyLayer() {
        if (!this.isShow) {
            this.layerControl(true);
        }
        this.emap.flyToLayer({
            name: this.lineLayerName
        });
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer([this.lineLayerName, this.pointLayerName]);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.emap.clearLayer([this.lineLayerName, this.pointLayerName]) : this.emap.hideLayer([this.lineLayerName, this.pointLayerName]);
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //元素聚焦
    layerFocus() {
        this.flyLayer();
    }
    layerReset() {}
    layerShow() {}
    layerHide() {}
    //图层请求数据
    layerRequest() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    //图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (this.init) {
            //防止图层未加载的情况定位
            this.flyLayer();
        }
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
                    else this.layerInteration(active); //兼容旧版交互
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.onInterationBus(info, other, item);
                },
                this
            );
        });
    }

    onInterationBus(info: any, other: any, item: any) {
        if (!isArray(info)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: info }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
            // 兼容旧版图层交互
            if (!(<any>this)[item.layerDownstreamAction]) this.layerControl(!this.isShow);
        }
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

PathPlanning.staticData = data;
PathPlanning.staticConfig = settings;
// PathPlanning.staticInteraction = interaction; // 暂不支持交互临时屏蔽
PathPlanning.getConfigs = getConfigs;

export default PathPlanning;
