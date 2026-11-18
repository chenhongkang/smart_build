import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isEqual, max, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import { getInteraction, getmappingPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import interaction from "./config/interaction.json";
import Services from "./services";
import "./index.scss";
import { AirportDeviceDetail, Domain, DroneDeviceDetail, FlyAreaData, FlyAreaItems } from "./interface";
import { watch } from "vue";

interface LayerState {
    id: string;
    state: boolean;
    type: "LAYER" | "SUBLAYER";
}

interface BtnGroup {
    id: string;
    label: string;
    dataApi: string[];
    layerGroup: string[]; // 存储当前组下所有图层名
    select: boolean;
    enabled: boolean;
    useStaticGroup: boolean;
    dynamicGroupApi: string;
    staticGroup: TreeGroup[];
}

interface TreeGroupItem {
    id: string;
    label: string;
    value: boolean;
    count?: number;
    showIcon?: boolean;
    iconColor?: string;
    api?: string;
}

interface TreeGroup {
    id: string;
    label: string;
    column: number;
    rowCount: number;
    api?: string;
    childDefaultValue?: boolean;
    children: TreeGroupItem[];
    // 展示用
    showCheckbox?: boolean;
    indeterminate?: boolean;
    checked?: boolean;
}

interface CacheDataItem {
    [key: string]: any;
    assort: string;
    status: string;
    group: string;
    data: any;
    type: string;
}

interface DeviceCacheData {
    type: string;
    sagId?: string; //设施id
    deviceSn?: string; //无人机和机场用sn
    data: any;
}

interface RouteCacheData {
    deviceSn: string;
    data: any;
}

interface TraceCacheData {
    x: number;
    y: number;
    z: number;
    timeStamp: number;
}

interface AreaFilterConditions {
    [Key: string]: string[];
    status: string[];
    assort: string[];
    group: string[];
    grid: string[];
}

enum DeviceType {
    AIRPORT = "airport",
    DRONE = "drone",
    Base5G = "171cd6f7620a4444b930c79089a160c7",
    ADS = "b56db1580d4b454e838bff0e7f262ece",
    AOA = "818a71585fc241b4b6ce2e30f824b3af",
    RId = "0cac3ddd66a343599686c00e81b32338"
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class XKLayerTreeDetail extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    filter: string = "";
    foucusInteration: boolean = false;

    layerName?: string = undefined;
    clickEventName?: string = undefined;
    createMode: boolean = this.$route.name !== "view";
    expandContent: boolean = true;

    btnGroups: BtnGroup[] = [];
    airTreeGroups: TreeGroup[] = [];
    deviceTreeGroups: TreeGroup[] = [];
    infoTreeGroups: TreeGroup[] = [];

    curGroupId: string = "";
    curFocus: string = "";
    curDroneUrl: string = "";
    droneIntervalTime: number = 2; //单位秒
    droneInterval?: number;

    areaFilterConditions: AreaFilterConditions = {
        status: [],
        assort: [],
        group: [],
        grid: []
    };
    deviceFilterCondition: string[] = []; // 独立关系，只需要筛选设备类型
    cacheData: CacheDataItem[] = [];
    deviceCacheMap: Record<string, DeviceCacheData[]> = {};
    deviceAreaCacheData: DeviceCacheData[] = [];
    deviceSphereData: DeviceCacheData[] = [];
    deviceCircleData: DeviceCacheData[] = [];
    RouteCacheData: RouteCacheData[] = [];
    traceCacheData: Record<string, { bGrid: boolean; data: TraceCacheData[] }> = {}; // 存储所有无人机轨迹点

    //固定图层名
    routeLayerName = "xk_sa_route";

    // hook使用
    fenceEnabled: boolean = false;
    qingbaoLayerVisible: any = {};
    droneVisible: boolean = false;

    @Watch("expandContent")
    onExpandChange(newVal: boolean) {
        this.$emit("toggle-expand", newVal);
    }

    toggleExpand() {
        this.expandContent = !this.expandContent;
    }

    constructor() {
        super();
        this.layerName = `wukong-${this.id}`;
        this.clickEventName = `showXKLayerTree${this.layerName}`;
    }

    created() {
        this.onEventBus();
    }

    async beforeDestroy() {
        const layers = (await this.emap?.getAllLayers()) as Array<any>;
        for (const layer of layers) {
            await layer.destroy();
        }
        clearInterval(this.droneInterval);
        this.droneInterval = undefined;
    }

    @Watch("areaFilterConditions", { deep: true })
    async onFilterChange() {
        const drawPolygonData: {
            type: string;
            features: any[];
        } = {
            type: "FeatureCollection",
            features: []
        };
        this.cacheData.forEach(item => {
            if (this.areaFilterConditions.group.includes(item.group)) {
                // 修改status显示的数量
                if (this.areaFilterConditions.status.includes(item.status)) {
                    // 修改assort显示的内容
                    if (this.areaFilterConditions.assort.includes(item.assort)) {
                        drawPolygonData.features.push(item.data);
                    }
                }
            }
        });
        // group发生变化时修改status和assort显示数量
        if (this.areaFilterConditions.group.length > 0) {
            // 筛选出所有符合条件的group数据
            const allStatusData = this.cacheData.filter(item => this.areaFilterConditions.group.includes(item.group));
            this.airTreeGroups[1].children.forEach(item => {
                // 更新status分组数值
                item.count = allStatusData.filter(data => data.status === item.id).length;
            });

            if (this.areaFilterConditions.status.length > 0) {
                // 筛选出所有符合条件的status数据
                const allAssortData = allStatusData.filter(item => this.areaFilterConditions.status.includes(item.status));
                this.airTreeGroups[2].children.forEach(item => {
                    // 更新assort分组数值
                    item.count = allAssortData.filter(data => data.assort === item.id).length;
                });
            } else {
                // 清空所有assort分组数值
                this.airTreeGroups[2].children.forEach(item => {
                    item.count = 0;
                });
            }
        } else {
            // 清空所有status和assort分组数值
            this.airTreeGroups[1].children.forEach(item => {
                item.count = 0;
            });
            this.airTreeGroups[2].children.forEach(item => {
                item.count = 0;
            });
        }
        this.airTreeGroups.forEach(item => {
            item.indeterminate = item.children.filter(child => !child.value).length > 0 && item.children.filter(child => child.value).length > 0;
            item.checked = item.children.filter(child => !child.value).length === 0;
        });

        if (drawPolygonData.features.length > 0) {
            await this.drawRegion(drawPolygonData, "xk_sa_flyarea");
            if (this.areaFilterConditions.grid.length > 0) await this.drawBeidouGrid([116.340703, 37.43431, 0], drawPolygonData);
            else await this.clearLayer("beiDouGridTestLayer");
        } else {
            await this.clearLayer("xk_sa_flyarea");
            await this.clearLayer("beiDouGridTestLayer");
        }
    }

    @Watch("deviceFilterCondition")
    async onDeviceFilterChange() {
        // 绘制机场及范围
        if (!this.deviceFilterCondition.includes(DeviceType.AIRPORT)) {
            // 取消勾选机场清空范围
            this.clearLayer("xk-airport-circle");
            this.clearLayer("xk_airport_marker");
        } else {
            const data = this.deviceCacheMap[DeviceType.AIRPORT].map(item => item.data);
            this.drawMarker(data, "xk_airport_marker");
        }

        // 绘制无人机以及轨迹
        if (this.deviceFilterCondition.includes(DeviceType.DRONE)) {
            this.droneVisible = true;
            const data = this.deviceCacheMap[DeviceType.DRONE].map(item => item.data);
            this.drawMarker(data, "xk_drone_marker");
            for (const device in this.traceCacheData) {
                await this.showLayer(`xk_${device}_trace`);
                await this.showLayer(`xk_${device}_grid`);
            }
            if (!this.droneInterval) {
                this.droneInterval = setInterval(() => {
                    this.updateUavInfo();
                }, this.droneIntervalTime * 1000);
            }
        } else {
            if (this.droneInterval) {
                clearInterval(this.droneInterval);
                this.droneInterval = undefined;
            }
            this.clearLayer("xk_drone_marker");
            this.droneVisible = false;
            for (const device in this.traceCacheData) {
                await this.hideLayer(`xk_${device}_trace`);
                await this.hideLayer(`xk_${device}_grid`);
            }
        }

        // 绘制ADS
        if (this.deviceFilterCondition.includes(DeviceType.ADS)) {
            const data = this.deviceCacheMap[DeviceType.ADS].map(item => item.data);
            this.drawMarker(data, "xk_ads_marker");
        } else {
            this.clearLayer("xk_ads_marker");
        }

        // 绘制5G
        if (this.deviceFilterCondition.includes(DeviceType.Base5G)) {
            const data = this.deviceCacheMap[DeviceType.Base5G].map(item => item.data);
            this.drawMarker(data, "xk_5G_marker");
            // 绘制扫描区域
            const drawAreaData: {
                type: string;
                features: any[];
            } = {
                type: "FeatureCollection",
                features: this.deviceAreaCacheData.filter(item => this.deviceFilterCondition.includes(item.type)).map(item => item.data)
            };
            const layer = await this.emap?.getLayer(`xk_device_area`);
            if (layer) {
                await layer.show();
            } else {
                if (drawAreaData.features.length > 0) await this.drawDeviceArea(drawAreaData, "xk_device_area");
            }
        } else {
            this.clearLayer("xk_5G_marker");
            this.clearLayer("xk_device_area");
        }

        // 绘制AOA
        if (this.deviceFilterCondition.includes(DeviceType.AOA)) {
            const data = this.deviceCacheMap[DeviceType.AOA].map(item => item.data);
            this.drawMarker(data, "xk_aoa_marker");
            // 绘制球体扫描
            for (const item of this.deviceSphereData) {
                await this.drawADSScan(item.data, `xk_device_${item.sagId}`);
            }
        } else {
            for (const item of this.deviceSphereData) {
                this.clearLayer(`xk_device_${item.sagId}`);
            }
            this.clearLayer("xk_aoa_marker");
        }
        // 绘制remoteId
        if (this.deviceFilterCondition.includes(DeviceType.RId)) {
            const data = this.deviceCacheMap[DeviceType.RId].map(item => item.data);
            this.drawMarker(data, "xk_remoteId_marker");
            for (const item of this.deviceCircleData) {
                const layer = await this.emap?.getLayer(`xk_device_${item.sagId}`);
                if (layer) {
                    await layer.show();
                    continue;
                }
                await this.drawCircle(item.data.center, item.data.radius, `xk_device_${item.sagId}`, "rgba(119, 71, 234, 0.8)");
            }
        } else {
            for (const item of this.deviceCircleData) {
                this.clearLayer(`xk_device_${item.sagId}`);
            }
            this.clearLayer("xk_remoteId_marker");
        }
        this.deviceTreeGroups.forEach(item => {
            const indeterminate = item.children.filter(child => !child.value).length > 0 && item.children.filter(child => child.value).length > 0;
            this.$set(item, "indeterminate", indeterminate);
            const checked = item.children.filter(child => !child.value).length === 0;
            this.$set(item, "checked", checked);
        });
    }

    @Watch("isShow")
    showChange() {
        const layerInfo: LayerState = {
            id: this.id,
            state: this.isShow,
            type: "LAYER"
        };
        this.layerStateChange(layerInfo);
    }

    // 和config一起发生改变
    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.createMode && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    async onCardData() {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        this.airTreeGroups = [];
        await this.dealTreeItems();
    }

    @Watch("curGroupId")
    onCurLabelChange(newVal: string) {
        this.btnGroups.forEach((item, idx) => {
            this.$set(this.btnGroups[idx], "select", item.id === newVal);
        });
    }

    // 多接口每个列单独发请求
    async dealDeviceTree(target: BtnGroup) {
        const defaultFilter = [];
        for (const group of target.staticGroup) {
            const url = group.api || target.dataApi[0];
            if (group.id === "perception") {
                const dynamicFilter: string[] = [];
                const dynamicFilterName: string[] = [];
                const res = await Services.getDeviceItems<FlyAreaData[]>(url, "FACILITY");
                // 缓存数据并处理动态过滤条件
                res.data.forEach(item => {
                    if (!dynamicFilter.includes(item.saTypeId)) {
                        dynamicFilter.push(item.saTypeId);
                        dynamicFilterName.push(item.satName);
                    }
                    if (item.saRangeType === "01" || item.saRangeType === "02") {
                        const coordinates = item.saGeojsonData;
                        const normalizedCoordinates = this.normalizeToArray(coordinates);
                        if (!this.deviceCacheMap[item.saTypeId]) this.deviceCacheMap[item.saTypeId] = [];
                        this.deviceCacheMap[item.saTypeId].push({
                            type: item.saTypeId,
                            data: {
                                symbolType: item.saTypeId,
                                x: normalizedCoordinates[1],
                                y: normalizedCoordinates[0],
                                name: item.satName,
                                properties: {
                                    ...item,
                                    radius: normalizedCoordinates.length > 2 ? normalizedCoordinates[2] : 0
                                }
                            }
                        });
                        if (item.saTypeId === DeviceType.AOA) {
                            this.deviceSphereData.push({
                                type: item.saTypeId,
                                sagId: item.saId,
                                data: {
                                    center: [normalizedCoordinates[1], normalizedCoordinates[0]],
                                    radius: normalizedCoordinates.length > 2 ? normalizedCoordinates[2] : 0
                                }
                            });
                        }
                        if (item.saTypeId === DeviceType.RId) {
                            this.deviceCircleData.push({
                                type: item.saTypeId,
                                sagId: item.saId,
                                data: {
                                    center: [normalizedCoordinates[1], normalizedCoordinates[0]],
                                    radius: normalizedCoordinates.length > 2 ? normalizedCoordinates[2] : 0
                                }
                            });
                        }
                    } else if (item.saRangeType === "00") {
                        const coordinates = item.saGeojsonData;
                        const normalizedCoordinates = this.normalizeTo2DArray(coordinates).map(point => {
                            return [point[1], point[0], item.saMaxAltitude];
                        });
                        // 手动闭合面
                        if (
                            normalizedCoordinates[0][0] !== normalizedCoordinates[normalizedCoordinates.length - 1][0] ||
                            normalizedCoordinates[0][1] !== normalizedCoordinates[normalizedCoordinates.length - 1][1]
                        ) {
                            normalizedCoordinates.push(normalizedCoordinates[0]);
                        }
                        const features = {
                            type: "Feature",
                            geometry: {
                                type: "Polygon",
                                coordinates: [normalizedCoordinates]
                            },
                            properties: {
                                type: item.saTypeId,
                                name: item.saName,
                                airStatus: item.saControl,
                                thickness: item.saMaxAltitude - item.saMinAltitude,
                                // thickness: 0,
                                heightOffset: item.saMinAltitude,
                                altitudeThreshold: item.saMaxAltitude,
                                ...item
                            }
                        };
                        const cacheItem: CacheDataItem = {
                            assort: item.saAssort,
                            status: item.saControl,
                            data: features,
                            group: item.sagName,
                            type: item.saTypeId
                        };
                        this.deviceAreaCacheData.push(cacheItem);
                    }
                });

                // 处理目录树
                this.deviceTreeGroups.push({
                    ...group,
                    rowCount: Math.max(dynamicFilter.length, 4),
                    children: dynamicFilter.map((type: string, index: number) => ({
                        id: type,
                        label: dynamicFilterName[index],
                        value: group.childDefaultValue || false,
                        count: this.deviceCacheMap[type]?.length,
                        showCount: true,
                        showIcon: false
                    }))
                });
                group.childDefaultValue && defaultFilter.push(...dynamicFilter);
            } else if (group.id === DeviceType.AIRPORT) {
                const res = await Services.getAirportAndDroneInfo(url);
                const deviceList = ((res as unknown) as { result: AirportDeviceDetail[] }).result;
                let airportCount = 0;
                deviceList.forEach(item => {
                    if (item.domain !== Domain.Airport) {
                        return;
                    }
                    const airport = {
                        type: "airport",
                        data: {
                            symbolType: "airport",
                            x: item.longitude,
                            y: item.latitude,
                            name: item.nickName,
                            properties: {
                                ...item,
                                radius: item.useRange
                            }
                        }
                    };
                    airportCount++;
                    if (!this.deviceCacheMap[DeviceType.AIRPORT]) this.deviceCacheMap[DeviceType.AIRPORT] = [];
                    this.deviceCacheMap[DeviceType.AIRPORT].push(airport);
                });
                this.deviceTreeGroups.push({
                    ...group,
                    children: group.children.map((item: any) => ({
                        ...item,
                        count: airportCount
                    }))
                });
                defaultFilter.push(...group.children.filter(item => item.value).map(item => item.id));
            } else {
                this.curDroneUrl = url;
                const res = await Services.getAirportAndDroneInfo(url);
                const deviceList = ((res as unknown) as { result: AirportDeviceDetail[] }).result;
                let uavCount = 0;
                deviceList.forEach(device => {
                    device.uavs.forEach(item => {
                        if (item.domain !== Domain.Drone) {
                            return;
                        }
                        const uav = {
                            type: "drone",
                            data: {
                                id: item.deviceSn,
                                symbolType: item.modeCode > 0 ? "drone" : "droneOffline",
                                x: item.longitude,
                                y: item.latitude,
                                z: item.elevation ?? 0,
                                name: item.nickName,
                                properties: {
                                    ...item
                                }
                            }
                        };
                        if (!this.deviceCacheMap[DeviceType.DRONE]) this.deviceCacheMap[DeviceType.DRONE] = [];
                        this.deviceCacheMap[DeviceType.DRONE].push(uav);
                        uavCount++;
                    });
                });
                this.deviceTreeGroups.push({
                    ...group,
                    children: group.children.map((item: any) => ({
                        ...item,
                        count: uavCount
                    }))
                });
                defaultFilter.push(...group.children.filter(item => item.value).map(item => item.id));
            }
        }
        this.deviceFilterCondition.push(...defaultFilter);
    }

    tmpCount = 0;
    async updateUavInfo() {
        if (!this.curDroneUrl) {
            return;
        }
        if (!this.deviceFilterCondition.includes(DeviceType.DRONE)) {
            return;
        }
        const res = await Services.getAirportAndDroneInfo(this.curDroneUrl);
        const deviceList = ((res as unknown) as { result: AirportDeviceDetail[] }).result;
        this.tmpCount++;
        deviceList.forEach(device => {
            device.uavs.forEach((item: DroneDeviceDetail) => {
                if (item.domain !== Domain.Drone) {
                    return;
                }

                if (item.modeCode < 0) {
                    // 无人机离线，修改样式为离线状态
                    this.setElementsStyle([item.deviceSn], "xk_drone_marker", "droneOffline");
                    // 对应轨迹数据清空
                    this.traceCacheData[item.deviceSn] = { bGrid: false, data: [] };
                    // 地图清除轨迹图层
                    this.clearLayer(`xk_${item.deviceSn}_trace`);
                    this.clearLayer(`xk_${item.deviceSn}_grid`);
                } else if (item.modeCode === 0) {
                    // 无人机空闲，修改撒点样式为在线状态
                    this.setElementsStyle([item.deviceSn], "xk_drone_marker", "drone");
                    // 清空对应轨迹
                    this.traceCacheData[item.deviceSn] = { bGrid: false, data: [] };
                    // 地图清除轨迹图层
                    this.clearLayer(`xk_${item.deviceSn}_trace`);
                    this.clearLayer(`xk_${item.deviceSn}_grid`);
                } else {
                    const lon = item.longitude;
                    const lat = item.latitude;
                    const alt = item.elevation ?? 0;

                    this.setElementsStyle([item.deviceSn], "xk_drone_marker", "droneOffline");
                    // 修改无人机图标位置为离线，使用轨迹
                    // setTimeout(() => {
                    //     this.updatePointPos("xk_drone_marker", item.deviceSn, [lon, lat, alt], this.droneIntervalTime);
                    // }, this.droneIntervalTime * 1000);
                    if (!this.deviceFilterCondition.includes(DeviceType.DRONE)) {
                        return;
                    }
                    if (this.traceCacheData[item.deviceSn]) {
                        this.traceCacheData[item.deviceSn].data.push({
                            x: lon,
                            y: lat,
                            z: alt,
                            timeStamp: Date.now()
                        });
                    } else {
                        this.traceCacheData[item.deviceSn] = {
                            bGrid: false,
                            data: [
                                {
                                    x: lon,
                                    y: lat,
                                    z: alt,
                                    timeStamp: Date.now()
                                }
                            ]
                        };
                    }
                }
            });
        });
        // this.drawTracePoint();
        // this.drawTraceLine();
        await this.drawRealTrace();
    }

    async dealFlyAreaTree(target: BtnGroup) {
        // 20251121 由于设计发生变动，空域分组单独提取出组件，此时预留下来分组逻辑，避免后续设计再次变动
        // 使用静态分组
        if (target.staticGroup[0] && target.staticGroup[0].children) {
            const statusList = target.staticGroup[0].children.filter(item => item.value).map((item: any) => item.id);
            const assortList = target.staticGroup[1].children.filter(item => item.value).map((item: any) => item.id);
            const dynamicFilter = await this.getAllFlyAreaData(target);
            this.airTreeGroups.push({
                id: "group",
                label: "空域分组",
                column: 1,
                rowCount: Math.max(dynamicFilter.length, 4),
                children: dynamicFilter.map((group: string) => {
                    return {
                        id: group,
                        label: group === "null" ? "未分组" : group,
                        value: true,
                        count: this.calFilterCount(["group"], group),
                        showCount: true,
                        showIcon: false
                    };
                })
            });
            target.staticGroup.forEach((group: TreeGroup) => {
                this.airTreeGroups.push({
                    ...group,
                    rowCount: Math.max(Math.ceil(group.children.length / (group.column ?? 1)), 4)
                });
            });
            this.areaFilterConditions.group = ["null"]; // 初始化勾选所有分组
            this.areaFilterConditions.status = statusList; // 初始化勾选所有状态
            this.areaFilterConditions.assort = assortList; // 初始化勾选所有分类
            const routeGroup = target.staticGroup.find(group => group.id === "route");
            if (routeGroup)
                for (const route of routeGroup.children) {
                    if (!route.api) return;
                    const featureCollection = await this.deaRouteData(route.api);
                    route.count = featureCollection.features.length;
                    if (!route.value) continue;
                    this.drawRoute(featureCollection, this.routeLayerName);
                }
        }
    }

    async deaRouteData(url: string) {
        // 航路航线统一当航线处理，高度使用最低高度
        const routeData = await Services.getDeviceItems<FlyAreaData[]>(url, "ROUTE");
        const featureCollection: any = {
            type: "FeatureCollection",
            features: []
        };
        routeData.data.forEach(item => {
            if (!item.saGeojsonData) return;
            const formatData = this.normalizeTo2DArray(item.saGeojsonData);
            featureCollection.features.push({
                type: "Feature",
                geometry: {
                    type: "LineString",
                    coordinates: formatData.map((pos: number[]) => [pos[1], pos[0], item.saMaxAltitude])
                },
                properties: {
                    name: item.saName
                }
            });
        });
        return featureCollection;
    }

    onCheckAreaAll(e: any, group: TreeGroup) {
        group.checked = e.target.checked;
        group.indeterminate = false;
        group.children.forEach(item => {
            // item.value = e.target.checked;
            this.onChangeLayerItem(e, group.id, item);
        });
    }

    async onChangeLayerItem(e: any, groupId: string, item: TreeGroupItem) {
        item.value = e.target.checked;
        await this.closeInfoWindow();
        if (this.curGroupId === "airspace") {
            if (this.areaFilterConditions[groupId])
                if (item.value) {
                    this.areaFilterConditions[groupId].push(item.id);
                } else {
                    this.areaFilterConditions[groupId] = filter(this.areaFilterConditions[groupId], (id: string) => id !== item.id);
                }
            else {
                if (item.id === "route") {
                    if (item.value) {
                        const featureCollection = await this.deaRouteData(item.api!);
                        //console.log("🚀 ~ XKLayerTreeDetail ~ onChangeLayerItem ~ routeData:", routeData);
                        this.drawRoute(featureCollection, this.routeLayerName);
                    } else {
                        await this.clearLayer(this.routeLayerName);
                    }
                }
            }
        } else if (this.curGroupId === "facility") {
            if (item.value) {
                this.deviceFilterCondition.push(item.id);
            } else {
                this.deviceFilterCondition = filter(this.deviceFilterCondition, (id: string) => id !== item.id);
            }
        } else if (this.curGroupId === "information") {
            this.fenceEnabled = item.value;
            const dCache: any = {};
            this.infoTreeGroups.forEach(element => {
                element.children.forEach(cEl => {
                    dCache[cEl.id] = cloneDeep(cEl);
                });
            });
            this.qingbaoLayerVisible = dCache;
            // console.log("🚀 ~ XKLayerTreeDetail ~ onChangeLayerItem ~ this.fenceEnabled:", this.fenceEnabled);
        }
    }

    getLayer() {
        return this.infoTreeGroups;
    }

    onChangeSwitch(target: BtnGroup) {
        if (!target.enabled) return;
        this.curGroupId = target.id;
        // this.btnGroups.forEach((item, idx) => {
        //     this.$set(this.btnGroups[idx], "select", item === target);
        // });
    }

    calFilterCount(filterNames: string[], filterValue: string) {
        let count = 0;
        this.cacheData.forEach(item => {
            let conditions = 0;
            filterNames.forEach(filterName => {
                if (item[filterName] === filterValue) {
                    conditions++;
                }
            });
            if (conditions === filterNames.length) {
                count++;
            }
        });
        return count;
    }

    normalizeTo2DArray(input: any): any[][] {
        // 如果是字符串，尝试 JSON 解析
        if (typeof input === "string") {
            try {
                input = JSON.parse(input);
            } catch {
                return [];
            }
        }

        const result: any[][] = [];
        const toNumber = (v: any): number => Number(v);

        function traverse(val: any) {
            if (!Array.isArray(val)) return;

            // 如果当前就是二维数组中最底层的一个点：[x,y]
            if (val.length >= 2 && !isNaN(toNumber(val[0])) && !isNaN(toNumber(val[1]))) {
                result.push([toNumber(val[0]), toNumber(val[1])]);
                return;
            }

            // 否则递归展开
            val.forEach(item => traverse(item));
        }

        traverse(input);
        return result;
    }

    normalizeToArray(input: any): number[] {
        if (typeof input === "string") {
            try {
                input = JSON.parse(input);
            } catch {
                return [];
            }
        }
        if (Array.isArray(input)) {
            return input.map((number: any) => {
                if (!isNaN(Number(number))) {
                    return Number(number);
                } else return 0;
            });
        } else {
            return [];
        }
    }

    generateCircle(lng: number, lat: number, radiusMeters: number, points = 64, close = true): [number, number][] {
        const R = 6378137; // 地球半径（m，WGS84 近似）
        const toRad = (deg: number) => (deg * Math.PI) / 180;
        const toDeg = (rad: number) => (rad * 180) / Math.PI;

        const latRad = toRad(lat);
        const lngRad = toRad(lng);
        const angularDistance = radiusMeters / R; // δ

        const coords: [number, number][] = [];

        for (let i = 0; i < points; i++) {
            const bearing = (2 * Math.PI * i) / points; // θ，从 0 到 2π

            // 球面目的地点公式：
            // φ2 = asin( sinφ1 * cosδ + cosφ1 * sinδ * cosθ )
            const sinLat2 = Math.sin(latRad) * Math.cos(angularDistance) + Math.cos(latRad) * Math.sin(angularDistance) * Math.cos(bearing);
            const lat2 = Math.asin(sinLat2);

            // λ2 = λ1 + atan2( sinθ * sinδ * cosφ1, cosδ − sinφ1 * sinφ2 )
            const y = Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(latRad);
            const x = Math.cos(angularDistance) - Math.sin(latRad) * Math.sin(lat2);
            const lng2 = lngRad + Math.atan2(y, x);

            coords.push([toDeg(lng2), toDeg(lat2)]);
        }

        if (close && coords.length > 0) {
            // 保证闭合（GeoJSON 要求）
            coords.push([coords[0][0], coords[0][1]]);
        }

        return coords;
    }

    async getAllFlyAreaData(target: BtnGroup) {
        const dynamicFilter: string[] = [];
        this.cacheData = [];
        const res = await Services.getFlyAreaData<FlyAreaData[]>(target.dataApi[0]);
        res.data.forEach(area => {
            if (area.sagName === null) area.sagName = "null";
            if (!dynamicFilter.includes(area.sagName)) dynamicFilter.push(area.sagName);
            if (area.saRangeType === "00" || area.saRangeType === "03") {
                // 多边形
                const coordinates = this.normalizeTo2DArray(area.saGeojsonData).map(point => {
                    return [point[1], point[0], area.saMaxAltitude];
                });
                // 手动闭合面
                if (coordinates[0][0] !== coordinates[coordinates.length - 1][0] || coordinates[0][1] !== coordinates[coordinates.length - 1][1]) {
                    coordinates.push(coordinates[0]);
                }
                const features = {
                    type: "Feature",
                    geometry: {
                        type: "Polygon",
                        coordinates: [coordinates]
                    },
                    properties: {
                        name: area.saName,
                        airStatus: area.saControl,
                        thickness: (area.saMaxAltitude - area.saMinAltitude) * 2,
                        heightOffset: area.saMinAltitude,
                        altitudeThreshold: area.saMaxAltitude,
                        ...area
                    }
                };
                const cacheItem: CacheDataItem = {
                    assort: area.saAssort,
                    status: area.saControl,
                    data: features,
                    group: area.sagName,
                    type: area.saRangeType
                };
                this.cacheData.push(cacheItem);
            } else if (area.saRangeType === "01") {
                // 圆
                let originData = area.saGeojsonData;
                if (typeof originData === "string") {
                    originData = JSON.parse(originData);
                }
                if (originData.length !== 3) {
                    return;
                }
                if (!isNaN(Number(originData[0])) && !isNaN(Number(originData[1])) && !isNaN(Number(originData[2]))) {
                    originData = [Number(originData[0]), Number(originData[1]), Number(originData[2])];
                } else {
                    console.error("圆形空域数据格式错误");
                    return;
                }
                const coordinates = this.generateCircle(originData[1], originData[0], originData[2]).map(point => {
                    return [point[0], point[1], area.saMaxAltitude];
                });
                const features = {
                    type: "Feature",
                    geometry: {
                        type: "Polygon",
                        coordinates: [coordinates]
                    },
                    properties: {
                        name: area.saName,
                        airStatus: area.saControl,
                        thickness: area.saMaxAltitude - area.saMinAltitude,
                        heightOffset: area.saMinAltitude,
                        ...area
                    }
                };
                const cacheItem: CacheDataItem = {
                    assort: area.saAssort,
                    status: area.saControl,
                    data: features,
                    group: area.sagName,
                    type: area.saRangeType,
                    thicknessType: "perInstance"
                };
                this.cacheData.push(cacheItem);
            } else {
                console.log("🚀 ~ XKLayerTreeDetail ~ getAllFlyAreaData ~ area:", area);
            }
        });
        return dynamicFilter;
    }

    async dealTreeItems() {
        this.btnGroups = cloneDeep(this.cardData);
        for (const item of this.btnGroups) {
            if (!item.enabled) continue;
            if (item.id === "airspace") {
                this.airTreeGroups = [];
                this.cacheData = [];
                await this.dealFlyAreaTree(item);
            } else if (item.id === "facility") {
                this.deviceTreeGroups = [];
                await this.dealDeviceTree(item);
            } else if (item.id === "information") {
                this.infoTreeGroups = item.staticGroup.map(group => {
                    return { ...group, rowCount: Math.max(group.children?.length, 4) };
                });
            }
            if (item.select) {
                this.curGroupId = item.id;
            }
        }
    }

    async getTreeLayerByName(layerName?: string) {
        if (!layerName) return undefined;
        return await this.emap?.getLayer(layerName);
    }

    async showLayer(layerName?: string) {
        const layer = await this.getTreeLayerByName(layerName);
        if (layer) {
            layer.show();
        }
    }

    isValidData(): boolean {
        if (!this.cardData) return false;
        // 数组
        if (Array.isArray(this.cardData)) {
            // 空
            if (this.cardData.length === 0) return false;
        }
        return true;
    }

    // 测试数据
    isStaticData() {
        return isEqual(this.cardData, this.data.cardData);
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    get normalStyle() {
        return this.config && getConfigs(this.config)?.normalStyle;
    }

    get advSettings() {
        return this.config && getConfigs(this.config)?.advSettings;
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    async closeInfoWindow() {
        const handle = await this.emap?.getGeoAnchorLayer("xk_sa_geoAnchor");
        await handle?.clearDom();
        await handle?.destroy();
    }

    clearInfoWindow() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        // forEach(infoWindowList, (item: any) => this.$popup.close(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    clickCb(evt: any) {
        const { x, y, height, properties, layerName } = evt;
        let info = {
            x,
            y,
            height,
            ...properties,
            layerName
        };
        let infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            this.getData(this.data, this.paramInteraction);
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearInfoWindow();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (active.id && this.init) {
            //防止图层未加载的情况定位
        }
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    layerReset() {
        //条件置空
        this.paramInteraction = {};
        this.filter = "";
        this.isShow ? this.layerShow() : this.layerHide();
    }
    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //图层请求数据
    layerRequest() {
        this.isShow = true;
        this.filter = this.paramInteraction?.filterString ?? "";
        this.getData(this.data, this.paramInteraction);
    }

    onEventBus() {
        // 导航同点
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (typeof active === "boolean") this.layerControl(active);
                    else this.layerInteration(active);
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.foucusInteration = false;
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

    //以下为地图函数
    async drawRegion(data: any, layerName: string) {
        const options = {
            layerName: layerName,
            dataSettings: {
                data,
                styleKey: "airStatus",
                heightOffsetKey: "heightOffset",
                thicknessKey: "thickness"
            },
            styleMapping: {
                default: {
                    surfaceStyle: {
                        color: "rgba(222, 67, 41, 0.3)"
                    }
                },
                "03": {
                    surfaceStyle: {
                        color: "rgba(219, 114, 70, 0.35)"
                    }
                },
                "02": {
                    surfaceStyle: {
                        color: "rgba(219, 114, 70, 0.35)"
                    }
                },
                "01": {
                    surfaceStyle: {
                        color: "rgba(210, 192, 114, 0.35)"
                    }
                },
                "00": {
                    surfaceStyle: {
                        color: "rgba(54, 175, 111, 0.35)"
                    }
                },
                focus: {
                    outlineStyle: {
                        color: "rgb(255, 255, 255)",
                        bloomIntensity: 3.2,
                        width: 5
                    }
                }
            },
            combinedOutlineStyle: {
                width: 1.5,
                color: "rgb(255, 255, 255)",
                heightOffset: undefined // 不指定，则使用thickness
            },
            advSettings: {
                perFrameLoading: false,
                enabledOutline: true,
                enabledCombinedOutline: false,
                surfaceType: "pureColor",
                perPositionHeight: false,
                heightOffsetType: "perInstance",
                thicknessType: "perInstance"
            }
        };
        const handle = await this.emap?.region(options);
        handle?.bindEvent("LEFT_CLICK", (e: any) => {
            if (!e) {
                this.closeInfoWindow();
                return;
            }
            handle.focus({ id: [e?.id] });
            if (e?.properties?.geoBoundingPositions) {
                const { east, north, west, south } = e.properties.geoBoundingPositions;
                const x = (east.longitude + west.longitude) / 2;
                const y = (north.latitude + south.latitude) / 2;
                const height = (north.height + south.height + east.height + west.height) / 4;
                this.clickCb({ ...e, x, y, height });
            }
        });
    }

    async drawDeviceArea(data: any, layerName: string) {
        if (!this.emap?.getLayer(layerName)) return;
        const options = {
            layerName: layerName,
            dataSettings: {
                data,
                // styleKey: "airStatus",
                heightOffsetKey: "heightOffset",
                thicknessKey: "thickness"
            },
            styleMapping: {
                default: {
                    surfaceStyle: {
                        color: "rgba(226, 144, 21, 0.35)"
                    }
                },
                focus: {
                    outlineStyle: {
                        color: "rgb(0,199,255,1)",
                        bloomIntensity: 3.2
                    }
                }
            },
            combinedOutlineStyle: {
                width: 1,
                color: "rgb(255, 255, 255)",
                heightOffset: undefined // 不指定，则使用thickness
            },
            advSettings: {
                perFrameLoading: false,
                enabledOutline: false,
                enabledCombinedOutline: false,
                surfaceType: "pureColor",
                perPositionHeight: false,
                heightOffsetType: "perInstance",
                thicknessType: "perInstance"
            }
        };
        const handle = await this.emap?.region(options);
    }

    async drawRoute(data: any, layerName: string) {
        const options = {
            layerName,
            dataSettings: {
                data
            },
            styleMapping: {
                default: {
                    color: "rgba(0,150,255, 0.5)",
                    trailColor: "rgba(0,150,255, 0.5)",
                    bloomIntensity: 1,
                    styleType: "normal",
                    duration: 6,
                    trailSize: 0.1
                }
            },
            advSettings: {
                width: 4,
                heightOffset: 10,
                heightOffsetType: "united",
                clampToGround: true,
                guiEnabled: false,
                enableFeatureCombined: false,
                asynConstruction: true
            }
        };
        const lineHandle = await this.emap.line(options);
    }

    async drawMarker(data: any, layerName: string) {
        const layer = await this.emap?.getLayer(layerName);
        if (layer) {
            layer.show();
            return;
        }
        const options = {
            layerName,
            dataSettings: {
                data,
                altKey: "z",
                styleKey: "symbolType"
            },
            styleMapping: {
                default: {
                    billboardStyle: {
                        image: "/images/marker/point_ADS.png",
                        scale: 1.3,
                        pixelOffset: [0, -120],
                        scaleByDistance: [7000, 0.8, 10000, 0.5],
                        pixelOffsetScaleByDistance: [7000, 0.8, 10000, 0.5],
                        distanceDisplayCondition: [0, 500000]
                    },
                    labelStyle: {
                        textKey: "name",
                        color: "rgba(225,225,225, 1)",
                        pixelOffset: [0, -90],
                        scale: 1,
                        fontSize: 14,
                        fontFamily: "SourceHanSans-Medium-8105",
                        showBackground: true,
                        backgroundColor: "rgba(10,31,51,0.7)",
                        backgroundPadding: [8, 4],
                        horizontalOrigin: 0,
                        verticalOrigin: 0,
                        distanceDisplayCondition: [0, 30000]
                    }
                },
                b56db1580d4b454e838bff0e7f262ece: {
                    billboardStyle: {
                        image: "/images/marker/point_ADS_B.png",
                        scale: 0.6,
                        pixelOffset: [0, -100]
                    },
                    labelStyle: {
                        show: false,
                        pixelOffset: [0, -110]
                    }
                },
                "0cac3ddd66a343599686c00e81b32338": {
                    billboardStyle: {
                        image: "/images/marker/point_R_ID.png",
                        scale: 0.6,
                        pixelOffset: [0, -100]
                    },
                    labelStyle: {
                        show: false,
                        pixelOffset: [0, -110]
                    }
                },
                "171cd6f7620a4444b930c79089a160c7": {
                    billboardStyle: {
                        image: "/images/marker/point_5G_A.png",
                        scale: 0.6,
                        pixelOffset: [0, -100]
                    },
                    labelStyle: {
                        show: false,
                        pixelOffset: [0, -110]
                    }
                },
                "818a71585fc241b4b6ce2e30f824b3af": {
                    billboardStyle: {
                        image: "/images/marker/point_AOA.png",
                        scale: 0.6,
                        pixelOffset: [0, -100]
                    },
                    labelStyle: {
                        show: false,
                        pixelOffset: [0, -110]
                    }
                },
                airport: {
                    billboardStyle: {
                        image: "/images/marker/point-moving-airport.png",
                        scale: 0.3,
                        pixelOffset: [0, -700]
                    }
                },
                drone: {
                    billboardStyle: {
                        image: "/images/marker/point_drone.png",
                        pixelOffset: [0, -35]
                    },
                    labelStyle: {
                        pixelOffset: [0, -110]
                    },
                    enabledLockOnEffect: false
                },
                droneOffline: {
                    billboardStyle: {
                        image: "/images/marker/point_drone.png",
                        show: false
                    },
                    labelStyle: {
                        show: false
                    },
                    enabledLockOnEffect: false
                }
            },
            advSettings: {
                enabledPoint: false,
                heightOffset: 0,
                enabledHoverEffect: true,
                hoverEffectType: "breath",
                breathEffectOptions: {
                    period: 1.0,
                    fadeSpeed: 3,
                    maxScale: 1.15
                },
                mouseMoveThrottleLimit: 10,
                enabledLockOnEffect: false
            }
        };
        const handle = await this.emap?.marker(options);
        handle?.bindEvent("LEFT_CLICK", (e: any) => {
            if (!e) {
                this.closeInfoWindow();
                return;
            }
            const { symbolType, stdPosition, properties } = e.properties;
            if (symbolType === "ADS-B") {
                const position = [stdPosition.longitude, stdPosition.latitude, stdPosition.height];
                // this.drawADSScan(position, properties?.radius || 1000);
            } else if (symbolType === "airport") {
                const position = [stdPosition.longitude, stdPosition.latitude];
                this.drawCircle(position, properties?.emergencyRange * 1000 || 5000);
            }
            this.clickCb({
                properties,
                x: stdPosition.longitude,
                y: stdPosition.latitude,
                height: stdPosition.height,
                layerName
            });
            this.curFocus = e.id;
        });
    }

    async drawTracePoint() {
        for (const deviceSn in this.traceCacheData) {
            const positions = this.traceCacheData[deviceSn].data;
            if (positions.length === 0) {
                this.clearLayer(deviceSn);
                continue;
            }
            const options = {
                layerName: deviceSn,
                dataSettings: {
                    data: positions,
                    altKey: "z"
                },
                styleMapping: {
                    default: {
                        pointStyle: {
                            color: "rgba(255, 255, 255, 1)",
                            pixelSize: 8,
                            distanceDisplayCondition: undefined
                        },
                        billboardStyle: { show: false },
                        labelStyle: { show: false }
                    }
                },
                advSettings: {
                    enabledPoint: true,
                    enabledBillboard: false,
                    enabledLabel: false,
                    heightOffset: 0,
                    enabledHoverEffect: false
                }
            };
            await this.emap?.marker(options);
        }
    }

    async drawTraceLine() {
        for (const deviceSn in this.traceCacheData) {
            const positions = this.traceCacheData[deviceSn].data;
            if (positions.length <= 2) {
                this.clearLayer(deviceSn);
                continue;
            }
            const options = {
                layerName: deviceSn,
                dataSettings: {
                    data: {
                        type: "FeatureCollection",
                        features: [
                            {
                                type: "Feature",
                                geometry: {
                                    type: "LineString",
                                    coordinates: positions.map((item: TraceCacheData) => [item.x, item.y, item.z])
                                }
                            }
                        ]
                    }
                },
                styleMapping: {
                    default: {
                        color: "rgba(255,255,255, 0.5)",
                        trailColor: "rgb(0,150,255)",
                        bloomIntensity: 0.8,
                        styleType: "shadeTrail",
                        duration: 3,
                        trailSize: 0.5
                    }
                },
                advSettings: {
                    width: 2,
                    heightOffset: 0,
                    heightOffsetType: "united",
                    clampToGround: false,
                    guiEnabled: true,
                    enableFeatureCombined: false,
                    asynConstruction: true
                }
            };
            await this.emap?.line(options);
        }
    }

    async drawRealTrace() {
        for (const deviceSn in this.traceCacheData) {
            const positions = this.traceCacheData[deviceSn].data;
            if (positions.length < 2) {
                this.clearLayer(`xk_${deviceSn}_trace`);
                this.clearLayer(`xk_${deviceSn}_grid`);
                this.traceCacheData[deviceSn].bGrid = false;
                continue;
            } else if (positions.length === 2) {
                if (!this.traceCacheData[deviceSn].bGrid) {
                    await this.drawTraceBeidou(positions[0].x, positions[0].y, `xk_${deviceSn}_grid`);
                    this.traceCacheData[deviceSn].bGrid = true;
                }

                const options = {
                    layerName: `xk_${deviceSn}_trace`,
                    dataSettings: {
                        data: positions,
                        lonKey: "x",
                        latKey: "y",
                        altKey: "z",
                        timeKey: "timeStamp"
                    },
                    modelSettings: {
                        url: `${this.advSettings?.resourceUrl}/xingkui/lib/drone.glb`,
                        scale: 40,
                        distanceDisplayCondition: [0, 4000]
                    },
                    pathSettings: {
                        width: 2,
                        color: "rgba(0,236,255,1)"
                    },
                    polylineSettings: {
                        width: 8,
                        color: "rgba(0,179,255,0.4)",
                        heightOffset: 100
                    },
                    pointSettings: {
                        pixelSize: 0,
                        color: "rgba(255,182,0,1)",
                        distanceDisplayCondition: [12000, Infinity]
                    },
                    labelSettings: {
                        text: "轨迹",
                        scale: 0,
                        fillColor: "rgba(255,255,255,1)",
                        fontSize: 30,
                        pixelOffset: [0, -60],
                        showBackground: true,
                        backgroundColor: "rgba(30,30,30,0.7)",
                        backgroundPadding: [8, 6],
                        distanceDisplayCondition: [6000, 12000]
                    },
                    billboardSettings: {
                        scale: 1,
                        width: 40,
                        height: 40,
                        url: `${this.advSettings?.resourceUrl}/wukong-api/files/iconfont/image/21d6bb38-c027-453e-859f-9f38492e841b.png`,
                        color: "rgba(255,182,0,1)",
                        pixelOffset: [0, -20],
                        distanceDisplayCondition: [4000, Infinity]
                    },
                    advSettings: {
                        groupNames: ["testTraceGroup"],
                        heightOffset: 100,
                        enabledModel: true,
                        enabledPath: true,
                        enabledPolyline: true,
                        enabledPoint: false,
                        enabledLabel: false,
                        enabledBillboard: true,
                        keepAnimation: false,
                        speed: 1,
                        hprFixedType: "pitchAndRollFixed"
                    }
                };
                const traceHandle = await this.emap?.trace(options);
                const tickCb = async (e: any) => {
                    if (!e.position) {
                        return;
                    }
                    const { longitude, latitude, height } = e?.position;
                    const code = this.emap.utils.beiDou.getGridLocationCode(longitude, latitude, height, 5);
                    if (code) {
                        const layer = await this.emap.getLayer(`xk_${deviceSn}_grid`);
                        await layer.focus({ id: [code], reset: false });
                    }
                };
                traceHandle.bindEvent("ON_TICK", tickCb);
            } else {
                const chunkData = [positions[positions.length - 1]];
                const layer = await this.emap?.getLayer(`xk_${deviceSn}_trace`);
                await layer?.setParams({
                    data: chunkData,
                    isStop: false
                });
            }
        }
    }

    async updatePointPos(layerName: string, id: string, position: number[], interval: number) {
        const handle = await this.emap?.getLayer(layerName);
        if (handle?._isDestroyed) return;
        await handle?.updatePosition([
            {
                id,
                lon: position[0],
                lat: position[1],
                height: position[2] || 0,
                duration: interval
            }
        ]);
    }

    async drawLockOn(data: any) {
        const options = {
            positions: data.map((item: any) => [item.x, item.y]),
            color: "rgba(0,255,255, 0.9)",
            type: "multi",
            lockPeriod: 1, // 效果持续时长
            fadePeriod: 1.5, // 渐隐时长
            multiSettings: {
                width: 30,
                thickness: 1.5,
                gapRatio: 0.4,
                randomDelay: [0, 0.2],
                randomSpeed: [0.8, 1.2]
            }
        };
        await this.emap?.lockOn(options);
    }

    async drawADSScan(data: { center: number[]; radius: number }, layerName?: string) {
        const layer = await this.emap?.getLayer(layerName || "xk-ads-scan");
        if (layer) {
            layer.show();
            return;
        }
        const options = {
            layerName: layerName || "xk-ads-scan",
            dataSettings: {
                data
            },
            styleMapping: {
                default: {
                    domeType: "ringScan", // ringScan pureColor
                    color: "rgba(76,178,255, 0.5)",
                    ringScan: {
                        riseTime: data.radius / 1000,
                        waitTime: 1
                    }
                }
            },
            advSettings: {
                heightOffset: 1,
                groupNames: ["domes"],
                guiEnabled: false,
                asynConstruction: true,
                radius: data.radius,
                innerRadius: data.radius,
                minimumClock: 0,
                maximumClock: 360,
                minimumCone: 0,
                maximumCone: 90,
                stackPartitions: 64,
                slicePartitions: 64
            }
        };
        const handle = await this.emap?.dome(options);
        // await handle?.zoom();
    }

    async drawCircle(position: number[], radius: number, layerName = "xk-airport-circle", color = "rgb(0, 255, 40)") {
        const options = {
            layerName: layerName,
            dataSettings: {
                data: [
                    {
                        center: position,
                        radius
                    }
                ]
            },
            styleMapping: {
                default: {
                    color
                }
            }
        };
        const handle = await this.emap?.circle(options);
    }

    async drawTraceBeidou(longitude: number, latitude: number, layerName: string) {
        const options = {
            layerName,
            styleMapping: {
                default: {
                    lineColor: "rgba(255,255,255, 0)",
                    labelStyle: { show: false }
                },
                focus: {
                    lineColor: "rgba(0,255,0, 0.1)",
                    labelStyle: {
                        show: false,
                        enabledTranslucencyByDistance: false
                    },
                    cubeStyle: {
                        color: "rgba(0,255,0, 0.1)",
                        show: true
                    }
                }
            },
            gridSettings: {
                center: [longitude, latitude, 0],
                level: 5,
                gridSize: 51,
                maxHeightNum: 3
            },
            dynamicLevelSettings: {},
            advSettings: {
                enabledLabel: false,
                enabledCube: true,
                enabledDynamicLevel: false,
                enabledPolygonMask: false,
                maskAltitudeThresholdKey: "altitudeThreshold",
                enabledDistanceFading: false,
                distanceFadingMinAlpha: 0.01,
                fadingDistanceNear: undefined,
                fadingDistanceFar: undefined
            }
        };
        await this.emap?.beiDouGrid(options);
    }

    async drawBeidouGrid(position: number[], data: any) {
        const options = {
            layerName: "beiDouGridTestLayer",
            styleMapping: {
                default: {
                    lineColor: "rgba(255,255,255, 0.5)",
                    labelStyle: { show: false }
                },
                focus: {
                    lineColor: "rgba(0, 255, 0, 1)",
                    labelStyle: {
                        show: true,
                        enabledTranslucencyByDistance: false
                    }
                }
            },
            gridSettings: {
                center: [position[0], position[1], 0],
                level: 4,
                gridSize: 121,
                maxHeightNum: 2
            },
            dynamicLevelSettings: {},
            advSettings: {
                enabledLabel: true,
                enabledDynamicLevel: false,
                fadingDistanceThreshold: undefined,
                enabledPolygonMask: true,
                polygonMask: data,
                maskAltitudeThresholdKey: "altitudeThreshold"
            }
        };
        const handle = await this.emap?.beiDouGrid(options).catch((e: unknown) => {
            console.log("接口调用异常", e);
        });
        // handle?.zoom();
    }

    async setElementsStyle(ids: string[], layerName: string, styleName: string) {
        //动态修改无人机样式
        const layer = await this.emap?.getLayer(layerName);
        await layer?.setElementsStyle(ids, styleName, true);
    }

    async hideLayer(layerName: string) {
        const handle = await this.emap?.getLayer(layerName);
        handle?.hide();
    }

    async clearLayer(layerName: string) {
        const handle = await this.emap?.getLayer(layerName);
        handle?.destroy();
    }

    mounted() {
        // this.droneInterval = setInterval(() => {
        //     this.updateUavInfo();
        // }, this.droneIntervalTime * 1000);
    }

    unmounted() {
        clearInterval(this.droneInterval);
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

XKLayerTreeDetail.staticData = data;
XKLayerTreeDetail.staticConfig = settings;
XKLayerTreeDetail.staticInteraction = interaction;
XKLayerTreeDetail.getConfigs = getConfigs;

export default XKLayerTreeDetail;
