import { getRandom } from "@/common/utils/function";

// hth 用于对第三方api实例进行适配，转换方法
export default function(instance: any) {
    instance.isThirdParty = true;

    // centerAndZoom
    if (!instance.centerAndZoom) {
        instance.centerAndZoom = () => {
            console.log("freedo centerAndZoom!");
        };
    } else {
        console.log("centerAndZoom 接口参数适配");
    }

    // flyTo
    if (!instance.flyTo) {
        instance.flyTo = () => {
            console.log("freedo flyTo!");
        };
    } else {
        console.log("flyTo 接口参数适配");
    }

    // showLayer
    if (!instance.showLayer) {
        instance.showLayer = (layerName: string, type: string) => {
            switch (type) {
                case "marker": {
                    instance.marker.showByGroupId(layerName);
                    break;
                }
                case "polyline": {
                    instance.polyline.show(layerName);
                    break;
                }
                case "polygon": {
                    instance.polygon.show(layerName);
                    break;
                }
                default: {
                    console.log("Empty action received.");
                }
            }
        };
    } else {
        console.log("showLayer 接口参数适配");
    }

    // hideLayer
    if (!instance.hideLayer) {
        instance.hideLayer = (layerName: string, type: string) => {
            switch (type) {
                case "marker": {
                    // added brackets
                    instance.marker.hideByGroupId(layerName);
                    break;
                } // added brackets
                case "polyline": {
                    // added brackets
                    instance.polyline.hide(layerName);
                    break;
                }
                case "polygon": {
                    instance.polygon.hide(layerName);
                    break;
                }
                default: {
                    console.log("Empty action received.");
                }
            }
        };
    } else {
        console.log("hideLayer 接口参数适配");
    }

    // clearLayer
    if (!instance.clearLayer) {
        instance.clearLayer = (layerName: string, type: string) => {
            switch (type) {
                case "marker": {
                    // added brackets
                    instance.marker.deleteByGroupId(layerName);
                    break;
                } // added brackets
                case "polyline": {
                    // added brackets
                    instance.polyline.delete(layerName);
                    break;
                }
                case "polygon": {
                    instance.polygon.clear();
                    break;
                }
                default: {
                    console.log("Empty action received.");
                }
            }
        };
    } else {
        console.log("clearLayer接口参数适配");
    }

    // getCameraMes
    if (!instance.getCameraMes) {
        instance.getCameraMes = (cb: Function) => {
            instance.camera.get((res: { x: number; y: number; z: number; yaw: number; roll: number; pitch: number }) => {
                const newRes = {
                    longitude: res?.x,
                    latitude: res?.y,
                    height: res?.z,
                    heading: res?.yaw,
                    roll: res?.roll,
                    pitch: res?.pitch,
                    level: undefined
                };
                cb(newRes);
            });
        };
    } else {
        console.log("getCameraMes接口参数适配");
    }

    // clickLayerElement
    if (!instance.clickLayerElement) {
        instance.clickLayerElement = () => {
            console.log("clickLayerElement");
        };
    } else {
        console.log("clickLayerElement 接口参数适配");
    }

    // flyToLayerElement
    if (!instance.flyToLayerElement) {
        instance.flyToLayerElement = () => {
            console.log("flyToLayerElement");
        };
    } else {
        console.log("flyToLayerElement 参数适配");
    }

    // drawPoints
    if (!instance.drawPoints) {
        instance.drawPoints = async (layerName: string, dataInfo: Array<any>, newOpt: any) => {
            instance.marker.clear();
            //支持经纬度坐标和普通投影坐标两种类型
            const scale = newOpt.common.scale;
            const zoom = newOpt.common.zoom;
            let fontColor = newOpt.textStyle.fillColor;
            if (fontColor.includes("rgba(")) {
                let val: any = fontColor.match(/(\d(\.\d+)?)+/g);
                fontColor = [val[0] / 255, val[1] / 255, val[2] / 255, Number(val[3])];
            }

            // todo: coordinateType与coordinate的经纬度的自动转换和适配还需要完善
            for (let data of dataInfo) {
                data.groupId = layerName;
                data.userData = "";
                data.coordinateType = 0; // 坐标系类型，取值0(Projection), 1(WGS84)
                data.coordinate = [495269.37 + 200 * getRandom(), 2491073.25, 25.4];
                // data.anchors = [-25, 50]; //锚点，设置Marker的整体偏移，取值规则和imageSize设置的宽高有关，图片的左上角会对准标注点的坐标位置。示例设置规则：x=-imageSize.width/2，y=imageSize.height
                data.imageSize = [50 * scale, 50 * scale]; //图片的尺寸
                data.text = data.textValue;
                data.fontSize = newOpt.textStyle.fontSize * scale;
                data.fontColor = fontColor; // newOpt.textStyle.fillColor; // todo:需要转成[0.5,0.5,0.5,1];这种
                // data.textOffset = [newOpt.textStyle.textStartX, newOpt.textStyle.textStartY];
                // data.fontOutlineSize = newOpt.textStyle.borderLineWidth;
                // data.fontOutlineColor = newOpt.textStyle.borderLineColor;
                data.imagePath = newOpt.textStyle.symbolUrl;
                data.displayMode = 2;
            }
            await instance.marker.add(dataInfo);
            if (zoom) {
                instance.marker.focusAll();
            }
        };
    } else {
        console.log("drawPoints 参数适配");
    }

    // regionOperation
    if (!instance.regionOperation) {
        instance.regionOperation = async (options: any, geojson: any) => {
            const layerName = options.layerName;
            if (!layerName) {
                return;
            }

            const zoom = options.commonSetting.zoom;
            const outlineWidth = options.appearanceSetting.outlineWidth;
            const showOutline = options.appearanceSetting.outline;
            let lineColor = options.appearanceSetting.stroke;
            if (lineColor.includes("rgba(")) {
                let val: any = lineColor.match(/(\d(\.\d+)?)+/g);
                lineColor = [val[0] / 255, val[1] / 255, val[2] / 255, Number(val[3])];
            }

            const coordinates = [];
            if (Array.isArray(geojson?.features)) {
                for (let feature of geojson.features) {
                    let coords = feature?.geometry?.coordinates;
                    if (!coords) {
                        continue;
                    }
                    for (let coord of coords) {
                        coordinates.push(coord);
                    }
                }
            }

            instance.polygon.clear();
            let o = {
                id: layerName,
                // coordinates: [[488545.9375, 2491134.5, 1.0], [488235.9375, 2490811.5, 1.0], [487774.5625, 2491299.25, 1.0], [488081.59375, 2491625.5, 1.0]],
                coordinates,
                coordinateType: 0, // 0为Projection类型，1为WGS84类型，默认值：0
                range: [-100, 10000], //可视范围：[近裁距离, 远裁距离]，取值范围: [任意负值, 任意正值]
                color: [0, 0, 1, 1], //多边形的填充颜色
                frameColor: lineColor, //边框颜色
                frameThickness: showOutline ? outlineWidth / 100 : 0, //边框厚度
                intensity: 1, //亮度
                // style: PolygonStyle.SingleColor,//单色 请参照API开发文档选取枚举
                depthTest: false //是否做深度检测
            };
            await instance.polygon.add(o);
            if (zoom) {
                instance.polygon.focus(layerName);
            }
        };
    } else {
        console.log("regionOperation 参数适配");
    }

    return instance;
}
