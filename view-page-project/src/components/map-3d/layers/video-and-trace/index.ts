import { Mixins, Component, Prop } from "vue-property-decorator";
import { filter, forEach, isBoolean, isNil } from "lodash-es";
import settings from "./config/setting.json";
import interaction from "./config/interaction.json";
import { getConfigs } from "./utils/get-config";
import { TrackPlayer } from "./track-player";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import Cookies from "js-cookie";
import Services from "./track-player/xk-services";
import { QueryTask, InputField, HttpTaskResult } from "./utils/interface";
import "./index.scss";
import { getInteraction, getmappingPara } from "@/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {
    components: { TrackPlayer }
};

@WithRender
@Component(componentOpts)
class UavTraceLayer extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    historyTrace = false;
    loadImage = require("./track-player/assets/images/loading.gif");
    taskInfo: InputField | null = null;
    params: { parantDiv: any } = {
        parantDiv: null
    };
    get traceOption() {
        return this.config && getConfigs(this.config)?.traceOption;
    }

    get showInfoPanel() {
        return this.config && getConfigs(this.config)?.showInfoPanel;
    }

    get showDownloadBtn() {
        return this.config && getConfigs(this.config)?.showDownloadBtn;
    }

    get videoTypeControl() {
        return this.config && getConfigs(this.config)?.videoTypeControl;
    }

    get panelStyle() {
        const customStyle = getConfigs(this.config)?.panelStyle;
        const width = "346px";
        let height = this.historyTrace ? 455 : 376;
        if (!this.showInfoPanel) {
            height = height - 142;
        } else if (this.historyTrace) {
            height += 10;
        }
        return { width, height: height + "px", ...customStyle };
    }

    get backendServer() {
        return this.config && getConfigs(this.config).backendServer;
    }

    get userParams() {
        return this.config && getConfigs(this.config)?.userParams;
    }

    get layerStyle() {
        return this.config && getConfigs(this.config)?.layerStyle;
    }

    get layerName() {
        return `wukong-vt-${this.id}`;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    panelEnable = false;
    loadingEnable = true;
    frustumParams = {
        videoProjection: false,
        currentFlyModel: "freedom",
        flvVideoType: ""
    };

    // 展示轨迹
    showTrace() {
        this.init = true;
    }

    clearTrace() {
        if (!this.emap) {
            return;
        }
        this.emap.traceOperation(null, {
            id: this.layerName,
            clear: true
        });
    }

    paramInteraction: any = {};

    layerControl(active: boolean) {
        this.isShow = active;
        if (active) {
            this.layerShow();
        } else {
            this.panelEnable = false;
        }
    }

    layerReset() {
        //
    }

    layerShow() {
        if (!this.checkXkServer()) {
            return;
        }
        this.isShow = true;
        this.loadingEnable = true;
        this.panelEnable = true;
    }

    layerHide() {
        this.isShow = false;
        this.panelEnable = false;
        this.taskInfo = null;
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //图层请求数据
    async layerRequest(info: InputField) {
        if (!info || !this.checkXkServer()) {
            return;
        }
        if (info.flvVideoType) {
            this.frustumParams.flvVideoType = info.flvVideoType;
            return;
        }
        if (info.flyModel) {
            if (info.flyModel === "follow" || info.flyModel === "freedom") {
                this.frustumParams.currentFlyModel = info.flyModel;
            }
            return;
        }
        if (!isNil(info.videoGround)) {
            let b = info.videoGround;
            if (b === "true") {
                b = true;
            } else if (b === "false") {
                b = false;
            }
            this.frustumParams.videoProjection = <boolean>b;
            return;
        }
        if (info.jobId) {
            info = await this.getTaskList(info);
        }
        if (!info.sn || isNil(info.status)) {
            this.$message.warn("缺少sn或架次状态码", 1);
            return;
        }
        this.setHisTory(Number(info.status));
        this.isShow = true;
        this.taskInfo = info;
        this.loadingEnable = true;
        if (this.panelEnable) {
            this.panelEnable = false;
            this.videoTypeChange("");
            setTimeout(() => {
                this.panelEnable = true;
            }, 500);
            return;
        }
        this.panelEnable = true;
    }

    // 根据任务列表查询任务
    async getTaskList(info: InputField) {
        if (!info.jobId) {
            return info;
        }
        const params: QueryTask = {
            paging: {
                pageIndex: 1,
                pageSize: 1
            },
            condition: {
                uidList: [info.jobId]
            },
            sorts: [
                {
                    mode: 1, // 1倒叙；0正序
                    fields: ["executeTime"]
                }
            ]
        };
        const result = <any>await Services.getTaskList(params);
        if (result.hasError) {
            console.log("查询失败");
            return info;
        }
        const data = (<HttpTaskResult>result.result).resultList;
        if (data && data.length > 0) {
            const task = data[0];
            info.executeTime = task.executeTime;
            info.completeTime = task.completeTime;
            info.fileId = task.fileId;
            info.sn = task.deviceSn;
            info.status = task.status;
            info.childSn = task.childSn;
        }
        return info;
    }

    setHisTory(status: number) {
        if (status === 1 || status === 2) {
            this.historyTrace = false;
            return;
        }
        this.historyTrace = true;
    }

    checkXkServer() {
        if (!(window as any).globalPara.xkAccessToken || !this.backendServer?.xkServer) {
            this.$message.warn("星揆服务未配置", 1);
            return false;
        }
        return true;
    }

    componentsFinish() {
        this.loadingEnable = false;
    }

    closePanel() {
        this.isShow = false;
        this.panelEnable = false;
        this.closeClick();
    }

    closeClick() {
        let componentList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, {}));
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara({}, item)));
        let layerList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, {}));
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara({}, item)));
    }

    // 视频地图切换
    videoMapChange(v: boolean) {
        const info = { value: v };
        let componentList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "videoMapChange", it, info));
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
    }

    // 视频类型切换
    videoTypeChange(type: string) {
        this.frustumParams.flvVideoType = type;
        const info = { flyModel: type };
        let componentList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "videoTypeChange", it, info));
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
    }

    statusChange(data: { type: string; value: string | boolean }) {
        const { type, value } = data;
        switch (type) {
            case "flvType": {
                this.videoTypeChange(<string>value);
                break;
            }
            case "videoFull": {
                this.videoMapChange(<boolean>value);
                break;
            }
        }
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    if (isBoolean(active)) this.layerControl(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    if (other) {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
                    }
                },
                this
            );
        });
    }

    created() {
        this.onEventBus();
    }

    getGisToken() {
        const params = this.userParams;
        const { accessToken, tenantId } = params;
        if (!(window as any).globalPara) {
            (window as any).globalPara = {};
        }
        if (!(window as any).globalPara.xkAccessToken) {
            (window as any).globalPara.xkAccessToken = Cookies.get("admin_sso_token") || accessToken;
        }
        if (!(window as any).globalPara.xkTenantId) {
            (window as any).globalPara.xkTenantId = Cookies.get("tenantId") || tenantId;
        }
    }

    mounted() {
        this.$nextTick(() => {
            this.params.parantDiv = this.$refs.xkPlayerContain3d;
        });
        this.getGisToken();
        if (this.backendServer?.xkServer && !(window as any).globalPara.xkServer) {
            (window as any).globalPara.xkServer = this.backendServer?.xkServer;
        }
        if (!this.isViewMode) {
            this.isShow = true;
            this.loadingEnable = false;
            this.panelEnable = true;
        }
    }

    beforeDestroy() {}

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

UavTraceLayer.staticConfig = settings;
UavTraceLayer.staticInteraction = interaction;
UavTraceLayer.getConfigs = getConfigs;

export default UavTraceLayer;
