import { Vue, Component, Watch, Prop, Emit } from "vue-property-decorator";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { isDynamicData, isLayerSwitchOnly } from "@/common/utils/mapFunction";
import { getDynamicData, getStaticData } from "@/common/utils/function";

interface LayerState {
    id: string;
    state: boolean;
    type: "LAYER" | "SUBLAYER";
}
/**
 * 图层的一些公用属性和逻辑
 */
@Component
export default class MapLayerBase extends Vue {
    /**
     * 组件配置
     */
    @Prop({ default: () => ({}) }) data!: any;
    /**
     * 是否page请求
     */
    @Prop() pageLayerRequest!: boolean;
    @Prop() id!: string;
    isSubLayer = false; // 是否是点子图层模式
    /**
     * 组件数据
     */
    cardData: any = [];
    /**
     * 数据面板的响应数据
     */
    responseData: Array<any> = [];

    /**
     * 图层是否已经初始化完成
     */
    init: boolean = false;
    /**
     * 图层显示状态
     */
    isShow: boolean = false;
    /**
     * 图层数据来源
     */
    isDynamicData = false;
    /**
     * 图层控制菜单切换显示隐藏的逻辑
     */
    switchLogic: InteractWithLayerOptions["switchLogic"] = "reload";
    interactionNeedReload: boolean = true;

    isViewMode: boolean = this.$route.name === "view";
    resetEventId: string | null = null; // 执行重置的事件id
    layerLoadingEnable: boolean = false; // 是否展示加载状态
    dataLoadCount: number = 0; // 数据请求次数，主要用于子图层使用
    layerLoadTag: string = "";
    /**
     * 获取组件动态数据
     * @param cdata 组件配置
     * @param para 参数
     */
    async getCardData(cdata: any, para?: any) {
        this.loadDataState(true);
        getDynamicData({
            that: this,
            data: cdata,
            para,
            cb: (resData: any, responseData: any) => {
                this.init = true;
                this.cardData = resData;
                this.responseData = responseData;
                if (this.layerLoadTag !== "heatMap") {
                    // 热力在关闭加载状态逻辑不再该处
                    this.loadDataState(false);
                }
            }
        });
    }
    /**
     * 通用获取组件数据方法
     * @param nv 组件data
     * @param para 参数
     */
    commonGetData(nv: any, para?: any) {
        if (this.isDynamicData) {
            this.getCardData(nv, para);
        } else {
            // 静态数据随data变化，不管图层控制菜单，必须刷新
            setTimeout(() => {
                this.init = true;
                this.cardData = getStaticData(nv);
            }, 0);
        }
    }
    /**
     * 获取组件数据方法
     * @param nv 组件data
     * @param para 参数
     */
    getData(nv: any, para?: any) {
        this.commonGetData(nv, para);
    }
    /**
     * 刷新数据是否为动态数据
     * @param type 数据类型
     */
    setIsDynamicData(type: string): void {
        // 每次data变化刷新变量
        this.isDynamicData = isDynamicData(type);
    }

    /**
     * 图层已经加载，且是动态数据（不定时刷新）、图层控制菜单不是仅切换，此时需要重新加载
     * @returns 图层是否需要重新加载
     */
    needReload(): boolean {
        return this.interactionNeedReload && !isLayerSwitchOnly(this.switchLogic, this.isDynamicData, this.data.refreshEnable === true);
    }

    clearDataTimer(): void {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    @Watch("isShow")
    showChange() {
        if (this.isSubLayer) {
            return;
        }
        const layerInfo: LayerState = {
            id: this.id,
            state: this.isShow,
            type: "LAYER"
        };
        this.layerStateChange(layerInfo);
        if (!this.isShow) {
            if (this.dataLoadCount === 1) {
                this.dataLoadCount--;
                this.loadDataState(false);
            }
        }
    }

    @Emit("layerStateChange")
    layerStateChange(info: LayerState) {
        return info;
    }

    stateChange(id: string, state: boolean, type: "LAYER" | "SUBLAYER") {
        const layerInfo: LayerState = { id, state, type };
        this.layerStateChange(layerInfo);
    }

    // 地图上数据加载状态显隐
    @Emit("queryStateChage")
    queryStateChage(state: boolean) {
        return state;
    }

    loadDataState(state: boolean) {
        if (!this.isViewMode || !this.layerLoadingEnable) {
            return;
        }
        if (state) {
            this.dataLoadCount++;
        } else {
            this.dataLoadCount--;
        }

        if (this.dataLoadCount < 0) {
            this.dataLoadCount = 0;
            return;
        }
        this.queryStateChage(state);
    }

    // 替换变量
    replaceVar(str: string, returnAllTrueWhenUnreplaced: boolean = true) {
        const winParams = (<any>window)?.globalPara ?? {};
        for (const para of Object.keys(winParams)) {
            str = str.replace(new RegExp("\\{" + para + "\\}", "gm"), winParams[para] || "");
        }
        // 检测是否还有未替换的{xxx}模式
        if (str.match(/\{.*?\}/) && returnAllTrueWhenUnreplaced) {
            return "1=1";
        }
        return str;
    }
}
