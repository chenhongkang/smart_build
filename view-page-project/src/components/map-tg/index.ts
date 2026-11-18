import MapTG from "./map";
import GraphicTG from "./layers/graphic";
import HeatMapTG from "./layers/heat-map";
import TraceTG from "./layers/trace";
import BuildingLinkTG from "./layers/buildingLink";
import TimeSettingTG from "./layers/time-setting";
import InfoWindowCreateTG from "./info-windows/info-window";

const components: any = {
    MapTG,
    GraphicTG,
    HeatMapTG,
    TraceTG,
    BuildingLinkTG,
    TimeSettingTG,
    InfoWindowCreateTG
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
