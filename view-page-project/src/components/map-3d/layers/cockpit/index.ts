import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

import "./index.scss";
import { PercentageBar } from "./percentage-bar";
import { TickMarks } from "./tick-marks";
import { TickLeft } from "./tick-left";
import { getInteraction, getmappingPara, calculateDistance } from "@/common/utils/function";
import { Credential } from "@/common/utils/credential";
import EgovaSocket from "./utils/ws";

interface HeaderData {
    dstDistance: number;
    remainMinutes: number;
    remainSecond: number;
    disText: string;
    timeText: string;
}
interface StBarData {
    gpsNum: number;
    linkWorkMode: string;
    rate: string;
    linkQuality: number;
    capacityPercent: number;
}
interface PanData {
    attitudeHead: number;
    verticalText: string;
    verticalSpeed: number;
    horizontalText: string;
    horizontalSpeed: number;
    gimbalPitch: number;
    gimbalRoll: number;
}
interface OperationResult {
    hasError: boolean;
    success?: boolean;
    code?: number;
    result?: any;
    message?: string;
    totalCount: number;
}

const WithRender = require("./index.html");
const componentOpts = {
    components: {
        PercentageBar,
        TickMarks,
        TickLeft
    }
};

@WithRender
@Component(componentOpts)
class Cockpit extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() infoWindowData!: any;
    @Prop() emap!: any;

    paramInteraction: any = {};
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    sideBarShow: boolean = false;

    socket: EgovaSocket | null = null;
    socketInit: boolean = false;

    homeDistance: number = 0;
    elevation: number = 0;
    curDis: number = 0;
    totlDis: number = 0;
    curTime: number = 0;
    totalTime: number = 0;
    realStartTime: number = 0; // 正式飞行时间
    pilotState: number | string = 0;
    stateDesc: string[] = [
        "待机",
        "起飞准备",
        "起飞准备完毕",
        "手动飞行",
        "自动起飞",
        "航线飞行",
        "全景拍照",
        "智能跟随",
        "ADS-B 躲避",
        "自动返航",
        "自动降落",
        "强制降落",
        "三桨叶降落",
        "升级中",
        "未连接",
        "APAS",
        "虚拟摇杆状态",
        "指令飞行",
        "空中 RTK 收敛模式",
        "机场选址中",
        "POI环绕"
    ];
    // 顶部
    headerData: HeaderData = {
        dstDistance: 0,
        remainMinutes: 0,
        remainSecond: 0,
        disText: "离目标点还有",
        timeText: "剩余飞行时间"
    };

    // 右上角
    statusIconStroe: { [k: string]: any } = {};
    stBarData: StBarData = {
        gpsNum: 5,
        linkWorkMode: "4G",
        rate: "--KB/s",
        linkQuality: 4,
        capacityPercent: 100
    };

    // 仪表盘
    panData: PanData = {
        // 指南针
        attitudeHead: 0,
        // 垂直速度表盘
        verticalText: "垂直速度",
        verticalSpeed: 0,
        horizontalText: "水平速度",
        horizontalSpeed: 0,
        // 云台
        gimbalPitch: 0,
        gimbalRoll: 0
    };

    get interactionValues() {
        return this.interaction?.value || [];
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get traceJobID() {
        return this.paramInteraction?.traceJobID; // jobID int类型
    }

    get jobID() {
        return this.paramInteraction?.jobID; // uuid
    }

    get deviceSn() {
        return this.paramInteraction?.deviceSn; // 机场
    }

    get childSn() {
        return this.paramInteraction?.sn; // 无人机
    }

    // 指点飞行时交互必须传递该值
    get destlongitude() {
        return this.paramInteraction?.destlongitude; // {longitude, latitude}
    }
    // 指点飞行时交互必须传递该值
    get destlatitude() {
        return this.paramInteraction?.destlatitude;
    }

    // 判断是否为指点飞行
    get isWayPoint() {
        return this.destlongitude && this.destlatitude;
    }

    get allowOperation() {
        return this.jobID && this.deviceSn && this.traceJobID;
    }

    get serverUrl() {
        return this.config && getConfigs(this.config)?.serverUrl;
    }

    get wsOpt() {
        return this.config && getConfigs(this.config)?.wsOpt;
    }

    get showManual() {
        return this.config && getConfigs(this.config)?.showManual;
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
        let curData: Array<any> = cloneDeep(this.cardData);
        if (!curData.length) return;
    }

    getLinkWorkMode(mode: number | null) {
        switch (mode) {
            case 0:
                return "SDR";
            case 1:
                return "4G";
            default:
                return "4G";
        }
    }

    getIconUrl(iconName: string) {
        return this.statusIconStroe[iconName];
    }

    getRemainFlightTime(s: number): { [k: string]: number } {
        return {
            remainMinutes: Math.floor(s / 60),
            remainSecond: s % 60
        };
    }

    getLinkQualityIconUrl(linkQuality: number) {
        if (!this.statusIconStroe || !this.statusIconStroe.linkQuality) {
            return "";
        }
        if (![0, 1, 2, 3, 4, 5].includes(linkQuality)) {
            return this.statusIconStroe.linkQuality[0];
        } else {
            return this.statusIconStroe.linkQuality[linkQuality];
        }
    }

    /**
     * -180~180
     */
    get attitudeHead() {
        return -this.panData.attitudeHead;
    }
    /**
     * 将速度转换为css角度
     * 0-30 对应到css就是-54~54deg
     * 0 ~ 108
     */
    get horizontalRotate() {
        const speed = Math.max(0, Math.min(this.panData.horizontalSpeed, 30));
        return (speed * 108) / 30 - 54;
    }
    get verticalRotate() {
        const speed = Math.max(0, Math.min(this.panData.verticalSpeed, 30));
        return (speed * 108) / 30 - 54;
    }
    /**
     * 将云台角度转为css角度
     * 0~-90 -> 90~0
     */
    get gimbalPitch() {
        return 90 - Math.abs(this.panData.gimbalPitch);
    }
    get gimbalRoll() {
        return this.panData.gimbalRoll;
    }
    get linkQualityDesc() {
        let desc;
        switch (this.stBarData.linkQuality) {
            case 1:
                desc = "弱";
                break;
            case 2:
                desc = "较弱";
                break;
            case 3:
                desc = "一般";
                break;
            case 4:
                desc = "较强";
                break;
            case 5:
                desc = "强";
                break;
            default:
                desc = "无";
                break;
        }
        return "信号" + desc;
    }

    get pilotStateDesc() {
        return this.stateDesc[Number(this.pilotState)];
    }

    activeBtn: string = ""; // 激活按钮的序列号
    missionState: "ongoing" | "stop" = "ongoing"; // 当前任务状态
    manualPanelShow: boolean = false; // 是否显示手动控制面板
    async btnClick(event: any) {
        const type = event?.target?.dataset?.type;
        if (!this.allowOperation) {
            console.log("没有jobID!!!");
            return;
        }
        let isSuccess = false;
        switch (type) {
            case "RTH":
                isSuccess = await this.RTHFn();
                break;
            case "Pause":
                isSuccess = await this.pauseFn();
                break;
            case "Resume":
                isSuccess = await this.resumeFn();
                break;
            case "Manual":
                isSuccess = await this.manaualFn();
                break;

            default:
                break;
        }
        if (isSuccess) {
            this.activeBtn = type;
        }
    }
    async RTHFn() {
        if (!this.allowOperation) return false;
        const requestUrl = this.serverUrl + "/unity/gis/control/createcontroljob?serviceIdentifier=return_home&sn=" + this.deviceSn;
        const token = "Bearer " + (window as any).globalPara.xkAccessToken;
        const result = ((await this.service.post(requestUrl, undefined, { headers: { Authorization: token } })) as unknown) as OperationResult;
        if (!result || result.hasError) {
            console.log(result?.message);
            this.$message.warn("操作失败！", 2);
            return false;
        } else {
            this.$message.success("操作成功！", 2);
            return true;
        }
    }
    async pauseFn() {
        if (!this.allowOperation) return false;
        const requestUrl = this.serverUrl + "/unity/gis/wayline/updatejobstatus?jobId=" + this.jobID;
        const postData = {
            status: 0
        };
        const token = "Bearer " + (window as any).globalPara.xkAccessToken;
        const result = ((await this.service.post(requestUrl, postData, { headers: { Authorization: token } })) as unknown) as OperationResult;
        if (!result || result.hasError) {
            console.log(result?.message);
            this.$message.warn("操作失败！", 2);
            return false;
        } else {
            this.missionState = "stop";
            this.$message.success("暂停成功！", 2);
            return true;
        }
    }
    async resumeFn() {
        if (!this.allowOperation) return false;
        const requestUrl = this.serverUrl + "/unity/gis/wayline/updatejobstatus?jobId=" + this.jobID;
        const postData = {
            status: 1
        };
        const token = "Bearer " + (window as any).globalPara.xkAccessToken;
        const result = ((await this.service.post(requestUrl, postData, { headers: { Authorization: token } })) as unknown) as OperationResult;
        if (!result || result.hasError) {
            console.log(result?.message);
            this.$message.warn("操作失败！", 2);
            return false;
        } else {
            this.missionState = "ongoing";
            this.manualPanelShow = false; // 隐藏手动控制面板，同时触发交互,告知面板停止手动控制
            this.emitInteractionList("click", { show: this.manualPanelShow, type: "resume", childSn: this.childSn, deviceSn: this.deviceSn });
            this.$message.success("操作成功！", 2);
            return true;
        }
    }
    manaualFn() {
        if (this.missionState === "ongoing") {
            console.log("需要先暂停任务才能手动操作");
            return false;
        }
        this.manualPanelShow = !this.manualPanelShow;
        this.emitInteractionList("click", { show: this.manualPanelShow, type: "manaual", childSn: this.childSn, deviceSn: this.deviceSn });
        return true;
    }

    emitInteractionList(eventName: string, data?: any) {
        const layerList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && (it.action === "layer" || it.action === "component") && it.event === eventName, it, data));
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
    }

    initSocket() {
        if (this.socketInit) return;
        if (this.childSn) {
            const token = (window as any).globalPara.xkAccessToken || Credential.getCookieByName("admin_sso_token");
            const { url, workspaceId } = this.wsOpt;
            // 严格来说应该从cookie获取，临时添加了备选方案从高级json中获取备用值
            let wsID = (window as any).globalPara.xkTenantId || Credential.getCookieByName("tenantId") || workspaceId;
            this.socket = new EgovaSocket({
                url: url,
                token: token
            });
            this.socketInit = true;
            this.socket?.subscribe(`/topic/${wsID}/device_detail_info/${this.childSn}`, this.onSocketMessage);
        }
    }

    clear() {}

    layerControl(active: boolean) {
        if (active) {
            if (this.allowOperation) {
                /**
                 * 不管是通过图层控制菜单的开启动作，还是交互的数据请求，最后都会进入这里，jobID存在的话，就触发相应交互
                 * 需要直接触发轨迹的layerRequest，手动控制面板的layerRequest看情况在点击按钮的时候触发
                 */
                this.emitInteractionList("jobIdConfirmed", { jobId: this.traceJobID });
                this.isShow = active;
                setTimeout(() => {
                    this.sideBarShow = active;
                });
                this.initSocket();
            }
        } else {
            this.sideBarShow = active;
            setTimeout(() => {
                this.isShow = active;
            });
        }
    }

    layerShow() {
        this.layerControl(true);
    }
    layerHide() {
        this.layerControl(false);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clear();
    }

    layerRequest() {
        this.layerShow();
    }

    layerFocus(active: any) {}

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, opt: InteractWithLayerOptions) => {
                    // 如果是通过页面跳转过来的，默认设置图层开启，那么需要通过route进行参数配置
                    this.paramInteraction = {};
                    const { traceJobID, jobID, deviceSn, sn } = this.$route.query;
                    if (traceJobID && jobID && deviceSn && sn) {
                        this.paramInteraction.traceJobID = traceJobID;
                        this.paramInteraction.jobID = jobID;
                        this.paramInteraction.deviceSn = deviceSn;
                        this.paramInteraction.sn = sn;
                    }
                    this.layerControl(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.paramInteraction = {};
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

    // 获取预计时间和里程信息
    async getStaticFlyInfo() {
        if (!this.allowOperation) return false;
        const requestUrl = this.serverUrl + `/unity/gis/manage/getdevicejobinfobydevicesnorjobid?deviceSn=${this.deviceSn}&jobId=${this.jobID}`;
        const token = "Bearer " + (window as any).globalPara.xkAccessToken;
        const result = ((await this.service.get(requestUrl, { headers: { Authorization: token } })) as unknown) as OperationResult;
        if (!result || result.hasError) {
            console.log(result?.message);
            return false;
        } else {
            this.paramInteraction.expectLength = result.result?.data?.jobWayLineLength;
            this.paramInteraction.expectTime = result.result?.data?.jobExpectedTime;
            this.paramInteraction.executeTime = result.result?.data?.executeTime;
            return true;
        }
    }

    // 接收到socket信息后需要对页面数据进行更新
    onSocketMessage(socketData: any) {
        if (!this.paramInteraction?.executeTime || !this.paramInteraction?.expectTime || !this.paramInteraction?.expectLength) {
            this.getStaticFlyInfo();
        }
        const data = socketData.host;
        if (!data) return;
        // 设定数据默认值，进行数据转换等
        const formatedData = {
            linkQuality: data.linkQuality || 0, // 信号强度
            rate: (data.networkRate ? Number(data.networkRate).toFixed(1) : "--") + "KB/S", // 链接速率
            dstDistance: 0, // 距离目标点距离
            pilotState: data.modeCode || 0, // 飞行器状态

            gpsNumber: data.gpsNumber || 0, // gps星数
            linkWorkMode: this.getLinkWorkMode(data.linkWorkMode), // 链接模式
            capacityPercent: data.capacityPercent || 0, // 电池剩余电量
            attitudeHead: data.attitudeHead || 0, // 朝向角度
            verticalSpeed: data.verticalSpeed || 0, // 垂直速度
            horizontalSpeed: data.horizontalSpeed || 0, // 水平速度
            gimbalPitch: data.gimbalPitch || 0, // 相机pitch角度
            gimbalRoll: data.gimbalRoll || 0, // 相机翻滚角
            homeDistance: data.homeDistance || 0, // 距离起飞点距离
            elevation: data.elevation || 0, // 距离起飞点高度

            remainFlightTime: this.getRemainFlightTime(data.remainFlightTime || 0),

            curDis: data.jobFlightDistance || undefined, // 当前已飞距离
            totlDis: this.paramInteraction?.expectLength || undefined, // 总距离，米；默认值设为undefined用于后续判断，没有的话显示-
            curTime: data.jobFlightTime || undefined, // 当前已飞时间
            totalTime: this.paramInteraction?.expectTime || undefined // 总时间，秒；默认值设为undefined用于后续判断，没有的话显示-
        };
        if (this.isWayPoint) {
            // 乘以1000，公里转为米
            formatedData.dstDistance = 1000 * calculateDistance(data.longitude, data.latitude, this.destlongitude, this.destlatitude);
        }

        const { linkQuality, gpsNumber, linkWorkMode, rate, capacityPercent } = formatedData;

        this.stBarData.linkQuality = linkQuality;
        this.stBarData.gpsNum = gpsNumber;
        this.stBarData.linkWorkMode = linkWorkMode;
        this.stBarData.rate = rate;
        this.stBarData.capacityPercent = capacityPercent;

        const { attitudeHead, verticalSpeed, horizontalSpeed, gimbalPitch, gimbalRoll } = formatedData;
        this.panData.attitudeHead = attitudeHead;
        this.panData.verticalSpeed = verticalSpeed;
        this.panData.horizontalSpeed = horizontalSpeed;
        this.panData.gimbalPitch = gimbalPitch;
        this.panData.gimbalRoll = gimbalRoll;

        const { dstDistance, remainFlightTime } = formatedData;
        this.headerData.dstDistance = dstDistance;
        this.headerData.remainMinutes = remainFlightTime.remainMinutes;
        this.headerData.remainSecond = remainFlightTime.remainSecond;
        const { homeDistance, elevation } = formatedData;
        this.homeDistance = homeDistance;
        this.elevation = elevation;

        const { pilotState } = formatedData;
        this.pilotState = pilotState;

        const { curDis, totlDis, curTime, totalTime } = formatedData;
        // 换算到正式航线时间
        let usedTime = 0;
        if (data.jobFlightTime && Number(pilotState) >= 5) {
            // 飞行中进入
            this.realStartTime = this.paramInteraction.executeTime;
        } else if (this.realStartTime === 0 && Number(pilotState) === 5) {
            // 起飞前进入
            this.realStartTime = Date.now();
        }
        if (this.realStartTime) {
            usedTime = (Date.now() - this.realStartTime) / 1000;
            if (totalTime && usedTime > totalTime) {
                usedTime = totalTime;
            }
        }
        this.curDis = curDis;
        this.totlDis = totlDis;
        this.curTime = usedTime;
        this.totalTime = totalTime;
    }

    async mounted() {
        this.statusIconStroe = {
            satellite: require(`./assets/images/satellite.png`),
            linkWorkMode: require(`./assets/images/network.png`),
            rate: require(`./assets/images/rate.png`),
            linkQuality: [
                require(`./assets/images/quality_0.png`),
                require(`./assets/images/quality_1.png`),
                require(`./assets/images/quality_2.png`),
                require(`./assets/images/quality_3.png`),
                require(`./assets/images/quality_4.png`),
                require(`./assets/images/quality_5.png`)
            ],
            capacityPercent: require(`./assets/images/battery.png`)
        };
    }

    beforeDestroy() {
        this.socket?.destroy();
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

Cockpit.staticData = data;
Cockpit.staticConfig = settings;
Cockpit.staticInteraction = interaction;
Cockpit.getConfigs = getConfigs;

export default Cockpit;
