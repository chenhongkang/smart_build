import { cloneDeep, isNil } from "lodash-es";

interface DrawWayParams {
    mapHandle: any;
    wayLineName: string;
    hideGuideLine?: boolean;
    linkStartLine?: string;
    startName?: string;
    endName?: string;
    lineColor?: string;
    lineWidth?: number;
}

interface LineInfo {
    id?: number | string;
    color?: string; // 颜色
    width?: number;
    type?: string;
    dashLength?: number;
    gapColor?: string;
    positions: { x: number; y: number; z?: number }[];
}

interface Features {
    geometry: {
        coordinates: number[];
    };
    properties: {
        type: number;
        z?: number;
    };
}

interface WayLineResult {
    geometry?: {
        coordinates: number[][];
    };
    features?: Features[];
    properties: {
        duration: number;
        distance: number;
        spi_index: number[];
        epi_index: number[];
    };
}

export interface RoutePoints {
    longitude: number;
    latitude: number;
    height: number;
    id: number;
}
export interface TraceParams {
    tickCallback?: (info: { time: string; position: { longitude: number; latitude: number; height: number } }) => void;
    fieldKeys: { [k: string]: string };
    layerName: string;
    shouldAnimate: boolean;
    enabledPolyline: boolean;
    posPoints?: RoutePoints[];
    posListener?: (e: { point: RoutePoints }) => void;
}

function drawLineHandle(emap: any, lines: LineInfo[], params: any) {
    if (!emap) {
        console.warn("地图还未初始化");
        return;
    }
    const lineData: LineInfo[] = [];
    let defalutParam = {
        color: "#FF0000",
        width: 5,
        type: "color",
        dashLength: 12
    };

    lines.forEach((line, index) => {
        const item = { ...defalutParam, ...line };
        if (isNil(item.id)) {
            item.id = `line${index}`;
        }
        lineData.push(item);
    });
    const options = {
        heading: 0,
        pitch: -90,
        range: null,
        minZoom: 0,
        maxZoom: 24,
        clickColor: "rgb(255, 255, 0.0)",
        clickWidth: 30,
        bloom: false
    };
    const zoom = params?.zoom || false;
    const clear = params?.clear || false;
    const layerName = params?.layerName || "xk-line";
    const clickEnable = false;
    const mouseOverEnable = false;
    emap.showPolyline(lineData, zoom, clear, options, layerName, clickEnable, mouseOverEnable);
}

function drawDashLine(emap: any, params: any, data: any[]) {
    if (!emap) {
        return;
    }
    if (params.clear && params.layerName) {
        emap.clearLayer(params.layerName);
    }
    const options = {
        layerName: params.layerName || "lineTestLayer",
        primitiveSetting: {
            lineColorString: params.lineStyle?.color || "rgba(255, 155, 0, 0.8)",
            lineWidth: params.lineStyle?.width || 0.5,
            type: params.type || "volume",
            moveColorString: "rgba(0, 230, 250, 1.0)",
            reverse: false,
            showDirection: params.lineStyle?.showDirection === undefined ? true : params.showDirection, // 开关动画
            volumeDirectionSpeed: 4,
            directionWidth: 0.01,
            edgeCount: 8,
            showDash: false, // 开启虚线
            dashDensity: 300,
            showVolumeDirection: true, // type: 'volume'才有用
            volumeRadius: params.lineStyle?.width || 0.5 // volume的宽度
        },
        visiblitySetting: {
            visible: true, // 可见性
            beginLevel: params.beginLevel || 0, // 可见层级
            endLevel: params.endnLevel || 24 // 可见层级
        },
        commonSetting: {
            zoom: params.zoom || false,
            pitch: -45
        },
        eventSetting: {
            activeChange: false, // 点击是否变色
            hoverEnabled: false
        }
    };
    emap.lineOperation(options, data);
}

function drawAdditional(showPos: { x: number; y: number; z: number }[], options: DrawWayParams) {
    if (showPos.length > 2) {
        const startPoi = showPos[0];
        showPos.shift();
        showPos.pop();
        if (showPos[0].x !== startPoi.x || showPos[0].y !== startPoi.y || showPos[0].z !== startPoi.z) {
            const showStartLines = [
                [startPoi.x, startPoi.y, startPoi.z],
                [showPos[0].x, showPos[0].y, showPos[0].z]
            ];
            showStartRoute(showStartLines, options);
        }
        const endPoint = showPos[showPos.length - 1];
        if (showPos[0].x !== endPoint.x || showPos[0].y !== endPoint.y || showPos[0].z !== endPoint.z) {
            const endLines = [
                [endPoint.x, endPoint.y, endPoint.z],
                [startPoi.x, startPoi.y, startPoi.z]
            ];
            showEndRoute(endLines, options);
        }
        // 连接线
        drawLine(startPoi, options);
    }
}
// 绘制起飞航线
function showStartRoute(lines: number[][], options: DrawWayParams) {
    if (lines.length < 2) {
        return;
    }
    const { mapHandle, startName } = options;
    if (mapHandle) {
        mapHandle.clearLayer(startName);
        mapHandle.clearLayer(startName + "old");
        // 使用新接口绘制航线
        const lineData = [
            {
                type: "Feature",
                id: "dashLinestart",
                geometry: {
                    type: "MultiLineString",
                    coordinates: [lines]
                },
                properties: {
                    id: "dashLinestart"
                }
            }
        ];
        let lineColor = options.lineColor || "#eb6a14";
        let lineWidth = options.lineWidth || 0.5;
        const params = {
            lineStyle: {
                color: lineColor,
                type: "dash",
                width: lineWidth
            },
            zoom: true,
            clear: true,
            layerName: startName
        };
        drawDashLine(mapHandle, { ...params, beginLevel: 17, endLevel: 24 }, lineData);
        drawDashLine(
            mapHandle,
            {
                zoom: true,
                clear: true,
                layerName: startName + "old",
                lineStyle: { color: lineColor, width: 2 },
                type: "def",
                beginLevel: 0,
                endLevel: 16
            },
            lineData
        );
    }
}

// 绘制返航航线
function showEndRoute(lines: number[][], options: DrawWayParams) {
    if (lines.length < 2) {
        return;
    }
    const { mapHandle, endName } = options;
    if (mapHandle) {
        mapHandle.clearLayer(endName);
        mapHandle.clearLayer(endName + "old");
        // 使用新接口绘制航线
        const lineData = [
            {
                type: "Feature",
                id: "dashLinestart",
                geometry: {
                    type: "MultiLineString",
                    coordinates: [lines]
                },
                properties: {
                    id: "dashLinestart"
                }
            }
        ];
        let lineColor = options.lineColor || "#eb6a14";
        let lineWidth = options.lineWidth || 0.5;
        const params = {
            lineStyle: {
                color: lineColor,
                width: lineWidth
            },
            zoom: false,
            clear: true,
            layerName: endName
        };
        drawDashLine(mapHandle, { ...params, beginLevel: 17, endLevel: 24 }, lineData);
        drawDashLine(
            mapHandle,
            {
                zoom: true,
                clear: true,
                layerName: endName + "old",
                lineStyle: { color: lineColor, width: 2 },
                type: "def",
                beginLevel: 0,
                endLevel: 16
            },
            lineData
        );
    }
}

function showLinkRoute(lines: number[][][], options: DrawWayParams) {
    if (lines.length < 2) {
        return;
    }
    const { mapHandle, startName } = options;
    if (mapHandle) {
        mapHandle.clearLayer(startName);
        mapHandle.clearLayer(startName + "old");
        // 使用新接口绘制航线
        const lineData = lines.map(item => {
            return {
                type: "Feature",
                id: "dashLineLink",
                geometry: {
                    type: "LineString",
                    coordinates: item
                },
                properties: {
                    id: "dashLineLink" + 0
                }
            };
        });
        let lineColor = options.lineColor || "#eb6a14";
        let lineWidth = options.lineWidth || 0.5;
        const params = {
            lineStyle: {
                color: lineColor,
                width: lineWidth
            },
            zoom: false,
            clear: true,
            layerName: startName
        };
        drawDashLine(mapHandle, { ...params, beginLevel: 17, endLevel: 24 }, lineData);
        drawDashLine(
            mapHandle,
            {
                zoom: false,
                clear: true,
                layerName: startName + "old",
                lineStyle: { color: lineColor, width: 2 },
                type: "def",
                beginLevel: 0,
                endLevel: 16
            },
            lineData
        );
    }
}

function showLinkRouteArr(lines: number[][][][], options: DrawWayParams) {
    const { mapHandle, startName } = options;
    if (mapHandle) {
        mapHandle.clearLayer(startName);
        mapHandle.clearLayer(startName + "old");
        // 使用新接口绘制航线
        const lineData = lines.map((item, index) => {
            return {
                type: "Feature",
                id: "dashLineLink",
                geometry: {
                    type: "MultiLineString",
                    coordinates: item
                },
                properties: {
                    id: "dashLineLink" + index
                }
            };
        });
        let lineColor = options.lineColor || "#eb6a14";
        let lineWidth = options.lineWidth || 0.5;
        const params = {
            lineStyle: {
                color: lineColor,
                width: lineWidth
            },
            zoom: true,
            clear: true,
            layerName: startName
        };
        drawDashLine(mapHandle, { ...params, beginLevel: 17, endLevel: 24 }, lineData);
        drawDashLine(
            mapHandle,
            {
                zoom: false,
                clear: false,
                layerName: startName + "old",
                lineStyle: { color: "#eb6a14", width: 2 },
                type: "def",
                beginLevel: 0,
                endLevel: 16
            },
            lineData
        );
    }
}

// 绘制连接线
function drawLine(startPoi: { x: number; y: number; z: number }, options: DrawWayParams) {
    const startLineArr: LineInfo[] = [
        {
            id: "line-start-link",
            positions: [startPoi, { ...startPoi, z: 0 }],
            color: "#eb6a14",
            width: 1,
            type: "dash",
            gapColor: "rgba(0.0, 0.0, 0.0, 0.0)",
            dashLength: 5
        }
    ];
    const startLinkParams = {
        zoom: false,
        clear: true,
        layerName: options.linkStartLine
    };
    drawLineHandle(options.mapHandle, startLineArr, startLinkParams);
}

function drawOldWayLine(coordinates: number[][], options: DrawWayParams) {
    const { mapHandle, wayLineName, hideGuideLine } = options;
    if (!coordinates || coordinates.length < 2) {
        return 0;
    }
    let wayLineHeight = 0;
    const showPos: { x: number; y: number; z: number }[] = [];
    coordinates.forEach(point => {
        showPos.push({
            x: point[0],
            y: point[1],
            z: point[2]
        });
        if (point[2] > wayLineHeight) {
            wayLineHeight = point[2];
        }
    });
    let lineColor = options.lineColor || "#eb6a14";
    let lineWidth = options.lineWidth || 0.5;
    const lineData = [
        {
            type: "Feature",
            id: "xk-dashLine",
            geometry: {
                type: "MultiLineString",
                coordinates: [coordinates]
            },
            properties: {
                id: "xk-dashLine"
            }
        }
    ];
    drawDashLine(mapHandle, { zoom: true, clear: true, layerName: wayLineName, lineStyle: { color: lineColor, width: lineWidth } }, lineData);
    if (!hideGuideLine) {
        drawAdditional(showPos, options);
    }
    return wayLineHeight;
}

function drawNewWayLine(features: Features[], options: DrawWayParams, parts: { start: number[]; end: number[] }) {
    const { mapHandle, wayLineName, hideGuideLine } = options;
    let flyRoute: number[][][] = [];
    let linkRoute: number[][][] = [];
    const startPoint = { x: 0, y: 0, z: 0 };
    const zCoords = features.map(item => {
        return item.geometry.coordinates[2];
    });
    const wayLineHeight = Math.max(...zCoords);
    features.forEach(feature => {
        const c = feature.geometry.coordinates;
        c[2] = c[2] - (features[0].properties.z || 0);
        if (!startPoint.x) {
            startPoint.x = c[0];
            startPoint.y = c[1];
            startPoint.z = c[2];
        }
    });
    // 航线分段
    const formatData = getSliceLine(features, parts.start, parts.end);
    flyRoute = formatData.flyRoute;
    linkRoute = formatData.linkRoute;
    // 绘制飞行航线
    const lineData = flyRoute.map(item => {
        return {
            type: "Feature",
            id: "xk-dashLine",
            geometry: {
                type: "LineString",
                coordinates: item
            },
            properties: {
                id: "xk-dashLine-" + 0
            }
        };
    });

    mapHandle?.clearLayer(wayLineName);
    mapHandle?.clearLayer(wayLineName + "old");

    if (!hideGuideLine) {
        showLinkRoute(linkRoute, options);
        // 连接线
        drawLine(startPoint, options);
    }
    // 单点的航线跳过绘制
    let lineColor = options.lineColor || "#eb6a14";
    let lineWidth = options.lineWidth || 0.5;
    drawDashLine(mapHandle, { zoom: true, clear: true, layerName: wayLineName, lineStyle: { color: lineColor, width: lineWidth }, beginLevel: 17, endLevel: 24 }, lineData);
    drawDashLine(
        mapHandle,
        {
            zoom: false,
            clear: true,
            layerName: wayLineName + "old",
            lineStyle: { color: lineColor, width: 2 },
            type: "def",
            beginLevel: 0,
            endLevel: 16
        },
        lineData
    );
    return { wayLineHeight, flyRoute };
}

function drawNewWayLineArr(features: Features[][], options: DrawWayParams, parts: { start: number[]; end: number[] }[]) {
    const { mapHandle, wayLineName, hideGuideLine } = options;
    const flyRoute: number[][][][] = [];
    const linkRoute: number[][][][] = [];
    const startPoint = { x: 0, y: 0, z: 0 };
    let wayLineHeight = 0;
    features.forEach((item, index) => {
        flyRoute.push([]);
        linkRoute.push([]);
        // 统一高度避免穿模
        const zCoords = item.map(f => {
            return f.geometry.coordinates[2];
        });
        wayLineHeight = Math.max(...zCoords);
        const partInfo = parts[index];
        item.forEach(feature => {
            const c = feature.geometry.coordinates;
            c[2] = c[2] - (item[0].properties.z || 0);
            if (!startPoint.x) {
                startPoint.x = c[0];
                startPoint.y = c[1];
                startPoint.z = c[2];
            }
        });
        const formatData = getSliceLine(item, partInfo.start, partInfo.end);
        flyRoute[index] = formatData.flyRoute;
        linkRoute[index] = formatData.linkRoute;
    });
    // 绘制飞行航线
    const lineData: any = [];
    flyRoute.forEach((item, index) => {
        const singleLine = item.map(single => {
            return {
                type: "Feature",
                id: "xk-dashLine-" + index,
                geometry: {
                    type: "LineString",
                    coordinates: single
                },
                properties: {
                    id: "xk-dashLine-" + index
                }
            };
        });
        lineData.push(...singleLine);
    });

    mapHandle?.clearLayer(wayLineName);
    mapHandle?.clearLayer(wayLineName + "old");

    if (!hideGuideLine) {
        showLinkRouteArr(linkRoute, options);
        // 连接线
        drawLine(startPoint, options);
    }
    // 单点的航线跳过绘制
    if (flyRoute.length >= 1) {
        let lineColor = options.lineColor || "#eb6a14";
        let lineWidth = options.lineWidth || 0.5;
        drawDashLine(mapHandle, { zoom: true, clear: true, layerName: wayLineName, lineStyle: { color: lineColor, width: lineWidth }, beginLevel: 17, endLevel: 24 }, lineData);
        drawDashLine(
            mapHandle,
            {
                zoom: false,
                clear: true,
                layerName: wayLineName + "old",
                lineStyle: { color: lineColor, width: 2 },
                type: "def",
                beginLevel: 0,
                endLevel: 16
            },
            lineData
        );
    }
    return { wayLineHeight, flyRoute };
}

// 根据索引切割飞行航线和非工作航线
function getSliceLine(data1: Features[], start: number[], end: number[]) {
    const flyRoute: number[][][] = [];
    const linkRoute: number[][][] = [];
    const data = data1.map(item => item.geometry.coordinates);
    if (!start || !end) {
        start = [1];
        end = [data1.length - 1];
    }
    start.forEach((startIndex, index) => {
        const endIndex = end[index];
        flyRoute.push(data.slice(startIndex, endIndex));
        if (index === 0) {
            linkRoute.push(data.slice(0, startIndex + 1));
        } else {
            linkRoute.push(data.slice(end[index - 1] - 1, startIndex + 1));
        }
        if (index === start.length - 1) {
            linkRoute.push(data.slice(endIndex - 1));
        }
    });
    return {
        flyRoute,
        linkRoute
    };
}

// 绘制起飞航线
function showStartRouteArr(lines: number[][][], options: DrawWayParams) {
    const { mapHandle, startName } = options;
    if (mapHandle) {
        mapHandle.clearLayer(startName);
        mapHandle.clearLayer(startName + "old");
        // 使用新接口绘制航线
        const lineData = [
            {
                type: "Feature",
                id: "dashLinestart",
                geometry: {
                    type: "MultiLineString",
                    coordinates: lines
                },
                properties: {
                    id: "dashLinestart"
                }
            }
        ];
        let lineColor = options.lineColor || "#eb6a14";
        let lineWidth = options.lineWidth || 0.5;
        const params = {
            lineStyle: {
                color: lineColor,
                width: lineWidth
            },
            zoom: true,
            clear: true,
            layerName: startName
        };
        drawDashLine(mapHandle, { ...params, beginLevel: 17, endLevel: 24 }, lineData);
        drawDashLine(
            mapHandle,
            {
                zoom: true,
                clear: true,
                layerName: startName + "old",
                lineStyle: { color: lineColor, width: 2 },
                type: "def",
                beginLevel: 0,
                endLevel: 16
            },
            lineData
        );
    }
}

// 绘制返航航线
function showEndRouteArr(lines: number[][][], options: DrawWayParams) {
    const { mapHandle, endName } = options;
    if (mapHandle) {
        mapHandle.clearLayer(endName);
        mapHandle.clearLayer(endName + "old");
        // 使用新接口绘制航线
        const lineData = [
            {
                type: "Feature",
                id: "dashLinestart",
                geometry: {
                    type: "MultiLineString",
                    coordinates: lines
                },
                properties: {
                    id: "dashLinestart"
                }
            }
        ];
        let lineColor = options.lineColor || "#eb6a14";
        let lineWidth = options.lineWidth || 0.5;
        const params = {
            lineStyle: {
                color: lineColor,
                width: lineWidth
            },
            zoom: false,
            clear: true,
            layerName: endName
        };
        drawDashLine(mapHandle, { ...params, beginLevel: 17, endLevel: 24 }, lineData);
        drawDashLine(
            mapHandle,
            {
                zoom: true,
                clear: true,
                layerName: endName + "old",
                lineStyle: { color: lineColor, width: 2 },
                type: "def",
                beginLevel: 0,
                endLevel: 16
            },
            lineData
        );
    }
}

export function drawWayLineCommon(waylineData: WayLineResult | WayLineResult[], options: DrawWayParams) {
    let wayLineHeight = 0;
    let startHeight = 0;
    const flyRoute: number[][] = [];
    const wayLineName = options.wayLineName;
    options.linkStartLine = wayLineName + "line";
    options.startName = wayLineName + "start";
    options.endName = wayLineName + "end";
    // 适配任务单航线
    if (!Array.isArray(waylineData)) {
        waylineData = [waylineData];
    }
    // 新数据新接口-单航线
    if (Array.isArray(waylineData) && waylineData.length === 1) {
        const features = waylineData[0].features;
        const partPoint = {
            start: waylineData[0].properties.spi_index,
            end: waylineData[0].properties.epi_index
        };
        if (features && features.length > 0) {
            const res = drawNewWayLine(features, options, partPoint);
            res.flyRoute.forEach(item => {
                flyRoute.push(...item);
            });
            startHeight = features[0].properties.z || 0;
        }
    }
    // 新数据新接口-多航线 + 预览多航线
    else if (Array.isArray(waylineData) && waylineData.length > 1) {
        const features = waylineData.map(item => {
            return item.features || [];
        });
        const partPoint = waylineData.map(item => {
            return {
                start: item.properties.spi_index,
                end: item.properties.epi_index
            };
        });
        if (features.length > 0) {
            const res = drawNewWayLineArr(features, options, partPoint);
            wayLineHeight = res.wayLineHeight;
            res.flyRoute.forEach(item => {
                item.forEach(poi => {
                    flyRoute.push(...poi);
                });
            });
            startHeight = features[0][0].properties.z || 0;
        }
    }
    return {
        wayLineHeight,
        startHeight,
        flyRoute
    };
}

export function clearWayLine(emap: any, layerName: string) {
    const wayLineName = layerName;
    const startName = wayLineName + "start";
    const endName = wayLineName + "end";
    emap.clearLayer(layerName);
    emap.clearLayer(wayLineName + "line");
    emap.clearLayer(startName);
    emap.clearLayer(endName);
    emap.clearLayer(endName + "old");
    emap.clearLayer(wayLineName + "old");
    emap.clearLayer(startName + "old");
}

export function getFrustumParams() {
    return {
        duration: 0.5,
        fovSettings: {
            WHRatio: 5280 / 3956, // 宽/高比
            HFOVDegree: 70.6, // 水平fov角度
            fDistance: 500 // 视锥体长度
        },
        advSettings: {
            planeHideThreshold: 2 / 3,
            duration: 0.6
        },
        cameraSettings: {
            mode: "hard",
            linkEnabled: false,
            pitchOffset: -20,
            linkDistance: 250
        }
    };
}

export function getTraceParams(parmas: TraceParams) {
    const { fieldKeys, layerName, shouldAnimate, tickCallback, enabledPolyline, posPoints, posListener } = parmas;
    return {
        firstViewOpt: {
            firstViewEnabled: false, // 是否使用第一人称
            headingOffset: -90,
            pitch: -25,
            range: 100
        },
        commonOpt: {
            zoom: false,
            tickCallback: tickCallback || null
        },
        packetOpt: {
            multiplier: 1.1, // 动画播放速度
            shouldAnimate, // 动画是否开始，或者停止;不播放动画，根据视频进度来移动位置
            distanceThreshold: 0, // 用来判断距离过近点得阈值，米；相距小于该值得两点被判定为相似点，可能会被合并
            range: "CLAMPED", // 动画达到终点时时钟的表现；UNBOUNDED：时钟继续计时；CLAMPED：时钟停止；LOOP_STOP：时钟回到起点
            id: layerName, // 图层id
            keepAnimation: true
        },
        posOpt: {
            lonKey: fieldKeys.lonKey, // 经度关键字
            latKey: fieldKeys.latKey, // 纬度关键字
            timeKey: fieldKeys.timeKey, // 时间关键字
            zKey: fieldKeys.zKey, // 时间关键字
            height: 1, // 一般位置的高度
            polylineHeightOffset: -0.1
        },
        enabledLabel: false,
        labelOpt: {
            enabledLabel: true,
            textLabel: "",
            text: "",
            fontLabel: "",
            font: 30,
            fillColorLabel: "",
            fillColorString: "rgba(255,255,0,1)",
            outlineColorStringLabel: "",
            outlineColorString: "rgba(0,255,0,1)",
            showBackground: true,
            backgroundColorStringLabel: "",
            backgroundColorString: "rgba(50,50,50,1)",
            backgroundPaddingLabel: "",
            backgroundPaddingX: 7,
            backgroundPaddingY: 5,
            backgroundPadding: [7, 5]
        },
        enabledModel: true, // 是否添加model，以及模型配置项
        modelOpt: {
            modelTypeLabel: "",
            modelType: "drone",
            scaleLabel: "",
            scale: 8,
            semiAxisLabel: "",
            minimumPixelSize: 0.1, // 忽略zoom的最小像素尺寸
            maximumScale: 10, // 最大缩放尺寸
            ellipseColorStringLabel: "",
            ellipseColorString: "#FFFF00FF",
            keepUp: true // 保持模型方向
        },
        enabledPath: true, // 已走轨迹线
        pathOpt: {
            colorString: "rgba(51, 204, 255, 1)",
            width: 6
        },
        enabledPolyline, // 迹线
        polylineOpt: {
            colorString: "rgba(255, 155, 0, 1)",
            width: 2,
            clampToGround: false
        },
        enabledEllipse: false, // 底座显示
        ellipseOpt: {
            semiMajorAxis: 20,
            semiMinorAxis: 20,
            colorString: "rgba(255,255,0,1)"
        },
        enabledArrow: false, // 指示线显示
        arrowOpt: {
            imgName: "arrow.png",
            semiMajorAxis: 3, // 长轴半径
            semiMinorAxis: 3, // 短轴半径
            height: 1, // 箭头高度
            heightReference: "NONE", // NONE || CLAMP_TO_GROUND || RELATIVE_TO_GROUND
            zIndex: 4,
            posOffset: 10, // 箭头向前的偏移量
            rotation: 180 // 箭头旋转角度
        },
        control: {
            x: 500,
            y: 830,
            width: 894
        },
        isDynamic: false,
        enabledEvent: false,
        eventOpt: {
            posPoints: posPoints || [],
            posThreshold: 10,
            posListener: posListener || null
        }
    };
}
