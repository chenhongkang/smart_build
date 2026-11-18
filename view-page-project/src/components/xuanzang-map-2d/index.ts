import XuanzangMap2d from "./map";
import SearchAroundMenu from "./layers/search-around/context-menu";
import SearchAroundXZ2d from "./layers/search-around";
import GraphicXZ2d from "./layers/graphic";
import InfoWindowCreateXZ2d from "./info-windows/info-window";
import MigrationLineXZ2d from "./layers/migration-line";
import DrawGeometryXZ2d from "./layers/draw-geometry";
import GraphicPlayerXZ2d from "./layers/play-graphic";
import ACGraphicXZ2d from "./layers/attribute-cluster-graphic";
import CirclePieXZ2d from "./layers/pie";
import CloudRasterXZ2d from "./layers/cloud-raster";
import MaskLayerXZ2d from "./layers/mask";
import ClassifiedGraphicXZ2d from "./layers/classified-graphic";
import WMSLayerXZ2d from "./layers/wms-layer";
import HeatMapXZ2d from "./layers/heat-map";
import GridXZ2d from "./layers/grid";
import FlashPointXZ2d from "./layers/flash-point";
import CascadeXZLayer from "./layers/cascade-layer";
import TraceXZ2d from "./layers/trace";
import LineXZ2d from "./layers/line";
import ZoomOperationXZ2d from "./layers/zoom-operation";
import PoiSearchXZ2d from "./layers/poi-search";
import PartsXZ2d from "./layers/parts";
import PartsNoPanelXZ2d from "./layers/parts-no-panel";
import BackendGraphicXZ2d from "./layers/backend-cluster-graphic";

const components: any = {
    XuanzangMap2d,
    InfoWindowCreateXZ2d,
    SearchAroundMenu,
    SearchAroundXZ2d,
    GraphicXZ2d,
    MigrationLineXZ2d,
    DrawGeometryXZ2d,
    GraphicPlayerXZ2d,
    ACGraphicXZ2d,
    CirclePieXZ2d,
    CloudRasterXZ2d,
    MaskLayerXZ2d,
    ClassifiedGraphicXZ2d,
    WMSLayerXZ2d,
    HeatMapXZ2d,
    GridXZ2d,
    CascadeXZLayer,
    TraceXZ2d,
    FlashPointXZ2d,
    LineXZ2d,
    ZoomOperationXZ2d,
    PoiSearchXZ2d,
    PartsXZ2d,
    PartsNoPanelXZ2d,
    BackendGraphicXZ2d
};
const install: any = function(Vue: any) {
    if (install.installed) return;
    Object.keys(components).forEach(key => {
        Vue.component(key, components[key]);
    });
};

if (typeof window !== "undefined" && window.Vue) {
    install(window.Vue);
}
export default { install };
