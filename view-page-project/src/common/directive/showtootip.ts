import { Directive, VNode } from "vue";
const showTextTootip: Directive = {
    inserted: (el, binding, vnode) => {
        const { value } = binding;
        setAttributeForEle(el, value, vnode);
    },
    componentUpdated: (el, binding, vnode) => {
        const { value } = binding;
        setAttributeForEle(el, value, vnode);
    }
};

const setAttributeForEle = function(el: HTMLElement, bindingValue: string, vnode: VNode) {
    const isTextOverflow = calcTextOverflow(el);
    const { componentInstance, componentOptions } = vnode;
    if (isTextOverflow) {
        // 文字溢出后，统一设置cursor
        el.style.cursor = "pointer";
    }
    if (componentOptions?.tag === "a-tooltip") {
        // 如果使用了antDesign中的tootip组件，文字溢出才触发tootip效果
        if (isTextOverflow) return;
        componentInstance?.$destroy();
    } else {
        // 如果是普通HTML节点，文字溢出时设置title属性
        if (isTextOverflow || bindingValue) {
            el.setAttribute("title", bindingValue || el.textContent || "");
            el.style.cursor = "pointer";
        }
    }
};

const calcTextOverflow = function(el: HTMLElement) {
    const range = document.createRange();
    range.setStart(el, 0);
    range.setEnd(el, el.childNodes.length);
    const { width: rangeWidth, height: rangeHeight } = range.getBoundingClientRect();
    const { width: domWidth, height: domHeight } = el.getBoundingClientRect();
    // const rangeWidth = range.getBoundingClientRect().width;
    const paddingLR = (parseInt(getStyle(el, "padding-left"), 10) || 0) + (parseInt(getStyle(el, "padding-right"), 10) || 0);
    // boundRect存在小数点误差，需要四舍五入
    const isOverflowW = Math.round(rangeWidth + paddingLR) > Math.round(domWidth) || el.scrollWidth > el.offsetWidth;

    // const rangeHeight = range.getBoundingClientRect().height;
    const paddingTB = (parseInt(getStyle(el, "padding-top"), 10) || 0) + (parseInt(getStyle(el, "padding-bottom"), 10) || 0);
    const isOverflowH = Math.round(rangeHeight + paddingTB) > Math.round(domHeight) || el.scrollHeight > el.offsetHeight;

    return isOverflowW || isOverflowH;
};
const SPECIAL_CHARS_REGEXP = /([\:\-\_]+(.))/g;

/**
 * @description 正则匹配成功后的新字符串生成函数
 * @param {string} match 匹配到的字符串
 * @param {string} separator 正则中第一个括号匹配的字符串
 * @param {string} letter 正则中第二个括号匹配的字符串
 * @param {number} offset 匹配到的字符串在原字符串中的偏移量（也就是位置）
 */
const replaceFn = function(match: string, separator: string, letter: string, offset: number) {
    return offset ? letter.toUpperCase() : letter;
};

const camelCase = function(name: string) {
    return name.replace(SPECIAL_CHARS_REGEXP, replaceFn);
};

const getStyle = function(element: HTMLElement, styleName: string) {
    if (!element || !styleName) return null;
    styleName = camelCase(styleName);
    if (styleName === "float") {
        styleName = "cssFloat";
    }
    try {
        const computed: any = document.defaultView?.getComputedStyle(element, "");
        return (<any>element.style)[styleName] || computed ? computed?.[styleName] : null;
    } catch (e) {
        return (<any>element.style)[styleName];
    }
};
export default showTextTootip;
