import { ElementEvent } from "echarts";
import { Directive } from "vue";
const flugMap: { [prop: string]: number } = {};

function isNotFocusable(el: Element) {
    return isNaN(parseInt(el.getAttribute("tabindex") as string));
}

function setFocusable(el: Element) {
    el.setAttribute("tabindex", "-1");
}

const focusOutside: Directive = {
    bind(el: any, binding: any, vnode: any) {
        /**
         * callback: 点击外部的回调函数
         * key: 相同的key表示绑定为同一个回调函数
         */
        const { callback, key } = binding.value;

        if (isNotFocusable(el)) setFocusable(el);

        el.__vuefocusin__ = () => {
            clearTimeout(flugMap[key]);
            delete flugMap[key];
        };
        el.__vuefocusout__ = (e: ElementEvent) => {
            flugMap[key] = setTimeout(() => {
                if (callback) {
                    callback();
                }
            }, 10);
        };
        el.addEventListener("focusin", el.__vuefocusin__);
        el.addEventListener("focusout", el.__vuefocusout__);
    },
    unbind(el: any, binding: any) {
        const { key } = binding.value;
        clearTimeout(flugMap[key]);
        delete flugMap[key];

        el.addEventListener("focusin", el.__vuefocusin__);
        el.addEventListener("focusout", el.__vuefocusout__);
        delete el.__vuefocusin__;
        delete el.__vuefocusout__;
    }
};

export default focusOutside;
