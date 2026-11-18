import { Component, Prop, Vue, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isEmpty, isEqual } from "lodash-es";
import {
    compareLowerCase,
    dealJump,
    execute,
    getDynamicData,
    getInteraction,
    getmappingPara,
    getStaticData,
    getstringifyPara,
    isRecovery,
    mergeWithArray,
    timingTrigger
} from "@/common/utils/function";
import TreasureNoData from "@/components/treasure-no-data";
import TreasureDataLoading from "@/components/treasure-data-loading";
import supportEvents from "./events";

const componentOpts = {
    components: { TreasureNoData, TreasureDataLoading }
};
@Component(componentOpts)
export default class BaseComponent extends Vue {
    static staticData: any;
    static staticConfig: any;
    static staticInteraction: any;
    @Prop({ default: () => ({}) }) popupPara!: any;
    @Prop({ default: () => ({}) }) globalScriptJson!: any;
    @Prop({ default: () => [] }) scripts!: Array<any>;
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) data!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => "" }) pageType!: any;
    @Prop() popupId!: string;
    @Prop() id!: string;
    @Prop({ default: "" }) packagesPath!: string;
    @Prop({ default: Function }) handleEventBus!: Function;
    @Prop({ default: Function }) reInitEventBus!: Function;
    @Prop({ default: true }) compHide!: boolean;
    cardData: Array<any> = [];
    responseData: Array<any> = [];
    animation = {
        in: "",
        out: ""
    };
    supportEvents = supportEvents;
    paramInteraction = {};
    isShowLoading = false;
    activeItem: any = {};
    popupsOpened: Array<any> = [];
    dataRequestStatus: "idle" | "loading" | "success" | "error" = "idle";

    get parsedConfig() {
        return this.config ? this.getConfigs(this.config) : {};
    }

    get style() {
        return this.parsedConfig.style;
    }

    get noDataConfig() {
        return this.parsedConfig.noDataConfig;
    }

    get isShowNoData() {
        const isIllegalData = !Array.isArray(this.cardData);
        return (isIllegalData || this.cardData?.length === 0) && this.noDataConfig.show;
    }

    get loadingDataConfig() {
        return this.parsedConfig?.loadingDataConfig;
    }

    get renderType() {
        return this.config && this.parsedConfig?.renderType;
    }

    get refreshDataEnable() {
        return this.parsedConfig?.refreshDataEnable;
    }

    get interactiveType() {
        return this.config && this.parsedConfig?.interactiveType;
    }

    get interactionValues() {
        return this.interaction?.value;
    }

    get isActive() {
        return this.parsedConfig?.isActive;
    }

    get isCustomConfig() {
        return this.parsedConfig?.interactiveType === "customConfig";
    }

    get didMountScripts() {
        return filter(this.scripts, item => item.event === "didMount");
    }

    get executeUpdateOptions() {
        return filter(this.scripts, item => item.event === "updateOptions");
    }

    getConfigs(config: { configuration: any[] }) {
        return {} as any;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any, ov: any) {
        this.refreshData(nv);
    }

    refreshData(data?: any, options: { bypassCache?: boolean } = {}) {
        if (!data) {
            data = this.data;
        }
        if (compareLowerCase(data?.type, "StaticData")) {
            this.getCardDataStatic(data);
        }
        if (compareLowerCase(data?.type, "DynamicData")) {
            this.getCardData(data, undefined, options);
        }
    }

    mounted() {
        execute && execute(this.didMountScripts, this.globalScriptJson, { ...this.popupPara, ...this.paramInteraction }, this);
    }

    async executeOptions() {
        execute && (await execute(this.executeUpdateOptions, this.globalScriptJson, { ...this.popupPara, ...this.paramInteraction }, this));
    }

    onInteractionPara(data: Array<any>) {
        let paraMap: any = {};
        forEach(this.interactionValues, it => {
            if (getInteraction(it.interactionEnable && it.action === "component" && it.event === "success", it, data)) {
                if (!paraMap[it.groupId]) {
                    paraMap[it.groupId] = getmappingPara(data, it);
                }
                this.$bus.$emit(it.id, paraMap[it.groupId]);
            } else if (getInteraction(it.interactionEnable && it.action === "layer" && it.event === "success", it, data)) {
                if (!paraMap[it.groupId]) {
                    paraMap[it.groupId] = getmappingPara(data, it);
                }
                this.$bus.$emit(it.id, paraMap[it.groupId]);
            } else if (getInteraction(it.interactionEnable && it.action === "popup" && it.event === "success", it, data)) {
                if (!paraMap[it.groupId]) {
                    paraMap[it.groupId] = getmappingPara(data, it);
                }
                this.handlePopupInteraction(it, paraMap[it.groupId], getstringifyPara(data, it));
            } else if (getInteraction(it.interactionEnable && it.action === "jump" && it.event === "success", it, data)) {
                dealJump(it, data);
            }
        });
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        this.cardData = getStaticData(nv || this.data, para || { ...this.popupPara, ...this.paramInteraction }, !!para);
        this.dataRequestStatus = "success";
        this.setShowLoading(false);
        this.$nextTick(() => this.onInteractionPara(this.cardData));
        this.initDataHook();
    }

    async getCardData(data: any, para?: any, options: { bypassCache?: boolean } = {}) {
        this.dataRequestStatus = "loading";
        this.setShowLoading(true);
        getDynamicData({
            that: this,
            data,
            para: { ...this.popupPara, ...para, ...this.paramInteraction },
            bypassCache: options.bypassCache,
            cb: (resData: any, responseData: any, status: "success" | "error" = "success") => {
                this.dataRequestStatus = status;
                this.setShowLoading(false);
                if (status === "error") return;
                this.cardData = resData;
                this.responseData = responseData;
                this.$nextTick(() => this.onInteractionPara(resData));
                this.initDataHook();
            }
        });
    }

    initDataHook() {}

    handlePopupInteraction(item: any, params?: any, stringifyParams?: any, extraOptions?: any) {
        const popupAction = item?.popupAction || item?.popupOperate || item?.popupMode || "open";
        if (compareLowerCase(popupAction, "close")) {
            this.$popup.close(item);
            return;
        }
        this.$popup.open(item, params, stringifyParams, extraOptions);
    }

    // 普通交互逻辑
    emitEvent(para: any) {
        let paraMap: any = {};

        forEach(this.interactionValues, it => {
            if (getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, para)) {
                if (!paraMap[it.groupId]) {
                    paraMap[it.groupId] = getmappingPara(para, it);
                }
                this.$bus.$emit(it.id, paraMap[it.groupId]);
            } else if (getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, para)) {
                if (!paraMap[it.groupId]) {
                    paraMap[it.groupId] = getmappingPara(para, it);
                }
                this.$bus.$emit(it.id, paraMap[it.groupId]);
            } else if (getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, para)) {
                if (!paraMap[it.groupId]) {
                    paraMap[it.groupId] = getmappingPara(para, it);
                }
                this.handlePopupInteraction(it, paraMap[it.groupId], getstringifyPara(para, it));
            } else if (getInteraction(it.interactionEnable && it.action === "jump" && it.event === "click", it, para)) {
                dealJump(it, para);
            }
        });
    }

    // 带选中效果的交互逻辑
    emitSelectEvent(para: any) {
        if (this.isActive) {
            let prevActive = cloneDeep(this.activeItem);
            this.activeItem = isEqual(this.activeItem, para) ? {} : para;
            if (this.isCustomConfig) {
                this.emitCustomConfigInteraction(para, para?.name === this.activeItem?.name);
            } else {
                this.emitReverseInteraction(this.activeItem, prevActive);
            }
        } else {
            if (para?.name !== this.activeItem?.name) this.activeItem = para;
            this.emitEvent(this.activeItem);
        }
        this.popupsOpened = [];
    }

    // 选中取反交互
    emitReverseInteraction(para: any, prevActive?: any) {
        let componentList: Array<any> = [],
            componentListPrev: Array<any> = [],
            layerList: Array<any> = [],
            layerListPrev: Array<any> = [],
            popupList: Array<any> = [],
            popupListPrev: Array<any> = [],
            jumpList: Array<any> = [],
            paraMap: any = {};

        forEach(this.interactionValues, it => {
            if (!isEmpty(para)) {
                if (getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, para)) componentList.push(it);
                if (getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, para)) layerList.push(it);
                if (getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, para)) popupList.push(it);
                if (getInteraction(it.interactionEnable && it.action === "jump" && it.event === "click", it, para)) jumpList.push(it);
            }
            if (this.isActive) {
                if (getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, prevActive)) componentListPrev.push(it);
                if (getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, prevActive)) layerListPrev.push(it);
                if (getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, prevActive)) popupListPrev.push(it);
            }
        });

        if (this.isActive) {
            forEach(componentListPrev, (item: any) => {
                if (item.componentMode !== "request") {
                    if (!paraMap[item.groupId]) {
                        paraMap[item.groupId] = getmappingPara(para, item);
                    }
                    this.$bus.$emit(item.id, paraMap[item.groupId], { tab: false });
                }
            });
            forEach(layerListPrev, (item: any) => {
                if (!paraMap[item.groupId]) {
                    paraMap[item.groupId] = getmappingPara(para, item);
                }
                this.$bus.$emit(item.id, paraMap[item.groupId], { layerOnType: item.layerDownstreamAction === "layerShowHide" ? "layerHide" : "layerReset" });
            });
            forEach(popupListPrev, (item: any) => this.$popup.hide(item));
        }
        if (!isEmpty(para)) {
            timingTrigger(
                () =>
                    forEach(componentList, (item: any) => {
                        if (!paraMap[item.groupId]) {
                            paraMap[item.groupId] = getmappingPara(para, item);
                        }
                        this.$bus.$emit(item.id, paraMap[item.groupId], ...(this.isActive ? [{ tab: true }] : []));
                    }),
                20
            );
            timingTrigger(
                () =>
                    forEach(layerList, (item: any) => {
                        if (!paraMap[item.groupId]) {
                            paraMap[item.groupId] = getmappingPara(para, item);
                        }
                        this.$bus.$emit(item.id, paraMap[item.groupId]);
                    }),
                200
            );
            timingTrigger(() => {
                forEach(popupList, (item: any) => {
                    if (!paraMap[item.groupId]) {
                        paraMap[item.groupId] = getmappingPara(para, item);
                    }
                    this.handlePopupInteraction(item, paraMap[item.groupId], getstringifyPara(para, item), {
                        [this.id]: (p: any) => this.onPopupClose(p, popupList, para, componentList?.length + layerList?.length)
                    });
                });
            }, 20);
            forEach(jumpList, (item: any) => dealJump(item, para));
        }
    }

    // 选中自定义交互
    emitCustomConfigInteraction(para: any, isChecked: boolean) {
        let componentList: Array<any> = [],
            layerList: Array<any> = [],
            popupList: Array<any> = [],
            jumpList: Array<any> = [],
            paraMap: any = {};

        forEach(this.interactionValues, it => {
            if (!isEmpty(para)) {
                if (getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, para, undefined, isChecked, this.interactiveType)) componentList.push(it);
                if (getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, para, undefined, isChecked, this.interactiveType)) layerList.push(it);
                if (getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, para, undefined, isChecked, this.interactiveType)) popupList.push(it);
                if (getInteraction(it.interactionEnable && it.action === "jump" && it.event === "click", it, para, undefined, isChecked, this.interactiveType)) jumpList.push(it);
            }
        });

        timingTrigger(() => {
            forEach(componentList, (item: any) => {
                if (!paraMap[item.groupId]) {
                    paraMap[item.groupId] = getmappingPara(para, item);
                }
                this.$bus.$emit(item.id, paraMap[item.groupId]);
            });
            forEach(popupList, (item: any) => {
                if (!paraMap[item.groupId]) {
                    paraMap[item.groupId] = getmappingPara(para, item);
                }
                this.handlePopupInteraction(item, paraMap[item.groupId], getstringifyPara(para, item), {
                    [this.id]: (p: any) => this.onPopupClose(p, popupList, para, componentList?.length + layerList?.length)
                });
            });
        }, 20);
        timingTrigger(
            () =>
                forEach(layerList, (item: any) => {
                    if (!paraMap[item.groupId]) {
                        paraMap[item.groupId] = getmappingPara(para, item);
                    }
                    this.$bus.$emit(item.id, paraMap[item.groupId]);
                }),
            200
        );

        forEach(jumpList, (item: any) => dealJump(item, para));
    }

    onPopupClose(id: string, popupList: Array<any>, item?: any, componentLayerLength = 0) {
        if (isEmpty(this.activeItem)) return;
        if (!this.popupsOpened.includes(id)) this.popupsOpened.push(id);
        if (isRecovery(this.popupsOpened, popupList)) {
            // this.onClick(this.activeItem); 后面扩展情况
            this.popupsOpened = [];
            if (item.name === this.activeItem.name && componentLayerLength === 0) {
                this.activeItem = {};
            }
        }
    }

    dealTypeInteraction(item?: any, data?: Array<any>) {
        if (item?.componentMode === "param") {
            this.getCardDataStatic(this.data, data);
        } else if (compareLowerCase(this.data?.type, "StaticData")) {
            this.getCardDataStatic();
        } else if (compareLowerCase(this.data?.type, "DynamicData")) {
            this.getCardData(this.data, this.paramInteraction);
        }
    }

    setShowLoading(value: boolean) {
        this.isShowLoading = value;
    }

    getShowLoading() {
        if (this.loadingDataConfig?.show && compareLowerCase(this.data?.type, "DynamicData")) {
            return this.isShowLoading;
        }
        return false;
    }
}
