import Vue from "vue";
import { isMapCode } from "./function";

function getCompt(item: any, code?: string) {
    let curcode = code || item?.base?.code || item?.code;
    if (curcode) return Vue.component(curcode);
}

function getComponent(item: any, code?: string) {
    let configs: any = {};
    let curComponent: any = getCompt(item, code);
    if (curComponent) configs = curComponent?.getConfigs(item.style);
    return configs;
}

function getComponentInstance(this: any, val: string) {
    let instance = this;
    let curInstance = null;
    for (const item of instance.$children) {
        if (item) {
            if (((item.$el?.dataset?.name && item.$el?.dataset?.name === val) || (item.$el?.dataset?.module && item.$el.dataset.module === val)) && !item.$vnode?.tag?.includes("ViewGroup")) {
                curInstance = item;
                break;
            } else {
                const res = item.getInstance(val);
                if (res) {
                    curInstance = res;
                    break;
                }
            }
        }
    }

    if (curInstance) return curInstance;
}

// isGet 留着
function getCode(item: any, isGet = false) {
    let code = item?.base?.code || item.code;
    if (!isMapCode(item)) {
        let version = item?.base?.version.replaceAll(".", "");
        code = `${item?.base?.code}${version}`;
    }
    return code;
}

const pageModes: any = {
    view: "view",
    create: "edit"
};

function getLoadMode(this: any) {
    return pageModes[this.$route.name];
}

Vue.prototype.getCode = getCode;
Vue.prototype.getCmp = getComponent;
Vue.prototype.getCmpt = getCompt;
Vue.prototype.getInstance = getComponentInstance;
Vue.prototype.getLoadMode = getLoadMode;
