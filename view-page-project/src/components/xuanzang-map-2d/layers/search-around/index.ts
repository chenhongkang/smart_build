import { Vue, Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { filter, forEach, isBoolean, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara, getPicUrl } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import SearchAroundMenu from "./context-menu";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

interface MapSearchAroundState {
    enabledSearchAround: SearchAroundXZ2d[];
    radarOwner: SearchAroundXZ2d | null;
    radarRequest: number;
    radarTask: Promise<void>;
}

const mapStates = new WeakMap<object, MapSearchAroundState>();

function getMapState(map: object): MapSearchAroundState {
    let state = mapStates.get(map);
    if (!state) {
        state = { enabledSearchAround: [], radarOwner: null, radarRequest: 0, radarTask: Promise.resolve() };
        mapStates.set(map, state);
    }
    return state;
}

// 同图的创建与清理按顺序执行，避免已开始的异步创建在关闭后留下雷达。
function queueRadarTask(state: MapSearchAroundState, task: () => Promise<void>): Promise<void> {
    state.radarTask = state.radarTask.then(task).catch(error => console.error("更新雷达失败", error));
    return state.radarTask;
}

@WithRender
@Component(componentOpts)
class SearchAroundXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    filterString: string = "";
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上
    rightClickXY: any = {
        x: undefined,
        y: undefined,
        lon: undefined,
        lat: undefined
    };
    btnDom: any = undefined;
    component: any = "";
    eleTemp: any = "";
    domId: string = "";
    dom: any = null;
    isInteractionEvent: boolean = false;
    private menuSubscribed = false;
    private searchAroundEnabled = false;
    private isTornDown = false;
    private eventBusHandlers: Array<{ name: string; callback: (...args: any[]) => void }> = [];

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get layerName() {
        return `wukong-Grid-${this.id}`;
    }

    get options() {
        return { layerName: this.layerName, ...getConfigs(this.config) };
    }

    get radarParams() {
        return this.options?.developer?.code?.radarParams;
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
        this.showRadar();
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

    getComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cpdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    @Watch("emap")
    onMapChanged(map: any, previousMap: any) {
        const enabled = this.searchAroundEnabled;
        this.offMapSearchAround(previousMap);
        this.clearRadar(previousMap);
        if (enabled && !this.isTornDown) this.onMapSearchAround();
    }

    get menuOwnerToken() {
        return "search-around-" + (this as any)._uid;
    }

    isActiveMap(map: any) {
        if (!map || map !== this.emap || this.isTornDown) return false;
        const enabled = getMapState(map).enabledSearchAround;
        return enabled[enabled.length - 1] === this;
    }

    // 显示雷达
    async showRadar(zoom = false) {
        const map = this.emap;
        if (!map || this.isTornDown) return;
        const params = {
            ...this.radarParams,
            ...this.paramInteraction
        };
        let { x, y, radarRadius, radarBGImg, speed } = params;
        if (!Number.isFinite(Number(radarRadius)) || Number(radarRadius) <= 0) {
            console.log("缺少必要属性:radarRadius");
            return;
        }
        if (x === undefined || x === null || y === undefined || y === null || !Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) {
            console.log("缺少必要属性:经度或纬度");
            return;
        }
        x = Number(x);
        y = Number(y);
        if (this.menuSubscribed) this.activate();
        const state = getMapState(map);
        state.radarOwner = this;
        const request = ++state.radarRequest;
        const isCurrent = () => request === state.radarRequest && !this.isTornDown && this.emap === map;
        return queueRadarTask(state, async () => {
            if (!isCurrent()) return;
            try {
                await Promise.resolve(map.removeLayer("map-radar"));
            } catch (error) {
                console.error("移除雷达失败", error);
                return;
            }
            if (!isCurrent()) return;
            if (zoom) {
                map.centerAndZoom(x, y);
            }
            radarBGImg = getPicUrl(radarBGImg);
            // 绘制雷达接口以后，执行相应的交互
            let added: any;
            try {
                added = await Promise.resolve(
                    map.addRadar({
                        x,
                        y,
                        radius: Number(radarRadius),
                        symbolUrl: radarBGImg,
                        speed: Number(speed)
                    })
                );
            } catch (error) {
                console.error("创建雷达失败", error);
                return;
            }
            if (added === false) return;
            if (!isCurrent()) return;
            this.init = true;
            if (!this.isInteractionEvent) {
                const info = { x, y, radarRadius };
                let popupList = this.getPopupList(info);
                forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));
                let infoWindowList = this.getInfoWindowList(info);
                forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
                let componentList = this.getComponentList(info);
                forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
                let layerList = this.getLayerActionList(info);
                forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
            } else {
                this.isInteractionEvent = false;
            }
        });
    }

    clearRadar(map: any) {
        if (!map) return;
        const state = getMapState(map);
        if (state.radarOwner !== this) return;
        state.radarOwner = null;
        const request = ++state.radarRequest;
        return queueRadarTask(state, async () => {
            if (request !== state.radarRequest || state.radarOwner) return;
            await Promise.resolve(map.removeLayer("map-radar"));
        });
    }

    clear() {
        const task = this.clearRadar(this.emap);
        this.disposeMenu();
        this.$timer.clearInterval(this, this.id);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        return task;
    }

    flyLayer(id: string, para?: any) {
        if (!id) {
            console.error("对应gis交互id有误!", id);
            return;
        }
        this.emap.flyToLayerElement(this.layerName, id, para);
    }

    paramInteraction: any = {};

    showActiveLayer() {
        this.onMapSearchAround();
    }

    hideActiveLayer() {
        this.offMapSearchAround();
        this.clear();
    }

    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerShow() {
        this.layerControl(true);
    }
    layerHide() {
        this.layerControl(false);
    }

    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
    }

    layerFocus() {
        const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
        const { x, y } = this.paramInteraction;
        this.emap.centerAndZoom(x, y, center2d[2]);
    }
    //图层请求数据
    layerRequest() {
        const awaken = this.options.awaken;
        if (!this.isShow && awaken !== "open") {
            // 此时雷达并没有展示，则不会进行后续逻辑
            console.log("地图上并没有扫描雷达");
            return;
        }
        if (!this.isShow) {
            this.onMapSearchAround();
            this.isShow = true;
        }
        this.showRadar(true);
    }

    centerAndZoom(x: number, y: number) {
        this.emap.centerAndZoom(x, y);
    }

    createMenuComponent(evt: any) {
        this.disposeMenu();
        const btnStyleOpt = this.options?.btnStyle || {};
        const btnStyle: { [key: string]: string } = {
            btnText: btnStyleOpt?.btnText || "搜周边",
            fillColor: btnStyleOpt?.fillColor || "#FFFFFFFF",
            fontWeight: btnStyleOpt?.fontWeight,
            fontSize: btnStyleOpt?.fontSize || "20"
        };
        let component: any = Vue.extend(SearchAroundMenu as any);
        this.component = new component({
            propsData: {
                btnStyle,
                ownerId: this.id,
                sourceMap: this.emap,
                ownerToken: this.menuOwnerToken
            }
        });
        this.component.$mount();
        this.showMenuWindow(evt);
    }

    showMenuWindow(evt: any) {
        this.eleTemp = document.createElement("div");
        this.eleTemp.style.cssText = "position:fixed;z-index:-999;visibility:hidden;white-space:nowrap";
        this.eleTemp.appendChild(this.component.$el);
        document.body.appendChild(this.eleTemp);

        const infoContent = document.createElement("div");
        this.domId = `infowindow2d_SearchAroundMenu_${this.menuOwnerToken}`;
        infoContent.setAttribute("id", this.domId);
        infoContent.style.width = `${this.component.$el.clientWidth}px`;
        infoContent.style.height = `${this.component.$el.clientHeight}px`;

        let offsetX: number = 0,
            offsetY: number = 0;
        offsetX += this.component.$el.clientWidth / 2;
        offsetY -= this.component.$el.clientHeight / 2;

        const param = {
            id: this.id,
            x: evt.args[0]?.mapPoint?.x,
            y: evt.args[0]?.mapPoint?.y,
            title: "",
            content: infoContent,
            size: null,
            options: {
                offsetY,
                offsetX
            }
        };
        this.emap.showInfoWindowEx(param);
        this.getDomWait();
    }

    getDomWait() {
        const self = this;
        this.$timer.setInterval(
            this,
            this.id,
            async () => {
                self.dom = document.getElementById(self.domId);
                if (self.dom) {
                    self.$timer.clearInterval(self, self.id);
                    self.dom.appendChild(self.component.$el);
                    self.eleTemp.remove();
                }
            },
            50
        );
    }

    onMapSearchAroundMenu(evt: any, sourceMap: any) {
        if (!this.isActiveMap(sourceMap)) return;
        this.rightClickXY.lon = evt.args[0]?.mapPoint?.x;
        this.rightClickXY.lat = evt.args[0]?.mapPoint?.y;
        this.createMenuComponent(evt);
    }

    onMapSearchAroundClick(evt: any, sourceMap: any) {
        if (!this.options.enableLeftClick || !this.isActiveMap(sourceMap)) return;
        const mapPoint = evt?.args?.[0]?.mapPoint;
        const x = mapPoint?.x;
        const y = mapPoint?.y;
        if (x === undefined || x === null || y === undefined || y === null) return;
        this.isInteractionEvent = false;
        this.paramInteraction = merge({}, this.paramInteraction, { x, y });
        this.emap.hideInfoWindowEx(this.id);
        this.showRadar();
    }

    onMenuClick(ownerId: string, sourceMap: any, ownerToken: string) {
        if (String(ownerId) !== String(this.id) || ownerToken !== this.menuOwnerToken || !this.isActiveMap(sourceMap)) return;
        this.isInteractionEvent = false;
        this.paramInteraction = merge({}, this.paramInteraction, { x: this.rightClickXY.lon, y: this.rightClickXY.lat });
        this.showRadar();
        this.emap.hideInfoWindowEx(this.id);
    }

    onMapSearchAround() {
        if (this.isTornDown) return;
        this.searchAroundEnabled = true;
        if (!this.emap) return;
        this.activate();
        if (this.menuSubscribed) return;
        this.menuSubscribed = true;
        this.$bus.$on("SearchAroundMenu", this.onMapSearchAroundMenu, this);
        this.$bus.$on("SearchAroundClick", this.onMapSearchAroundClick, this);
        this.$bus.$on("menuClick", this.onMenuClick, this);
    }

    offMapSearchAround(map: any = this.emap) {
        this.searchAroundEnabled = false;
        if (map) {
            const enabled = getMapState(map).enabledSearchAround;
            const index = enabled.indexOf(this);
            if (index !== -1) enabled.splice(index, 1);
        }
        this.disposeMenu(map);
        if (!this.menuSubscribed) return;
        this.menuSubscribed = false;
        this.$bus.$off("SearchAroundMenu", this.onMapSearchAroundMenu, this);
        this.$bus.$off("SearchAroundClick", this.onMapSearchAroundClick, this);
        this.$bus.$off("menuClick", this.onMenuClick, this);
    }

    onEventBus() {
        if (this.id) {
            this.listenBus(this.id, (active: any, state: InteractWithLayerOptions) => {
                this.switchLogic = state.switchLogic;
                this.isInteractionEvent = false;
                if (isBoolean(active)) this.layerControl(active);
                else this.layerInteration(active);
            });
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.listenBus(item.id, (info: any, other: any) => {
                this.isInteractionEvent = true;
                this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                    if (Array.isArray(objValue)) {
                        return srcValue;
                    }
                });
                if (other && item.layerDownstreamAction !== "layerFocus") {
                    (<any>this)?.[other.layerOnType]?.();
                } else {
                    (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                    // 兼容旧版图层交互
                    if (!(<any>this)[item.layerDownstreamAction]) this.layerControl(!this.isShow);
                }
            });
        });
    }

    activate() {
        if (!this.emap || this.isTornDown) return;
        const enabled = getMapState(this.emap).enabledSearchAround;
        const previous = enabled[enabled.length - 1];
        if (previous && previous !== this) previous.disposeMenu();
        const index = enabled.indexOf(this);
        if (index !== -1) enabled.splice(index, 1);
        enabled.push(this);
    }

    listenBus(name: string, callback: (...args: any[]) => void) {
        this.eventBusHandlers.push({ name, callback });
        this.$bus.$on(name, callback, this);
    }

    disposeMenu(map: any = this.emap) {
        map?.hideInfoWindowEx(this.id);
        this.$timer.clearInterval(this, this.id);
        this.component?.$destroy?.();
        this.eleTemp?.remove?.();
        this.component = "";
        this.eleTemp = "";
        this.dom = null;
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.isTornDown = true;
        this.offMapSearchAround();
        this.clear();
        this.eventBusHandlers.forEach(({ name, callback }) => this.$bus.$off(name, callback, this));
        this.eventBusHandlers = [];
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

SearchAroundXZ2d.staticData = data;
SearchAroundXZ2d.staticConfig = settings;
SearchAroundXZ2d.staticInteraction = interaction;
SearchAroundXZ2d.getConfigs = getConfigs;

export default SearchAroundXZ2d;
