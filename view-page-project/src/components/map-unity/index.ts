import MapUnity from "./map";
import GraphicUnity from "./layers/graphic";
import GraphicClassifiedUnity from "./layers/classified-graphic";
import LineUnity from "./layers/line";
import MigrationLineUnity from "./layers/migration-line";
import GridUnity from "./layers/grid";
import TraceUnity from "./layers/trace";
import BuildingLink from "./layers/buildingLink";
import BuildingRelation from "./layers/buildingRelation";
import HeatMapUnity from "./layers/heat-map";
import StaticLayerUnity from "./layers/staticLayer";
import PartsUnity from "./layers/parts";
import SearchAround from "./layers/searchAround";
import CascadeLayerUnity from "./layers/cascade-layer";
import DynamicTrace from "./layers/dynamic-trace";
import StandardPoint from "./layers/standard-point";
import ModelUnity from "./layers/model";
import InfoWindowCreateUntiy from "./info-windows/info-window";

const components: any = {
    MapUnity,
    GraphicUnity,
    LineUnity,
    MigrationLineUnity,
    GraphicClassifiedUnity,
    GridUnity,
    TraceUnity,
    BuildingLink,
    BuildingRelation,
    HeatMapUnity,
    StaticLayerUnity,
    PartsUnity,
    SearchAround,
    InfoWindowCreateUntiy,
    CascadeLayerUnity,
    DynamicTrace,
    StandardPoint,
    ModelUnity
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
