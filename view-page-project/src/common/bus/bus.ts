import Vue from "vue";
import { find } from "lodash-es";

const Bus: any = new Vue();
const busList: any = {};

const getKey = (type: string | any[]) => {
    return Array.isArray(type) ? type.join(",") : type;
};

const destroyFun = function(this: any) {
    const currentEvents = busList[this._uid];
    if (!currentEvents) return;
    for (const type in currentEvents) {
        Bus.$off(type);
    }
    delete busList[this._uid];
    if (localStorage.isTestBus) {
        console.log("测试销毁后", Bus._events);
    }
    if (localStorage.isTestBusList) {
        console.log("测试销毁后", busList);
    }
};

const addDestroy = function(vm: { $options: { destroyed: any }; _uid: any }) {
    const destroyed = vm.$options.destroyed;
    if (!busList[vm._uid]) busList[vm._uid] = {};
    if (!destroyed.includes(destroyFun)) destroyed.push(destroyFun);
};

export default {
    $on: (type: string | string[], func: Function, vm: { $options: { destroyed: any }; _uid: any; onInteraction: any[]; style: any; $el: any }) => {
        addDestroy(vm);
        busList[vm._uid][getKey(type)] = func;
        // const interaction = find(vm.onInteraction, ["id", type]);
        // if (interaction?.action === "component") {
        //     Bus.$on(type, (...para: any[]) => {
        //         vm.$el?.style?.setProperty?.("--animate-duration", interaction.animate === "close" ? "0s" : "1s");
        //         func(...para);
        //     });
        // } else {
        //     Bus.$on(type, func);
        // }
        Bus.$on(type, func);
        if (localStorage.isTestBus) {
            console.log("测试注册后", Bus._events);
        }
        if (localStorage.isTestBusList) {
            console.log("测试注册后", busList);
        }
    },
    $off: (type: string | any[] | undefined, func: Function | undefined, vm: { $options: { destroyed: any }; _uid: any }) => {
        if (!type) {
            delete busList[vm._uid];
            Bus.$off();
            return;
        }
        if (vm) delete busList[vm._uid][getKey(type)];
        if (func) {
            Bus.$off(type, func);
        } else {
            Bus.$off(type);
        }
    },
    $once: (evt: string | string[], fun: any) => Bus.$once(evt, fun),
    $emit: (evt: string, ...params: any) => Bus.$emit(evt, ...params)
};
