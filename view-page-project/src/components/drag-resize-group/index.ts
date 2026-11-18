import ViewGroup from "./view-group";

const install: any = function(Vue: any) {
    if (install.installed) return;
    install.installed = true;
    Vue.component("view-group", ViewGroup);
};

if (typeof window !== "undefined" && window.Vue) {
    install(window.Vue);
}

export default { install };

export { on, off, once } from "./utils/dom";
export { ViewGroup };
