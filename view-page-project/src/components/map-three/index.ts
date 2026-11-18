import MapThree from "./map";
import GraphicThree from "./layers/graphic";
import LineThree from "./layers/line";
import GridThree from "./layers/grid";
import BarThree from "./layers/bar";
import MigrationLineThree from "./layers/migration-line";

const components: any = {
    MapThree,
    GraphicThree,
    LineThree,
    GridThree,
    BarThree,
    MigrationLineThree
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
