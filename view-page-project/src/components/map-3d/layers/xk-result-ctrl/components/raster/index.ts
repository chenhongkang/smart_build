import { Vue, Component, Prop, Emit, Watch } from "vue-property-decorator";
import { cloneDeep, isNil } from "lodash-es";
import Services from "../xk-services";
import { AoiResult, LayerData, LayerInfo } from "../interface";
import { drawCommonPoint, createInnerHtml } from "../funtion";
import { getPicUrl } from "@/common/utils/function";
import { XkInfoWindow } from "../info-window";

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
export class RasterLayer extends Vue {
    @Prop() emap!: any;
    @Prop() pointStyle!: any;

    layerName = "xk-raster-c-layer";
    selectCache: { [k: string]: string | number | LayerData } | null = null;
    infoId: string | null = null;
    currentModelLayer: LayerInfo | null = null;

    drawPoiPoints(points: { x: number; y: number }[]) {
        const { symbolUrl, scale } = this.pointStyle;
        const positions: any[] = [];
        points.forEach((point, index) => {
            const { x, y } = point;
            if (x && y) {
                const cPoint = {
                    id: `raster${index}`,
                    objectID: `raster${index}`,
                    center: { x, y },
                    x,
                    y,
                    symbolUrl: getPicUrl(symbolUrl),
                    backCircleRadius: 1000,
                    backImageRotatePeriod: 3,
                    enableCircleDiffusing: false,
                    attribute: cloneDeep(point)
                };
                positions.push(cPoint);
            }
        });

        if (positions.length === 0) {
            console.log("未查询到点");
            return;
        }
        const opt = {
            data: positions,
            layerParams: {
                zoom: true,
                clear: true,
                layerName: this.layerName,
                nearscale: scale,
                farscale: scale,
                fardis: 2000,
                neardis: 400,
                mouseOverEnabled: true,
                mouseClickEnabled: true,
                clickCallBack: this.clickCallBack
            },
            textOpts: {},
            effectStyle: {
                enabledBreatheEffect: true,
                overAnimationTime: 2,
                type: "diffusingCircle",
                diffusingEnable: true
            }
        };
        drawCommonPoint(this.emap, opt);
    }

    async getData() {
        const result = <any>await Services.getAoiList([2, 4]);
        if (result.hasError) {
            console.log("获取点失败");
            return;
        }
        const data = <AoiResult[]>result.result;
        const dataCahce: LayerData[] = [];
        let i = 0;
        let j = 0;
        data.forEach(item => {
            i++;
            const { centerLongitude, centerLatitude, layerVOList } = item;
            if (!layerVOList || layerVOList.length === 0) {
                return;
            }
            const info: LayerData = {
                x: centerLongitude,
                y: centerLatitude,
                data: [],
                name: item.poiName
            };
            layerVOList.forEach(layer => {
                j++;
                const { layerName, linkUrl, createTime, layerNames, layerType, objectKey, uuid } = layer;
                if (!linkUrl) {
                    return;
                }
                const layerInfo: LayerInfo = {
                    name: layerName,
                    time: createTime ? createTime.slice(0, 10) : "-",
                    id: `m${i}${j}`,
                    layerName: `xk-raster${i}${j}`,
                    url: linkUrl,
                    layers: layerNames,
                    layerType,
                    objectKey,
                    uuid
                };
                info.data.push(layerInfo);
            });
            dataCahce.push(info);
        });

        this.drawPoiPoints(dataCahce);
    }

    clickCallBack(info: { args: { [k: string]: string | number | LayerData }[] }) {
        const point = info.args[0];
        const { x, y, id, layerName } = point;
        if (this.selectCache && this.selectCache.id === id && this.selectCache.layerName === layerName && this.infoId) {
            return;
        }
        this.selectCache = point;
        const data = (<LayerData>this.selectCache.attribute).data;
        let height = 54 + data.length * 40;
        if (height > 300) {
            height = 300;
        }
        const { offsetY, offsetX } = this.pointStyle;
        createInnerHtml(this.emap, { x: <number>x, y: <number>y, offsetLeft: -150 - offsetX, offsetTop: -1 * height - offsetY }, this.createInnerHtmlCb);
    }

    createInnerHtmlCb(domids: string[][]) {
        if (!domids || domids.length === 0 || !this.selectCache) {
            return;
        }
        const domId = domids[0][0];
        const iframe = <HTMLObjectElement>document.getElementsByClassName("globemap-iframe")[0];
        const iframeDoc = iframe.contentDocument;
        const container = (<Document>iframeDoc).getElementById(domId);
        if (container) {
            this.infoId = domId;
            container.innerHTML = "";
            container.style.pointerEvents = "auto";
            const componentProps = {
                info: {
                    name: (<LayerData>this.selectCache.attribute).name,
                    children: (<LayerData>this.selectCache.attribute).data
                },
                close: this.closeInfo,
                preview: this.previewModel
            };
            const componentEx = new XkInfoWindow({ propsData: componentProps });
            componentEx.$mount();
            const el = componentEx.$el;
            container.innerHTML = "";
            container.appendChild(el);
        }
    }

    closeInfo() {
        if (this.infoId) {
            const tagName = "xk-info-globe";
            this.emap.clearLayer(tagName);
            this.infoId = null;
        }
        this.closeLayer();
    }

    closeLayer() {
        if (this.currentModelLayer) {
            this.hideModel(this.currentModelLayer);
            this.currentModelLayer = null;
            this.setLayerVisiableLevel(0, 24);
        }
    }

    setLayerVisiableLevel(beginLevel: number, endLevel: number) {
        this.emap.setLayerVisiableLevel(this.layerName, beginLevel, endLevel);
        const tagName = "xk-info-globe";
        this.emap.setLayerVisiableLevel(tagName, beginLevel, endLevel);
    }

    previewModel(item: LayerInfo | null) {
        if (!item) {
            this.closeLayer();
            return;
        }
        if (this.currentModelLayer) {
            if (item.name === this.currentModelLayer.name) {
                return;
            }
            this.hideModel(this.currentModelLayer);
        }
        this.currentModelLayer = item;
        this.addModel(item);
        this.setLayerVisiableLevel(0, 18);
    }

    addModel(o: { layerName: string; url: string; layers?: string; layerType?: number }) {
        const { layerName, url, layers, layerType } = o;
        const image: any = {
            type: "image",
            visible: true,
            driver: layerType === 2 ? "wms" : "wmts",
            maximumLevel: 21,
            tileWidth: 256,
            tileHeight: 256,
            tilingScheme: "geodetic", // 'geodetic'/'mercator'
            srs: "EPSG:4326",
            name: layerName,
            url: url,
            parameters: {}
        };
        if (layerType === 2) {
            image.parameters = {
                service: "WMS",
                format: "image/png",
                transparent: true,
                // 接口更新后的cim参数
                serviceUid: null,
                LAYERS: layers,
                SRS: "EPSG:4326"
            };
            image.layers = layers;
        } else {
            image.style = "default";
            image.layer = layers;
            image.credit = "Egova";
            image.format = "image/png";
            image.subdomains = [];
            image.tilingScheme = "geodetic";
            image.tileMatrixSet = "tdt";
            image.tileMatrixLabels = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22"];
        }
        this.emap.addCIMMap(image);
    }

    hideModel(o: { layerName: string; url: string }) {
        const { layerName, url } = o;
        this.emap.setLayerVisible({
            type: "image",
            name: layerName,
            url,
            visible: false
        });
    }

    mounted() {
        this.getData();
    }

    beforeDestroy() {
        this.emap.clearLayer(this.layerName);
        this.closeInfo();
    }
}
