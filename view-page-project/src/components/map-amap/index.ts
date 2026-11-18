import MapAmap from "./map";
import GraphicAmap from "./layers/graphic";
import HeatMapAmap from "./layers/heat-map";
import MassivePointAmap from "./layers/massive-point";
import ModelAmap from "./layers/model";
import WallAmap from "./layers/wall";
import MaskLayerAmap from "./layers/mask";
import InfoWindowCreateAmap from "./info-windows/info-window";
import PrismLayerAmap from "./layers/prism";
import LineAmap from "./layers/line";
import GridAmap from "./layers/grid";
import ImageLayer from "./layers/image-layer";
import SearchAround from "./layers/search-around";
import SearchAroundMenuAmap from "./layers/search-around/context-menu";
import TrafficLayerAmap from "./layers/traffic";
import LaserLayerAmap from "./layers/laser";
import ScatterPointAmap from "./layers/scatter-point";
import PulseLineAMap from "./layers/pulse-line";
import PulseLinkAMap from "./layers/pulse-link";
import LabelGraphicAmap from "./layers/label-graphic";
import WMSAmap from "./layers/wms";

const components: any = {
    InfoWindowCreateAmap,
    MapAmap,
    GraphicAmap,
    HeatMapAmap,
    MassivePointAmap,
    ModelAmap,
    WallAmap,
    MaskLayerAmap,
    PrismLayerAmap,
    LineAmap,
    GridAmap,
    ImageLayer,
    SearchAround,
    SearchAroundMenuAmap,
    TrafficLayerAmap,
    LaserLayerAmap,
    ScatterPointAmap,
    PulseLineAMap,
    PulseLinkAMap,
    LabelGraphicAmap,
    WMSAmap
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
