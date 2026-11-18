import CustomEngineLayerXZ3d from "./layers/custom-engine";
import XuanzangMap3d from "./map";
import LineXZ3d from "./layers/line";
import HeatMapXZ3d from "./layers/heat-map";
import ClassifiedGraphicXZ3d from "./layers/classified-graphic";
import InfoWindowCreateXZ3d from "./info-windows/info-window";
import GridXZ3d from "./layers/grid";
import WmsXZ3d from "./layers/wms";
import StaticLayerXZ3d from "./layers/staticLayer";
import CascadeLayerXZ3d from "./layers/cascade-layer";
import DrawGeometryXZ3d from "./layers/draw-geometry";
import WallXZ3d from "./layers/wall";
import TilesetXZ3d from "./layers/3dtile";
import ModelXZ3d from "./layers/model";
import TraceXZ3d from "./layers/trace";
import PathPlanningXZ3d from "./layers/pathPlanning";
import SearchAroundXZ3d from "./layers/searchAround";
import HistogramXZ3d from "./layers/histogram";
import PartsXZ3d from "./layers/parts";
import MeasureDistanceXZ3d from "./layers/measure-distance";

const components: any = {
    CustomEngineLayerXZ3d,
    XuanzangMap3d,
    LineXZ3d,
    ClassifiedGraphicXZ3d,
    GridXZ3d,
    InfoWindowCreateXZ3d,
    HeatMapXZ3d,
    WmsXZ3d,
    StaticLayerXZ3d,
    CascadeLayerXZ3d,
    DrawGeometryXZ3d,
    WallXZ3d,
    TilesetXZ3d,
    ModelXZ3d,
    TraceXZ3d,
    PathPlanningXZ3d,
    SearchAroundXZ3d,
    PartsXZ3d,
    HistogramXZ3d,
    MeasureDistanceXZ3d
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
