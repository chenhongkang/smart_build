// todo 随着layerMenu的变多，这里应该采用动态引入的逻辑了
import LayerMenu from "@/components/map-3d/layer-menu/layer-menu-1";
import LayerMenu2 from "@/components/map-3d/layer-menu/layer-menu-2";
import LayerMenu3 from "@/components/map-3d/layer-menu/layer-menu-3";
import LayerMenu4 from "@/components/map-3d/layer-menu/layer-menu-4";
import LayerMenu5 from "@/components/map-3d/layer-menu/layer-menu-5";
import LayerMenu6 from "@/components/map-3d/layer-menu/layer-menu-6";
import LayerMenu7 from "@/components/map-3d/layer-menu/layer-menu-7";
import LayerTool1 from "@/components/map-3d/layer-tool/layer-tool-1";
import LayerTool2 from "@/components/map-3d/layer-tool/layer-tool-2";

import InfoWindowBase from "@/components/map-3d/info-windows/info-window-base";
import InfoWindow1 from "@/components/map-3d/info-windows/info-window-1";
import InfoWindow3 from "@/components/map-3d/info-windows/info-window-3";
import InfoWindow4 from "@/components/map-3d/info-windows/info-window-4";
import InfoWindow5 from "@/components/map-3d/info-windows/info-window-5";
import InfoWindow6 from "@/components/map-3d/info-windows/info-window-6";
import InfoWindow7 from "@/components/map-3d/info-windows/info-window-7";
import InfoWindow8 from "@/components/map-3d/info-windows/info-window-8";
import InfoWindowXk from "@/components/map-3d/info-windows/info-window-xk";
import InfoWindowCreate from "@/components/map-3d/info-windows/info-window";

const components: any = {
    InfoWindowCreate,
    InfoWindowBase,
    InfoWindow1,
    InfoWindow3,
    InfoWindow4,
    InfoWindow5,
    InfoWindow6,
    InfoWindow7,
    InfoWindow8,
    InfoWindowXk,
    LayerMenu,
    LayerMenu2,
    LayerMenu3,
    LayerMenu4,
    LayerMenu5,
    LayerMenu6,
    LayerMenu7,
    LayerTool1,
    LayerTool2
};
const install: any = function(Vue: any) {
    if (install.installed) return;
    Object.keys(components).forEach(key => {
        Vue.component(key, components[key]);
    });
    install.installed = true;
};

export default { install };
