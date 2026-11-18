import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, throttle, mergeWith, isArray } from "lodash-es";
import { getInteraction, getmappingPara, getPicUrl, getstringifyPara, getRgbaPointOne } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
class ModelAmap extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap: any;
    @Prop() sort!: any;

    loadData: any = []; //加载的点位数据
    infoWindowIds: any[] = [];

    get layerName() {
        return `wukong-amap-${this.id}`;
    }

    get layerConfig() {
        return this.config && getConfigs(this.config);
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        this.showMultiObjectCurrentPosition();
    }

    async showMultiObjectCurrentPosition() {
        let zIndex = 10;
        if (typeof this.sort == "number") {
            zIndex = this.sort || 10;
        }
        const params = {
            data: this.cardData,
            layerName: this.layerName,
            commonSettings: {
                ...this.layerConfig.commonSettings,
                zIndex
            },
            modelSetting: this.layerConfig.modelSetting
        };
        this.emap.addModel(params);
        this.init = true;
    }

    removeLayer() {
        this.emap.removeLayer(this.layerName);
    }

    paramInteraction: any = {};
    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.clearDataTimer();
        if (this.init && !this.needReload()) {
            // 如果是静态数据，且不在创建视图，显示图层即可
            this.emap.hideLayer(this.layerName);
        } else {
            this.emap.removeLayer(this.layerName);
        }
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer(); // 菜单控制逻辑
    }

    //元素聚焦
    layerFocus() {
        if (!this.isShow) {
            return;
        }
        const activeId = this.paramInteraction?.id;
        if (!activeId) {
            console.warn("缺失必要参数：id");
            return;
        }
        const field = this.layerConfig.developer?.keyIdFiled || "id";
        for (const e of this.cardData) {
            const item = <any>e;
            if (item[field] === activeId) {
                this.emap.setZoomAndCenter({ x: item.x, y: item.y });
                break;
            }
        }
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        if (!this.isShow) return;
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerShow() {
        // 交互图层直接“重新加载”
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerHide() {
        this.isShow = false;
        this.init = false;
        this.hideActiveLayer();
    }

    // 显隐切换
    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;

                    if (typeof active === "boolean") {
                        //菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    }
                },
                this
            );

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
        }
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.removeLayer();
        this.clearDataTimer();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

ModelAmap.staticData = data;
ModelAmap.staticConfig = settings;
ModelAmap.getConfigs = getConfigs;

export default ModelAmap;
