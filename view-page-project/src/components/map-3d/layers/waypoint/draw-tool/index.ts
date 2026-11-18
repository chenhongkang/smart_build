import { Vue, Component, Prop } from "vue-property-decorator";
import "./index.scss";
import { getPicUrl } from "@/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {};

interface DockModalDetail {
    phase: "dockSelect" | "pathPlanning";
    title: string;
    show: boolean;
    dockList?: (DockDetail & { uavs: DroneDetail[] })[];
    isPlanning: boolean; // 查询轨迹规划的接口时该值为true，用来控制页面展示内容
}

// 接口返回的无人机详情
interface DroneDetail {
    capacityPercent: number;
    chargeState: boolean;
    deviceName: string;
    deviceSn: string;
    deviceType: number;
    deviceSubType: number;
    domain: number;
    latitude: number;
    longitude: number;
    modeCode: number;
    nickName: string;
}

// 机舱详情
interface DockDetail {
    childSn: string;
    deviceName: string;
    deviceSn: string;
    deviceType: number;
    deviceSubType: number;
    domain: number;
    useRange: number;
    emergencyRange: number;
    firmType: number;
    latitude: number;
    longitude: number;
    modeCode: number;
    nickName: string;
    distance: number;
}

interface WayLineParamsField {
    [k: number]: any;
}

interface JobResult {
    code: number;
    hasError: boolean;
    success: boolean;
    result: any;
}

interface DockResult {
    code: number;
    success: boolean;
    hasError: boolean;
    result?: (DockDetail & { uavs: DroneDetail[] })[];
}

interface LinePreview {
    success: boolean;
    code: number;
    result: {
        configId: string;
        fileList: { id: string }[];
        geojsonMap: any;
    };
    hasError: boolean;
}

interface PathOptions {
    color: string;
    width: number;
    dashLength?: number;
    gapColor?: string;
    type?: string;
}

interface PointOptions {
    scale?: number;
    url?: string;
}

interface DrawSurfaceCallBack {
    // 多边形
    isPolygon?: boolean;
    geoPostions?: [number, number, number][];
    planeCoordinates?: [number, number][];
    // 圆
    centerGeoCoord?: [number, number, number];
    centerPlaneCoord?: [number, number];
    radius?: number;
    // 线
    uuId?: string;
    width?: number;
    positionsLL?: { longitude: number; latitude: number; height: number }[];
}

interface GeoJSON {
    type?: string;
    features: {
        type?: string;
        properties: {
            [k: string]: unknown;
            name?: string;
            configId?: string | number;
        };
        geometry: {
            type?: string;
            coordinates: number[][][] | number[][] | number[];
        };
    }[];
}

interface RoutePoint {
    id: string | number;
    configId: number | string;
    name: string;
    orderBy: number;
    longitude: number;
    latitude: number;
    heightRef: number;
    dataStatus?: number;
}

@WithRender
@Component(componentOpts)
export class DrawTool extends Vue {
    @Prop({ default: "" })
    public id!: string;

    @Prop({})
    public emap!: any;
    @Prop({})
    public range!: number;
    @Prop({})
    public toolRight!: number;
    @Prop({})
    public toolBottom!: number;
    @Prop({})
    public serverUrl!: number;
    @Prop({})
    public flyEnable!: boolean;
    @Prop({})
    public pathOpt!: PathOptions;
    @Prop({})
    public pointOpt!: PointOptions;

    public wayLineID: string | undefined;
    public coordX: number | undefined = undefined;
    public coordY: number | undefined = undefined;
    public toolDetailShow: boolean = false;
    public selectID: number | null = null; // 工具id
    public selectedDock: number | null = null;
    public selectedDeviceName: string | null = null;
    public lineLayerName = `${this.id}_polyline`;
    public startPointLayerName = `${this.id}_startPoint`;
    public endPointLayerName = `${this.id}_endPoint`;
    public startDashLayerName = `${this.id}_startDash`;
    public endDashLayerName = `${this.id}_endDash`;
    public toolList: Array<any> = [
        {
            toolName: "点状",
            enabled: true,
            action: "point"
        },
        {
            toolName: "线状",
            enabled: true,
            action: "line"
        },
        {
            toolName: "面状",
            enabled: true,
            action: "polygon"
        },
        {
            toolName: "撤销",
            enabled: true,
            action: "cancel"
        }
    ];

    public isSearching: boolean = false;
    public dockModal: DockModalDetail = {
        phase: "dockSelect",
        title: "选择执行任务的无人机",
        show: false,
        dockList: [],
        isPlanning: true
    };

    // 飞行模式列表
    public flyModeList: Array<any> = [
        {
            label: "环绕",
            val: 0
        },
        {
            label: "盘旋",
            val: 1
        },
        {
            label: "俯冲",
            val: 2
        }
    ];

    public axisType = false;
    // 布设模式
    public axisTypeOptions = [
        { val: true, label: "东西（南北）方向" },
        { val: false, label: "航线方向" }
    ];
    public horizontalOverlapped = 80; // 航向重叠率
    public verticalOverlapped = 80; // 旁向重叠率

    public wayLineParams: { [k: string]: number } = {
        observationMode: 0, // 观察模式， 0：环绕 1：盘旋 2 ： 俯冲
        radius: 100, // 环绕、盘旋、俯冲半径， 单位m
        flyHeight: 120, // 正常飞行高度， 单位m
        startHeight: 200, // 盘旋/俯冲开始高度, 单位m
        endHeight: 120, // 盘旋结束高度， 单位m
        nbLaps: 2, // 盘旋圈数
        speed: 15, // 盘旋速度 单位m/s
        innerRadius: 80 // 俯冲模式结束后后盘旋半径
    };

    public wayLineParamsField: WayLineParamsField = {
        0: [
            { key: "radius", label: "环绕半径", min: 0, max: 2500, unit: "米" },
            { key: "flyHeight", label: "飞行高度", min: 10, max: 1000, unit: "米" }
        ],
        1: [
            { key: "flyHeight", label: "飞行高度", min: 10, max: 1000, unit: "米" },
            { key: "radius", label: "盘旋半径", min: 0, max: 2500, unit: "米" },
            { key: "startHeight", label: "盘旋开始高度", min: 0, max: 1000, unit: "米" },
            { key: "endHeight", label: "盘旋结束高度", min: 0, max: 1000, unit: "米" },
            { key: "nbLaps", label: "盘旋圈数", min: 0, max: 100, unit: "圈" },
            { key: "speed", label: "盘旋速度", min: 0, max: 100, unit: "米/秒" }
        ],
        2: [
            { key: "flyHeight", label: "飞行高度", min: 10, max: 1000, unit: "米" },
            { key: "radius", label: "俯冲半径", min: 0, max: 2500, unit: "米" },
            { key: "startHeight", label: "俯冲开始高度", min: 0, max: 1000, unit: "米" },
            { key: "endHeight", label: "俯冲结束高度", min: 0, max: 1000, unit: "米" },
            { key: "speed", label: "俯冲速度", min: 0, max: 100, unit: "米/秒" },
            { key: "innerRadius", label: "盘旋半径", min: 0, max: 1000, tip: "俯冲模式结束后后盘旋半径", unit: "米" }
        ]
    };

    public pointList: RoutePoint[] = [];
    public waylineCategory = 0;

    // 选中机场后，对各项参数值进行确认是否超出范围
    validateParams(): boolean {
        let flag: boolean = true;
        if (this.waylineCategory === 3) {
            const k = this.wayLineParams.observationMode;
            const pField = this.wayLineParamsField[k];
            let val: number;
            for (let item of pField) {
                val = this.wayLineParams[item.key];
                if (typeof val !== "number" || isNaN(val)) {
                    continue;
                }
                if (val < item.min || val > item.max) {
                    this.$message.warn(`${item.label}  数值超限（${item.min}-${item.max}之间）`, 3);
                    flag = false;
                    break;
                }
            }
        } else {
            if (this.wayLineParams.speed < 1 || this.wayLineParams.speed > 15) {
                this.$message.warn(`无人机速度：数值超限（1-15之间）`, 3);
                flag = false;
            } else if (this.wayLineParams.flyHeight < 10 || this.wayLineParams.flyHeight > 1000) {
                this.$message.warn(`飞行高度：数值超限（10-1000之间）`, 3);
                flag = false;
            } else if (this.waylineCategory === 1 && (this.horizontalOverlapped < 0 || this.horizontalOverlapped > 100)) {
                this.$message.warn(`航向重叠率：数值超限（0-100之间）`, 3);
                flag = false;
            } else if (this.waylineCategory === 1 && (this.verticalOverlapped < 0 || this.verticalOverlapped > 100)) {
                this.$message.warn(`旁向重叠率：数值超限（0-100之间）`, 3);
                flag = false;
            }
        }
        return flag;
    }

    resetVal() {
        this.wayLineParams = {
            observationMode: 0, // 观察模式， 0：环绕 1：盘旋 2 ： 俯冲
            radius: 100, // 环绕、盘旋、俯冲半径， 单位m
            flyHeight: 120, // 正常飞行高度， 单位m
            startHeight: 200, // 盘旋/俯冲开始高度, 单位m
            endHeight: 120, // 盘旋结束高度， 单位m
            nbLaps: 2, // 盘旋圈数
            speed: 15, // 盘旋速度 单位m/s
            innerRadius: 80 // 俯冲模式结束后后盘旋半径
        };
    }

    beforeDestroy() {
        this.clear();
    }

    clear() {
        this.emap.clearLayer([this.lineLayerName, this.startPointLayerName, this.endPointLayerName, this.startDashLayerName, this.endDashLayerName]);

        this.coordX = undefined;
        this.coordY = undefined;
        this.selectID = null;
        this.selectedDock = null;
        this.selectedDeviceName = null;
        this.setPhase("dockSelect");
        this.emap.pointSelect("cancel"); // 取消pointSelect点选后地图上的撒点
        this.emap.clearDrawGeometry(); // 取消面和线绘制
        this.$emit("dockSelect", undefined);

        this.dockModal.title = "选择执行任务的无人机";
        this.dockModal.show = false;
        this.dockModal.dockList?.splice(0);
        this.isSearching = false;
        this.dockModal.isPlanning = true;
        this.wayLineID = undefined;
    }

    /**
     * 指点后的逻辑处理函数
     * 需要调用后台接口，查询周边机场
     * 如果有可用机场，则需要展示机场选择弹窗
     * 如果没有，也需要给出提示
     */
    async pointSelectCallback(e: { coordX: number; coordY: number; height: number; latitude: number; longitude: number }) {
        const { coordX, coordY } = e;
        this.coordX = coordX;
        this.coordY = coordY;
        this.pointList = [
            {
                id: Date.now().toString(),
                configId: "",
                name: "point-0",
                orderBy: 1,
                longitude: coordX,
                latitude: coordY,
                heightRef: 100,
                dataStatus: 1
            }
        ];
        const requestUrl = this.serverUrl + "/unity/gis/manage/getdevicebaseinfolist";
        const token = "Bearer " + (window as any).globalPara.xkAccessToken;

        const postData = {
            longitude: coordX,
            latitude: coordY,
            radius: this.range
        };
        this.isSearching = true;
        this.dockModal.show = true;
        this.changeCursor("not-allowed", true);
        const result = ((await this.service.post(requestUrl, postData, { headers: { Authorization: token }, withCredentials: false }).catch(() => {
            this.dockModal.show = false;
            this.clear();
        })) as unknown) as DockResult;
        this.isSearching = false;
        if (!result || result.hasError) {
            console.log("周边没有可用机场"); // todo:需要设计弹窗提示
            // 如果查询的周边没有合适机场，则给出提示，同时自动激活左键点击，便于用户继续查询
            this.emap.pointSelect(2, false, {
                clickCallback: this.pointSelectCallback,
                keep: false
            });
            this.changeCursor("image");
        } else {
            // 如果查询结果周边有可用机场，则弹出相应model框进行后续操作
            const dockList = result.result;
            if (dockList?.length) {
                this.changeCursor("auto");
                this.dockModal.dockList = dockList;
            } else {
                // todo: 如果返回的可用机场为0
                this.emap.pointSelect(2, false, {
                    clickCallback: this.pointSelectCallback,
                    keep: false
                });
                this.changeCursor("image");
            }
        }
    }

    switchToolDetail() {
        this.toolDetailShow = !this.toolDetailShow;
        if (!this.toolDetailShow) {
            this.selectID = null;
            this.changeCursor("auto");
        }
    }

    changeCursor(type: string, preventClick?: boolean) {
        const container = document.getElementsByClassName("globemap-iframe");
        const iframe = container[0] as HTMLIFrameElement;
        if (iframe && iframe.contentDocument) {
            const cursorType = type === "image" ? "url(./cursor.png),auto" : type;
            const eventType = preventClick ? "none" : "auto";
            iframe.contentDocument.body.style.cssText = `cursor: ${cursorType}; pointer-events:${eventType};`;
        }
    }

    drawLineEnd(e: DrawSurfaceCallBack) {
        if (e?.positionsLL && e.positionsLL.length > 0) {
            const uuId = e.uuId || Date.now().toString();
            this.pointList = e.positionsLL.map((pos, index) => {
                return {
                    configId: "",
                    longitude: pos.longitude,
                    latitude: pos.latitude,
                    heightRef: 100,
                    orderBy: index + 1,
                    dataStatus: 1,
                    id: uuId,
                    name: uuId
                };
            });
            this.changeCursor("auto");
            this.SearchNearDevice();
        } else {
            this.$message.warn("绘制失败，请重新绘制");
            this.closeModal();
            return;
        }
    }

    drawPolygonEnd(e: DrawSurfaceCallBack) {
        if (e.isPolygon && e.planeCoordinates?.length) {
            // 去除双击等导致的数据重复
            const lastItem = JSON.stringify(e.planeCoordinates[e.planeCoordinates.length - 1]);
            let idx = 0;
            for (let i = e.planeCoordinates.length - 2; i >= 0; i--) {
                if (JSON.stringify(e.planeCoordinates[i]) === lastItem) {
                    idx = i;
                } else {
                    break;
                }
            }
            if (idx > 1) {
                e.planeCoordinates = e.planeCoordinates.slice(0, idx + 1);
            }
            const coords = e.planeCoordinates;
            const uuId = e.uuId || Date.now().toString();
            this.pointList = coords.map((coord, index) => {
                return {
                    longitude: coord[0],
                    latitude: coord[1],
                    orderBy: index + 1,
                    heightRef: 100,
                    dataStatus: 1,
                    id: Date.now(),
                    configId: "",
                    name: uuId
                };
            });
            this.changeCursor("auto");
            this.SearchNearDevice();
        } else {
            this.$message.warn("绘制的不是多边形，请重新绘制");
            this.closeModal();
            return;
        }
    }

    async SearchNearDevice() {
        const requestUrl = this.serverUrl + "/unity/gis/manage/getdevicebaseinfolist";
        const token = "Bearer " + (window as any).globalPara.xkAccessToken;
        const { longitude, latitude } = this.pointList[0];
        const postData = {
            longitude,
            latitude,
            radius: this.range
        };
        this.isSearching = true;
        this.dockModal.show = true;
        this.changeCursor("not-allowed", true);
        const result = ((await this.service.post(requestUrl, postData, { headers: { Authorization: token }, withCredentials: false }).catch(() => {
            this.dockModal.show = false;
            this.clear();
        })) as unknown) as DockResult;
        this.isSearching = false;
        if (!result || result.hasError) {
            this.$message.warn("查询周边设备失败"); // todo:需要设计弹窗提示
        } else {
            // 如果查询结果周边有可用机场，则弹出相应model框进行后续操作
            const dockList = result.result;
            if (dockList?.length) {
                this.changeCursor("auto");
                this.dockModal.dockList = dockList;
            } else {
                this.$message.warn("周边没有可用设备");
            }
        }
    }

    selectTool(e: PointerEvent) {
        let idx: string | number | undefined = (e.target as HTMLElement)?.dataset?.id;
        idx = Number(idx);
        if (!isNaN(idx)) {
            const selectItem = this.toolList[idx];
            if (!selectItem.enabled) {
                return;
            }
            this.clear();
            const drawStyle1 = { color: [109, 231, 211, 155], width: 1 };
            const drawStyle2 = {
                color: [255, 0, 0, 125],
                outline: { color: [255, 0, 0, 255], width: 10 }
            };
            switch (selectItem.action) {
                case "point":
                    this.toolList.forEach(item => {
                        item.enabled = item.action === "point" || item.action === "cancel";
                    });
                    this.selectID = idx;
                    this.waylineCategory = 3;
                    this.emap.pointSelect(2, false, {
                        clickCallback: this.pointSelectCallback,
                        keep: false
                    });
                    this.changeCursor("image");
                    break;
                case "line":
                    this.toolList.forEach(item => {
                        item.enabled = item.action === "line" || item.action === "cancel";
                    });
                    this.selectID = idx;
                    this.waylineCategory = 0;
                    this.$message.success("请点击地图开始绘制航线，单击右键结束绘制", 2);
                    this.emap.drawGeometry("polyline", drawStyle1, true, this.drawLineEnd);
                    this.changeCursor("crosshair");
                    break;
                case "polygon":
                    this.toolList.forEach(item => {
                        item.enabled = item.action === "polygon" || item.action === "cancel";
                    });
                    this.selectID = idx;
                    this.waylineCategory = 1;
                    this.$message.success("请点击地图开始绘制航线，单击右键结束绘制", 2);
                    this.emap.drawGeometry("polygon", drawStyle2, true, this.drawPolygonEnd);
                    this.changeCursor("crosshair");
                    break;
                default:
                    // 撤销
                    this.closeModal();
                    break;
            }
        }
    }

    closeModal() {
        this.toolList.forEach(item => {
            item.enabled = true;
        });
        this.dockModal.show = false;
        // 如果进行了机场范围图层的元素聚焦，这里还需要清除元素聚焦效果
        this.changeCursor("auto");
        this.clear();
        this.resetVal();
    }

    selectDock(idx: number) {
        const dock = this.dockModal.dockList?.[idx];
        this.selectedDock = idx;
        this.selectedDeviceName = <string>dock?.nickName;
        // 点击到列表中某个机场后，应当触发机场范围图层的交互，进行聚焦
        this.$emit("dockSelect", dock);
    }

    setPhase(phase: "dockSelect" | "pathPlanning") {
        this.dockModal.phase = phase;
    }

    /**
     * 规划航线
     */
    drawPlanPath(lineObj: any, options: any) {
        const { color, width, dashLength, type, gapColor } = options;
        const lineArr = [
            {
                positions: lineObj.features.map((s: any, i: number) => {
                    const e = s.geometry.coordinates;
                    return {
                        x: e[0],
                        y: e[1],
                        z: e[2] || 0
                    };
                }),
                color: color || "rgb(255,255,0)",
                type: type || "color" || "dash",
                width: width || 1,
                gapColor: gapColor || "rgba(0.0, 0.0, 0.0, 0.0)",
                dashLength: dashLength || 40
            }
        ];
        const lineOptions = {};
        const zoom = true;
        const clear = true;
        const clickEnable = false;
        const mouseOverEnable = false;
        /**
         * 直接内部画线，不走交互，因为数据是在这里获取的，如果通过交互走线图层，太麻烦了
         * 后期如果要考虑调整样式，可以考虑通过父组件的高级json配置项，以prop的形式传递到这里进行调整
         */
        this.emap?.showPolyline(lineArr, zoom, clear, lineOptions, this.lineLayerName, clickEnable, mouseOverEnable);
    }

    /**
     * 起点终点垂线
     */
    drawVerticalDash(layerName: string, longitude: number, latitude: number) {
        const height = this.wayLineParams.flyHeight;
        const lineArr = [
            {
                id: layerName,
                positions: [
                    {
                        x: longitude,
                        y: latitude,
                        z: height
                    },
                    {
                        x: longitude,
                        y: latitude,
                        z: 0
                    }
                ],
                color: "#FFF",
                width: 1,
                type: "dash",
                gapColor: "rgba(0.0, 0.0, 0.0, 0.0)",
                dashLength: 5
            }
        ];
        const lineOptions = {
            heading: 0,
            pitch: -90,
            range: null,
            minZoom: 0,
            maxZoom: 24,
            clickColor: "rgb(255, 255, 0.0)",
            clickWidth: 30,
            bloom: false
        };
        const zoom = false;
        const clear = true;
        const clickEnable = false;
        const mouseOverEnable = false;
        this.emap.showPolyline(lineArr, zoom, clear, lineOptions, layerName, clickEnable, mouseOverEnable);
    }

    /**
     * 起点终点打点
     */
    drawStartEndPoint(layerName: string, longitude: number, latitude: number, text: string) {
        const { scale, url } = this.pointOpt;
        const point = {
            x: longitude,
            y: latitude,
            textValue: text,
            symbolUrl: ""
        };
        if (url) {
            point.symbolUrl = getPicUrl(url);
        }
        const options = {
            common: {
                zoom: false,
                clear: true,
                scale: scale || 1,
                clampToGround: false,
                mouseClickEnabled: false,
                mouseOverEnabled: false
            },
            textStyle: {
                symbolUrl: "",
                enableText: true,
                textScale: 1,
                scale: scale || 1,
                textStartY: -10,
                fillColor: "#fff",
                backgroundFillColor: "rgba(0, 0, 0, 0.6)",
                textBackground: true
            }
        };
        this.emap.drawPoints(layerName, [point], options);
    }

    // 转化为geojson数据格式
    formatToJson(data: RoutePoint[], type: number) {
        const ids: string[] = [];
        const points: { [k: string]: RoutePoint[] } = {};
        const formatData: GeoJSON = {
            type: "FeatureCollection",
            features: []
        };
        let geoType = "Polygon";
        if (type === 1 || type === 5 || type === 6) {
            geoType = "Polygon";
        } else if (type === 0 || type === 7) {
            geoType = "LineString";
        } else if (type === 4 || type === 3) {
            geoType = "Point";
        }
        data.sort((a, b) => {
            return a.orderBy - b.orderBy;
        });
        data.forEach((item: RoutePoint) => {
            if (!ids.includes(item.name)) {
                ids.push(item.name);
                points[item.name] = [item];
            } else {
                points[item.name].push(item);
            }
        });
        formatData.features = ids.map((name: string) => {
            const child = points[name][0];
            const coords = points[name].map(p => {
                return [Number(p.longitude), Number(p.latitude), p.heightRef];
            });
            const feature = {
                type: "Feature",
                properties: {
                    name: child.name,
                    configId: child.configId
                },
                geometry: {
                    type: geoType === "LineString" && coords.length === 1 ? "Point" : geoType,
                    coordinates: geoType === "Point" ? coords[0] : geoType === "LineString" ? (coords.length === 1 ? coords[0] : coords) : [[...coords, coords[0]]]
                }
            };
            return feature;
        });
        return formatData;
    }

    /**
     * 选定机场后，进行检查和路径规划
     */
    async confirmDock() {
        // 检验参数是否设置正常
        if (!this.validateParams()) {
            return;
        }
        // 确定选中某一个机场时，之前pointSelect的点位图表应当清空
        this.emap.pointSelect("cancel"); // 取消pointSelect点选后地图上的撒点
        if (this.selectedDock === null) {
            this.$message.warn("请选择一个设备");
            return;
        }
        const dockDetail = this.dockModal.dockList?.[this.selectedDock];
        const uav = this.dockModal.dockList?.[this.selectedDock]?.uavs[0];
        if (!uav) return;
        if (!this.pointList.length || !dockDetail) return;
        const { deviceSn, domain, longitude, latitude, firmType } = dockDetail;
        const deviceType = `0-${uav.deviceType}-0`;
        const cameraType = [`${uav?.domain ?? 1}-${uav?.deviceType ?? 80}-${uav?.deviceSubType ?? 0}`];
        const requestUrl = this.serverUrl + "/unity/gis/wayline/config/saveorupdate";
        const token = "Bearer " + (window as any).globalPara.xkAccessToken;
        let planeParams = {};
        if (this.waylineCategory === 1) {
            planeParams = {
                axisAlgined: this.axisType,
                inclinedCameraOverlapH: "80",
                inclinedCameraOverlapW: "70",
                orthoCameraOverlapH: "80",
                orthoCameraOverlapW: "70",
                horizontalOverlapped: this.horizontalOverlapped / 100,
                obliqueHorizontalOverlapped: 0.7,
                verticalOverlapped: this.verticalOverlapped / 100,
                obliqueVerticalOverlapped: 0.7
            };
        }
        const postData = {
            waylineConfigDTO: {
                waylineId: "",
                name: "指点飞行-" + new Date().toLocaleDateString().replaceAll("/", "") + new Date().toLocaleTimeString().replaceAll(":", ""),
                takeoffRefLongitude: longitude,
                takeoffRefLatitude: latitude,
                flytoWaylineMode: 1,
                heightMode: 1,
                globalHeight: this.wayLineParams.flyHeight,
                autoFlightSpeed: this.wayLineParams.speed,
                cameraMode: "takePhoto", // 0拍照、1录像 2无动作航线
                cameraPitchAngle: -45,
                obstacleAvoidanceMode: 0,
                waylineCategory: this.waylineCategory,
                waylineType: 0,
                inspectionRadius: 45,
                droneModelKey: deviceType,
                payloadModelKeys: cameraType,
                firmType,
                configDetailDTO: {
                    id: null,
                    poiWaylineParam: {
                        observation_mode: this.wayLineParams.observationMode,
                        radius: this.wayLineParams.radius,
                        fly_height: this.wayLineParams.flyHeight,
                        start_height: this.wayLineParams.startHeight,
                        end_height: this.wayLineParams.endHeight,
                        speed: this.wayLineParams.speed,
                        nb_laps: this.wayLineParams.nbLaps,
                        inner_radius: this.wayLineParams.innerRadius
                    },
                    extraData: {
                        actionTriggerParam: 3,
                        actionTriggerType: "multipleTiming",
                        ...planeParams
                    }
                },
                device: {
                    deviceType: domain === 2 ? "rc" : "dock",
                    deviceSn: deviceSn,
                    childSn: uav?.deviceSn
                },
                globalRTHHeight: this.wayLineParams.flyHeight,
                takeoffRefAltitude: this.wayLineParams.flyHeight,
                takeOffSecurityHeight: this.wayLineParams.flyHeight,
                groupId: -1
            },
            pointDTOList: this.formatToJson(this.pointList, this.waylineCategory)
        };
        this.setPhase("pathPlanning");
        this.dockModal.isPlanning = true;
        this.changeCursor("not-allowed", true);
        const result = (await this.service.post(requestUrl, postData, { headers: { Authorization: token } })) as LinePreview;
        this.dockModal.isPlanning = false;
        this.changeCursor("auto", false);
        if (!result || result.hasError) {
            console.log("路径规划异常");
            // 重新选择机场
            this.setPhase("dockSelect");
            return;
        }
        // 记录航线id后面确认按钮点击的时候会用到
        this.wayLineID = result.result.fileList[0].id;

        const lineObj = result.result.geojsonMap[this.wayLineID];

        this.drawPlanPath(lineObj, this.pathOpt);
        this.drawVerticalDash(this.startDashLayerName, longitude, latitude); // 起点
        this.drawVerticalDash(this.endDashLayerName, this.pointList[0].longitude, this.pointList[0].latitude); // 终点
        this.drawStartEndPoint(this.startPointLayerName, longitude, latitude, "起飞点");
        this.drawStartEndPoint(this.endPointLayerName, this.pointList[0].longitude, this.pointList[0].latitude, "目标点");
    }

    async executeTask() {
        if (this.selectedDock !== null && this.wayLineID) {
            const dock = this.dockModal.dockList?.[this.selectedDock];
            if (!dock) return;
            const { deviceSn, domain } = dock;

            const requestUrl = this.serverUrl + "/unity/gis/wayline/createjobconfig";
            const token = "Bearer " + (window as any).globalPara.xkAccessToken;
            const taskName = `指点飞行${new Date().toLocaleString()}`
                .replace(/\s/g, "")
                .replace(/:/g, "")
                .replace(/\//g, "")
                .replace(/\./g, "");
            const postData = {
                firmType: dock.firmType,
                fileId: this.wayLineID, // 通过上一步的路径规划返回结果中获取
                groupId: -1,
                sn: deviceSn,
                name: taskName,
                jobType: domain === 3 ? 0 : 1,
                breakpointFlight: true, // 自动断点续飞
                maxDelayDuration: 2,
                minBatteryCapacity: 50,
                minStorageCapacity: 2048,
                outOfControlAction: 0, // 航飞中失联-自动返回
                repeatType: 3,
                rthAltitude: this.wayLineParams.flyHeight || 120,
                taskDays: [],
                taskMoments: [],
                taskTimes: [],
                taskType: 0,
                waylineJobConfigType: 0,
                waylineType: 0
            };
            let result = ((await this.service.post(requestUrl, postData, { headers: { Authorization: token }, withCredentials: false }).catch(() => {
                this.dockModal.show = false;
                this.clear();
            })) as unknown) as JobResult;

            if (!result || result.hasError) {
                this.$message.warn("任务创建失败!", 2);
                return;
            }

            const jobID = result?.result?.data?.[0]?.jobId;
            const traceJobID = result?.result?.data?.[0]?.parentId;

            if (!jobID || !traceJobID) {
                this.$message.warn("缺少关键id相关数据!", 2);
                return;
            }

            if (dock.uavs?.length && dock.uavs[0].deviceSn) {
                // 此处主要是触发交互
                this.$emit("executeTask", {
                    sn: dock.uavs[0].deviceSn,
                    showPolyline: false,
                    dock,
                    deviceSn,
                    jobID: jobID,
                    traceJobID: traceJobID,
                    destlongitude: this.coordX,
                    destlatitude: this.coordY
                });
            }
            this.clear(); // 轨迹侧接收jobId之后会绘制航线，因此这里不需要保持
            this.switchToolDetail();
            this.$message.success("任务创建成功", 2);
        }
    }
}
