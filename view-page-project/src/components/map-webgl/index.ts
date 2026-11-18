import MapWebgl from "./map";
import XKLayerTree from "./layers/layer-tree";
import XKLayerTreeDetail from "./layers/layer-tree-detail";
import InfoWindowXk from "./info-windows/info-window";

const components: any = {
    MapWebgl,
    XKLayerTree,
    XKLayerTreeDetail,
    InfoWindowXk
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
