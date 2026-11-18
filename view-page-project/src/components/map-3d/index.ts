import Map3d from "./map";
import Graphic from "./layers/graphic";
import GraphicClassifiedWebGL from "./layers/classified-graphic";
import HeatMap from "./layers/heat-map";
import Trace from "./layers/trace";
import Grid from "./layers/grid";
import WMSLayer from "./layers/wmsLayer";
import Line3D from "./layers/line";
import Parts3d from "./layers/parts";
import MigrationLineWebGL from "./layers/migration-line";
import StaticLayer3D from "./layers/staticLayer";
import PathPlanning from "./layers/pathPlanning";
import SearchAround3D from "./layers/searchAround";
import DroneLayer3D from "./layers/drone";
import DockLayer3D from "./layers/dock";

import UavTraceLayer from "./layers/video-and-trace";
import WayPoint3D from "./layers/waypoint";
import CascadeLayer3D from "./layers/cascade-layer";
import Cockpit from "./layers/cockpit";
import PointSelect from "./layers/point-select";
import Histogram3D from "./layers/histogram";
import XkResultCtrl from "./layers/xk-result-ctrl";
import Model3D from "./layers/model";
import Wall from "./layers/wall";
import WebGL3DTitle from "./layers/3dtile";
import DrawGeometry3D from "./layers/draw-geometry";

const components: any = {
    Map3d,
    Graphic,
    GraphicClassifiedWebGL,
    HeatMap,
    Trace,
    Wall,
    Grid,
    WMSLayer,
    Line3D,
    Parts3d,
    MigrationLineWebGL,
    StaticLayer3D,
    PathPlanning,
    SearchAround3D,
    DroneLayer3D,
    DockLayer3D,
    UavTraceLayer,
    WayPoint3D,
    CascadeLayer3D,
    Cockpit,
    PointSelect,
    Histogram3D,
    XkResultCtrl,
    Model3D,
    WebGL3DTitle,
    DrawGeometry3D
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
