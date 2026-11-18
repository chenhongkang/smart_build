import { Vue, Component, Prop, Watch, Emit } from "vue-property-decorator";
import settings from "./config/settings.json";
import { filter, forEach, mergeWith } from "lodash-es";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getConfigs } from "./utils/get-config";
import { getInteraction, getmappingPara, getPicUrl } from "@/common/utils/function";
import WPartsPanel, { getDefaultPanelStyle } from "@/components/wukong/map/part-advanced-style/components/parts-panel";
import { nextTick } from "vue";

const regionQueryType: Map<number, number> = new Map([
    [0, 10],
    [1, 9],
    [2, 6],
    [3, 3],
    [4, 2]
]);

const fillTypes: Map<string, string> = new Map([
    ["icon-wutianchong", "none"],
    ["icon-tianchong", "solid"],
    ["icon-wangge", "cross"],
    ["icon-xiewangge", "diagonal-cross"],
    ["icon-zuoxiexian", "forward-diagonal"],
    ["icon-youxiexian", "backward-diagonal"],
    ["icon-shuxian", "vertical"],
    ["icon-hengxian", "horizontal"]
]);

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class PartsUnity extends Vue {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) data!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) id!: any;
    @Prop() emap!: any;
    @Prop() gisConfig!: any;
    isShow: boolean = false;
    gisServerURL: string = "";
    pointPartsDataCache: any = []; // multi点部件数据缓存
    multiCount = 1;
    drawCount = 0;
    symbolUrlScheme: any = [];

    @Watch("emap", { immediate: true, deep: true })
    onEmap() {
        this.emap.gisConfig = this.gisConfig;
    }

    @Watch("isShow")
    onInfo(nv: boolean) {
        if (nv) {
            this.$popup.open(this.partsPopup);
        } else {
            this.$popup.hide(this.partsPopup);
        }
        this.layerStateChange(this.id, nv);
    }

    getInteractionList(info: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "selectRegion", it, info));
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    get partsPopup() {
        const { width, height, offsetX, offsetY } = this.partsPanelStyle;
        return {
            popupWidth: width,
            popupHeight: height,
            popupPositionType: "custom",
            popupX: offsetX,
            popupY: offsetY,
            popupStyleTitle: false,
            popupStyleDrag: false,
            popupStyleFullScreen: false,
            popupStyleMask: false,
            animateIn: "animate__fadeIn",
            animateOut: "animate__fadeOut",
            id: "parts-panel-unity",
            isForever: true,
            renderComponent: {
                props: {
                    is: WPartsPanel,
                    emap: this.emap,
                    panelStyle: this.partsPanelStyle,
                    developerSetting: this.developerSetting,
                    gisConfig: this.gisConfig
                },
                on: {
                    selected: this.onSelected,
                    "region-selected": this.onRegionSelected,
                    close: this.onClose,
                    cancel: this.clear
                }
            }
        };
    }

    get infoData() {
        return this.config && getConfigs(this.config)?.partAdvancedStyle;
    }

    get panelBaseConfig() {
        return this.config && getConfigs(this.config)?.panelBaseConfig;
    }

    get partsPanelStyle() {
        let partsPanelStyle: any = this.infoData?.WPartTreeConfig?.partsPanelStyle || getDefaultPanelStyle();
        //基础配置和高级配置结合
        return {
            ...partsPanelStyle,
            ...this.panelBaseConfig
        };
    }

    get developerSetting() {
        return this.config && getConfigs(this.config)?.developer?.code;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get infoWindowStyle() {
        return this.infoData?.WPartInfoWindowConfig?.style;
    }

    get wPartDefaultConfig() {
        return this.infoData?.WPartDefaultConfig;
    }

    get wPartCustomConfig() {
        return this.infoData?.WPartCustomConfig;
    }

    get pointOpt() {
        return this.config && getConfigs(this.config)?.developer?.code?.pointOpt;
    }

    get queryKeyFeild() {
        return this.config && getConfigs(this.config)?.developer?.code?.queryKeyFeild;
    }

    clickCb(info: any) {
        info.mediaURL = this.gisConfig?.mediaRootURL ?? "";
        this.$bus.$emit("parts-info-window", info, this.infoWindowStyle);
    }

    onSelected(item: any) {
        const { parts, region } = item;
        this.clear();
        if (parts instanceof Array) {
            if (!parts || parts.length === 0) {
                return;
            }
            this.multiCount = parts.length;
            const self = this;
            parts.forEach(p => {
                self.drawParts(p, region, true);
            });
        } else {
            this.drawParts(parts, region);
        }
        let { hideRegionWhenShowParts } = this.developerSetting;
        if (hideRegionWhenShowParts) {
            this.hideRegion();
        }
    }

    onRegionSelected(region: any) {
        let { showRegionWhenSelected } = this.developerSetting;
        if (showRegionWhenSelected) {
            region.keyFieldValue = region?.regionCode ?? "";
            region.operationType = "select"; // 用来区分clear，数据请求交互，当关闭部件图层时，需要隐藏网格，用operationType === "clear" 来实现
            const interactionListForRegionSelected = this.getInteractionList(region);
            forEach(interactionListForRegionSelected, (item: any) => this.$bus.$emit(item.id, getmappingPara({ regionData: region }, item)));
        }
    }

    async drawParts(part: any, region: any, isArr: boolean = false) {
        const { geomType, phyLayerID, subTypeName, subUniqueCode } = part;
        const customConfig = this.wPartCustomConfig && this.wPartCustomConfig[subUniqueCode];
        const pointConfig = customConfig ? customConfig : this.wPartDefaultConfig?.pointConfig;
        const iconSize = pointConfig?.iconSize?.iconSize ?? 1;
        // const iconWidth = pointConfig?.iconSize?.iconSizeW;
        // const iconHeight = pointConfig?.iconSize?.iconSizeH;
        const serverURL = this.gisConfig.serverURL;
        let requestURL = `${serverURL}/home/gis/event/execquerytask.htm?layerID=${phyLayerID}&keyField=${this.queryKeyFeild}&compareType=1`;
        if (region) requestURL += `&values=${region.regionCode}`;
        let res: any = await this.service.get(requestURL);

        if (geomType === 1) {
            const { clusterStyle, common, textStyle } = this.pointOpt;
            const clusterScale = clusterStyle?.scale ?? 1;
            const textScale = textStyle?.scale ?? 1;
            let useCustomStyle = clusterStyle?.useCustomStyle;
            if (useCustomStyle === undefined) {
                if (clusterStyle?.symbolUrl && clusterStyle?.symbolUrl !== "") {
                    useCustomStyle = false;
                } else {
                    useCustomStyle = true;
                }
            }
            // 点类
            const pointsArr = [];
            // 图片地址类，如果点线面公用，可以提取到外面，目前先处理点
            let symbolUrl = "";
            if (subUniqueCode.indexOf("http") > -1 || subUniqueCode.indexOf(".") > -1) {
                symbolUrl = subUniqueCode;
            } else {
                symbolUrl = `${serverURL}/symbol/${subUniqueCode}.png`;
            }

            const { width, height } = (await this.getImgSize(symbolUrl)) as { width: number; height: number };
            if (!(width && height)) symbolUrl = `${serverURL}/symbol/20100.png`;

            let clickCallback = (e: any) => {
                const info = { ...e, ...e?.attributes, phyLayerID: e?.phyLayerID, subTypeName: e?.subTypeName };
                info.mediaRootURL = this.developerSetting?.mediaRootURL;
                this.clickCb(info);
            };

            for (let point of res) {
                const { attributes, geometry, id } = point;
                let ptObj = {
                    ...attributes,
                    ...geometry,
                    id,
                    symbolType: "-1",
                    symbolUrl,
                    imageUrl: symbolUrl,
                    url: symbolUrl,
                    phyLayerID: part?.phyLayerID,
                    subTypeName
                };
                pointsArr.push(ptObj);
            }
            // 分类图标
            this.symbolUrlScheme.push({ type: symbolUrl, imageUrl: symbolUrl });
            // 多选部件
            this.pointPartsDataCache.push(...pointsArr);
            this.drawCount += 1;

            const { zoomPitch, zoomLevel } = this.developerSetting;
            const opt: any = {
                common: {
                    beginLevel: 0,
                    clear: true,
                    clickCallback,
                    endLevel: 24,
                    fardis: common?.fardis || 20000,
                    farscale: common?.farscale || 1.0,
                    mouseClickEnabled: true,
                    mouseOverEnabled: true,
                    neardis: common?.neardis || 1000,
                    nearscale: common?.nearscale || 0.2,
                    zoom: true,
                    zoomLevel,
                    zoomPitch
                },
                clusterStyle: {
                    symbolUrl: clusterStyle?.symbolUrl ? getPicUrl(clusterStyle.symbolUrl) : "",
                    backgroundFillColor: clusterStyle.backgroundFillColor || "rgba(27,154,238, 1)",
                    borderLineColor: clusterStyle.borderLineColor || "rgba(255,255,255, 1)",
                    borderLineWidth: clusterStyle.borderLineWidth || 2,
                    borderRadius: clusterStyle.borderRadius || 0,
                    borderShow: !!clusterStyle.borderShow,
                    clusterEnabled: !!clusterStyle.clusterEnabled,
                    clusterLimit: clusterStyle.clusterLimit || 1,
                    fillColor: clusterStyle.fillColor || "rgba(255,255,255, 1)",
                    fontSize: clusterStyle.fontSize || 40,
                    padding: clusterStyle.padding || 0,
                    scale: iconSize * clusterScale,
                    textBackground: clusterStyle.textBackground,
                    textStartX: clusterStyle.textStartX || 0,
                    textStartY: clusterStyle.textStartY || 0,
                    threshold: clusterStyle.threshold || 5,
                    useCustomStyle: useCustomStyle
                },
                textStyle: {
                    enableText: false,
                    symbolUrl,
                    scale: iconSize * textScale
                },
                effectStyle: {
                    effectEnabled: false
                }
            };
            if (this.developerSetting?.depthSettings) {
                opt.depthSettings = this.developerSetting.depthSettings;
            }
            if (isArr && this.drawCount !== this.multiCount) {
                return;
            } else if (isArr && this.drawCount === this.multiCount) {
                opt.textStyle = {
                    enableText: false,
                    symbolType: "-1",
                    enableClassify: true,
                    classField: "symbolUrl",
                    customScheme: {
                        typeFieldName: "symbolUrl",
                        mappedValues: this.symbolUrlScheme
                    },
                    scale: iconSize * textScale
                };
                this.emap?.drawPoints(this.layerName, this.pointPartsDataCache, opt);
            } else {
                this.emap?.drawPoints(this.layerName, pointsArr, opt);
            }
        } else {
            this.$message.warn("线面部件暂不支持", 1);
        }
    }

    onClose() {
        this.isShow = false;
        this.clear();
        let infoWinId = "parts-info-window-uu-id";
        this.emap.clearLayer(infoWinId);
        if (this.menu?.id) this.$bus.$emit(this.menu?.id, this.id, false); // 兼容旧版
        this.layerStateChange(this.id, false);
        this.hideRegion();
    }

    @Emit("layerStateChange")
    layerStateChange(id: string, state: boolean) {
        return {
            id,
            state,
            type: "LAYER"
        };
    }

    clear() {
        this.pointPartsDataCache = [];
        this.multiCount = 1;
        this.drawCount = 0;
        this.symbolUrlScheme = [];
        this.emap.clearLayer(this.layerName);
    }

    paramInteraction: any = {};

    showRegion() {
        let region = {
            operationType: "show"
        };
        const interactionListForRegionSelected = this.getInteractionList(region);
        forEach(interactionListForRegionSelected, (item: any) => this.$bus.$emit(item.id, getmappingPara({ regionData: region }, item)));
    }

    hideRegion() {
        let region = {
            operationType: "hide"
        };
        const interactionListForRegionSelected = this.getInteractionList(region);
        forEach(interactionListForRegionSelected, (item: any) => this.$bus.$emit(item.id, getmappingPara({ regionData: region }, item)));
    }

    getImgSize(url: string) {
        return new Promise((resolve, reject) => {
            let img: any = new Image();
            img.onload = function() {
                resolve({ width: img.width, height: img.height });
                img = null;
            };
            img.onerror = function() {
                resolve({ width: 0, height: 0 });
                img = null;
            };
            img.src = url;
        });
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        this.emap.showLayer(this.layerName);
        this.showRegion();
    }

    hideActiveLayer() {
        this.emap.hideLayer(this.layerName);
        this.hideRegion();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    regionCodeCache: string = "";
    limitRegion: boolean = false;
    defalutSubType = "";
    /**
     * 图层请求数据-传入regionCode：筛选的区域范围，不传默认全部数据。mainCode:大类编码，传了只显示该大类；
     * subCode：传了小类会直接显示,
     * subType:分类依据
     * @returns
     */

    layerRequest(idata?: any) {
        this.regionCodeCache = "";
        if ((idata?.changeVisible === false || idata?.changeVisible === "false") && !this.isShow) {
            if (idata.regionCode) {
                this.regionCodeCache = idata.regionCode;
                this.limitRegion = idata.limitRegion || false;
            }
            return;
        }
        const { regionCode, mainCode, subCode, subType } = this.paramInteraction;
        this.defalutSubType = subType || "";
        this.isShow = true;
        this.showActiveLayer();
        if (!regionCode && !mainCode && !subCode && !subType) {
            return;
        }
        nextTick(() => {
            this.layerStateChange(this.id, true);
            this.$bus.$emit("part-passive-interactive", this.paramInteraction);
        });
    }
    layerShow() {
        this.isShow = true;
        this.showActiveLayer();
    }
    layerHide() {
        this.isShow = false;
        this.hideActiveLayer();
    }

    menu: any = {};

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, menu) => {
                    if (typeof active === "boolean") {
                        this.menu = menu;
                        this.layerControl(active);
                    }
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    if (other) {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
                        // 兼容旧版图层交互
                        if (!(<any>this)[item.layerDownstreamAction]) this.layerControl(!this.isShow);
                    }
                },
                this
            );
        });
    }

    created() {
        this.onEventBus();
        this.gisServerURL = this.gisConfig.serverURL;
    }

    beforeDestroy() {
        this.$popup.close(this.partsPopup?.id);
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

PartsUnity.staticData = data;
PartsUnity.staticConfig = settings;
PartsUnity.staticInteraction = interaction;
PartsUnity.getConfigs = getConfigs;

export default PartsUnity;
