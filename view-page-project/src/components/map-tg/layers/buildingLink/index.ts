import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isBoolean, mergeWith } from "lodash-es";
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
class BuildingLinkTG extends Vue {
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
    onCardData(nv: any, ov: any) {}

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    clickCb(evt: any) {
        const { id } = evt || {};

        let jsonData = {
            modelType: "model"
        };
        this.emap.uniCall("getModelsByType", jsonData, (result: any) => {
            console.log(result);
            const features = result.data.filter((element: any) => {
                return element.id == id;
            });
            if (!features?.length) return;
            const feature = features[0];
            const info: any = {
                id,
                x: feature.coord[0],
                y: feature.coord[1],
                z: feature.coordZ ?? 0, //当feature.properties没有包含z时，从它处再获取一次
                modelType: "model",
                closeCb: () => {
                    //关闭信息框后清除选中效果
                    this.clearSelectedStyle();
                },
                ...feature
            };
            this.showInfoWindow(info);
        });
    }

    showInfoWindow(info: any) {
        const infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
    }

    getModelInfoByModelId(modelId: any) {}

    clear() {
        this.clearInfoWindow();
        this.clearLayer();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }
    clearSelectedStyle() {
        this.emap.uniCall("clearModelSelected", {}, (result: any) => {
            console.log(result);
        });
    }

    clearLayer() {
        //取消模型单选
        this.emap.uniCall("endPickModel", {}, (result: any) => {
            console.log(result);
        });
        //取消模型点击监听
        this.emap.uniCall(
            "removeEventListener",
            {
                eventName: "onModelClick",
                callback: function(event: any) {
                    console.log(event);
                }
            },
            (result: any) => {
                console.log(result);
            }
        );
    }

    clearInfoWindow() {
        this.showInfoWindow({});
    }

    paramInteraction: any = {};
    // 激活房屋点击
    enableLayerClick() {
        console.log("激活房屋点击");
        let { zoom } = cloneDeep(this.options);
        if (zoom) {
            //聚焦模型
            this.emap.uniCall("focusModelByType", { modelType: "model" }, (result: any) => {
                console.log(result);
            });
        }

        //开启模型单选
        let jsonData = {
            modelType: "model",
            //modelId:"",
            type: "click",
            allowMultiple: false,
            isShowDecorator: true,
            includeIds: [],
            excludeIds: []
        };
        this.emap.uniCall("pickModel", jsonData, (result: any) => {
            console.log(result);
        });

        //开启模型点击监听
        this.emap.uniCall(
            "addEventListener",
            {
                eventName: "onModelClick",
                callback: this.clickCb
            },
            (result: any) => {
                console.log(result);
            }
        );
    }

    // 取消房屋点击
    disableLayerClick() {
        this.clearLayer();
        console.log("取消房屋点击");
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

    //相当于被动点击，以人找房
    buildingLink(active: any) {
        const that = this;
        const { keyField, keyValue, x, y, z } = active;

        let jsonData = {
            id: keyValue,
            //layerId: 'layerId',//模型所属的图层 Id，Id 可以通过 getModelsByType 接口获得。
            modelType: "model",
            pitch: 30,
            heading: 0,
            distance: 100
        };
        this.emap.uniCall("focusModel", jsonData, (result: any) => {
            const info: any = {
                id: keyValue,
                x: x,
                y: y,
                z: z ?? 0, //当feature.properties没有包含z时，从它处再获取一次
                modelType: "model",
                closeCb: () => {
                    //关闭信息框后清除选中效果
                    this.clearSelectedStyle();
                }
            };

            this.showInfoWindow(info);
            console.log(result);
        });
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

BuildingLinkTG.staticData = data;
BuildingLinkTG.staticConfig = settings;
BuildingLinkTG.staticInteraction = interaction;
BuildingLinkTG.getConfigs = getConfigs;

export default BuildingLinkTG;
