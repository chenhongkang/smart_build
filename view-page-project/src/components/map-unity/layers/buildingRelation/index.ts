import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isBoolean, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getDynamicData, getStaticData, getInteraction, getmappingPara, compareLowerCase } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class BuildingRelation extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;
    cardData = [];
    responseData: Array<any> = [];

    init: boolean = false;
    filterString: string = "";
    isShow: boolean = false; //当前图层是否已经显示

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer?.code;
    }

    get keyFieldName() {
        return this.config && getConfigs(this.config)?.keyFieldName;
    }

    get styleConditionField() {
        return this.config && getConfigs(this.config)?.styleConditionField;
    }

    get style() {
        return this.config && getConfigs(this.config)?.style;
    }

    get layerName() {
        return `wukong-Grid-${this.id}`;
    }

    get options() {
        return { layerName: this.layerName, ...getConfigs(this.config) };
    }

    async getCardData(cdata: any, para?: any) {
        getDynamicData({
            that: this,
            data: cdata,
            para,
            cb: (resData: any, responseData: any) => {
                this.cardData = resData;
                this.responseData = responseData;
            }
        });
    }

    getData(nv: any, para?: any) {
        if (compareLowerCase(nv?.type, "StaticData")) {
            setTimeout(() => (this.cardData = getStaticData(nv)), 0);
        }
        if (compareLowerCase(nv?.type, "DynamicData")) {
            this.getCardData(nv, para);
        }
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        this.buildingRelation(true);
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    buildingRelation(active: any) {
        let { styleList } = this.style;
        if (!styleList || styleList.length == 0 || !styleList[0].list) return;

        let colorMap: any = [];
        styleList[0].list.forEach((item: any) => {
            colorMap.push({
                color: item.color,
                refName: item.refName
            });
        });
        if (active) {
            const data = cloneDeep(this.cardData);
            this.emap?.buildingRelationInit(data, colorMap, this.keyFieldName, this.styleConditionField, false);
        } else {
            this.buildingRelationEnable(false);
        }
    }

    buildingRelationEnable(enable: boolean) {
        this.emap?.buildingRelationEnable(enable);
    }

    clear() {
        this.clearInfoWindow();
        this.buildingRelationEnable(false);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    clearInfoWindow() {
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.buildingRelationEnable(true);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearInfoWindow();
        this.buildingRelationEnable(false);
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerInteration(active: any) {}
    // hth 兼容旧版组件，替代触发layerInteration
    layerFocus(active: any) {
        this.layerInteration(active);
    }

    layerShow() {}
    layerHide() {}

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any) => {
                    if (isBoolean(active)) this.layerControl(active);
                    else this.layerInteration(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    if (other && item.layerDownstreamAction !== "layerFocus") {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                    }
                },
                this
            );
        });
    }

    created() {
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

BuildingRelation.staticData = data;
BuildingRelation.staticConfig = settings;
BuildingRelation.staticInteraction = interaction;
BuildingRelation.getConfigs = getConfigs;

export default BuildingRelation;
