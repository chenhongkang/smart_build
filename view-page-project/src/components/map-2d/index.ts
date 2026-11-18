import Map2d from "./map";
import Graphic2d from "./layers/graphic";
import HeatMap2d from "./layers/heat-map";
import InfoWindowCreate2d from "./info-windows/info-window";
import Grid2d from "./layers/grid";
import WMSLayer2d from "./layers/wms-layer";
import FlashPoint2d from "./layers/flash-point";
import ChartLayer from "./layers/chart";
import Trace2d from "./layers/trace";
import RealtimeTrace2d from "./layers/trace-realtime";
import CirclePie2d from "./layers/pie";
import Parts2d from "./layers/parts";
import Line2d from "./layers/line";
import ClassifiedGraphic2d from "./layers/classified-graphic";
import SearchAround2d from "./layers/search-around";
import CascadeLayer from "./layers/cascade-layer";
import SearchAroundMenu from "./layers/search-around/context-menu";
import MigrationLine2d from "./layers/migration-line";
import DrawGeometry2d from "./layers/draw-geometry";
import GraphicPlayer from "./layers/play-graphic";
import PartsNoPanel2d from "./layers/parts-no-panel";
import MaskLayer from "./layers/mask";
import CloudRaster2d from "./layers/cloud-raster";
import ACGraphic2d from "./layers/attribute-cluster-graphic";

const components: any = {
    Map2d,
    Graphic2d,
    HeatMap2d,
    InfoWindowCreate2d,
    Grid2d,
    WMSLayer2d,
    FlashPoint2d,
    ChartLayer,
    Trace2d,
    RealtimeTrace2d,
    CirclePie2d,
    Parts2d,
    Line2d,
    ClassifiedGraphic2d,
    SearchAround2d,
    CascadeLayer,
    SearchAroundMenu,
    MigrationLine2d,
    DrawGeometry2d,
    GraphicPlayer,
    PartsNoPanel2d,
    MaskLayer,
    CloudRaster2d,
    ACGraphic2d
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
