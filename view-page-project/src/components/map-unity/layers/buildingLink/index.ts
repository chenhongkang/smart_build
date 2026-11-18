import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isBoolean, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getDynamicData, getStaticData, getInteraction, getmappingPara, compareLowerCase } from "@/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class BuildingLink extends Vue {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) data!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) id!: any;
    @Prop() emap!: any;
    @Prop() pageLayerRequest!: boolean;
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
        let layerUsageID = this.options?.options?.layerID;
        if (!layerUsageID) {
            this.$message.warn("请选择图层用途！", 1);
        }
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    clickCb(evt: any) {
        const { buildingID, feature, longitude, latitude, altitude } = evt?.mousePosition3D || {};
        const info: any = {
            buildingID,
            x: longitude,
            y: latitude,
            closeCb: () => {
                this.emap.clearLayer(this.layerName);
            },
            ...feature.properties
        };
        if (!Object.prototype.hasOwnProperty.call(info, "z")) {
            // 当feature.properties没有包含z时，从它处再获取一次
            info.z = altitude ?? 0;
        }
        const infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
    }

    clear() {
        this.clearInfoWindow();
        this.emap.clearLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    clearInfoWindow() {
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
    }

    paramInteraction: any = {};
    // 激活房屋点击
    enableLayerClick() {
        console.log("激活房屋点击");
        let { type, clear, zoom, layerName, options } = cloneDeep(this.options);

        this.emap.humanBuildingLink(type, clear, zoom, layerName, options, this.clickCb);
    }
    // 取消房屋点击
    disableLayerClick() {
        console.log("取消房屋点击");
        this.emap.stopIdentify();
        this.emap.clearLayer(this.layerName); // 清除高亮效果
    }
    //hth1 用过图层菜单触发的图层控制函数
    layerControl(active: boolean) {
        if (active) {
            this.enableLayerClick();
        } else {
            this.clearInfoWindow();
            this.disableLayerClick();
        }
    }

    // hth 相当于被动点击，以人找房
    buildingLink(active: any) {
        const that = this;
        const { keyField, keyValue } = active;
        const { usageId, clear, zoom, layerName, options } = cloneDeep(this.options);

        // 房屋高亮后，如果有的话，还需要触发交互弹窗，主要逻辑在回调函数内执行
        const callback = function(e: any) {
            if (Array.isArray(e) && e.length > 0) {
                const { buildID, x, y } = e[0];
                const info: any = {
                    buildingID: buildID,
                    x,
                    y,
                    closeCb: () => {
                        that.emap.clearLayer(that.layerName);
                    },
                    ...e[0]
                };
                const infoWindowList = that.getInfoWindowList(info);
                forEach(infoWindowList, (item: any) => that.$bus.$emit(item.id, getmappingPara(info, item), that.infoWindowData));
            }
        };

        this.emap?.buildingLink?.(usageId, layerName, keyField, keyValue, clear, zoom, options, callback);
    }

    layerInteration(active: any) {
        let parm = (this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        }));
        if (parm.keyField && parm.keyValue) {
            this.buildingLink(parm);
        } else {
            this.filterString = parm?.filterString ?? "";
            this.getData(this.data, parm);
        }
    }
    // hth 兼容旧版组件，替代触发layerInteration
    layerFocus(active: any) {
        this.layerInteration(active);
    }

    layerShow() {
        this.enableLayerClick();
    }
    layerHide() {
        // 清除图层 但是不取消点击，只有菜单交互才能取消点击
        this.emap.clearLayer(this.layerName);
        this.clearInfoWindow();
    }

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

BuildingLink.staticData = data;
BuildingLink.staticConfig = settings;
BuildingLink.staticInteraction = interaction;
BuildingLink.getConfigs = getConfigs;

export default BuildingLink;
