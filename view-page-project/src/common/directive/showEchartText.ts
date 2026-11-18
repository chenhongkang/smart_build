import { isFunction } from "lodash-es";
import { DirectiveOptions, VNode } from "vue";
interface EchartEvent {
    [props: string]: any;
}
// 需要再echart组件上注册事件@mousemove="handleMouseMove实现实现功能，@mouseout="handleMouseLeave"优化效果

/**
 * flag: 是否开启该功能
 * x: toolTip横向偏移量（px）
 * y: toolTip纵向偏移量（px）
 * type: 针对特定类型数据（数据，x轴，y轴）生效
 * moveEventName: move事件名称
 * leaveEventName: leave事件名称
 * exclude: {key: value}表示echartEvent对象中存在key=value时，隐藏tooltip
 * formatter: 自定义内容
 */
interface PropData {
    flag?: boolean;
    x: number;
    y: number;
    moveEventName: string;
    leaveEventName: string;
    type?: Array<CompType>;
    exclude?: { [props: string]: string };
    formatter?: (echartEvent: EchartEvent) => string;
}

type CompType = "yAxis" | "xAxis" | "series";

const showEchartText: DirectiveOptions = {
    inserted: (el, binding, vnode) => {
        if (binding.value.flag === false) {
            return;
        }
        new EchartText(el, binding, vnode);
    }
};

class EchartText {
    constructor(el: HTMLElement, binding: any, vnode: VNode) {
        Object.assign(this.propData, binding.value);
        this.appendToolTip(el);
        this.addMouseListener(vnode);
    }
    toolTipDom = document.createElement("div");
    propData: PropData = {
        x: 10,
        y: 10,
        moveEventName: "handleMouseMove",
        leaveEventName: "handleMouseLeave"
    };

    addMouseListener(vnode: VNode) {
        ((vnode.componentInstance as Vue).$parent as any)[this.propData.moveEventName] = this.updateToolTip.bind(this);
        ((vnode.componentInstance as Vue).$parent as any)[this.propData.leaveEventName] = this.hideToolTip.bind(this);
        // vnode.componentInstance.$parent.handleMouseEnter = debounce(updateToolTip, 10);
    }

    appendToolTip(el: HTMLElement) {
        this.initDefaultStyle(this.toolTipDom);
        el.appendChild(this.toolTipDom);
    }

    initDefaultStyle(toolTipDom: HTMLElement) {
        Object.assign(toolTipDom.style, {
            opacity: "0",
            position: "absolute",
            top: 0,
            left: 0,
            padding: "5px 5px",
            fontSize: "12px",
            lineHeight: "18px",
            color: "#575757",
            background: "#ffffff",
            boxShadow: "0 1px 4px 0 rgba(0, 0, 0, 0.2)",
            borderRadius: "4px",
            transition: "all"
        });
    }

    updateToolTip(echartEvent: EchartEvent) {
        const { event, value, componentType, data, name } = echartEvent;
        const formateFn = this.propData.formatter;
        const formateValue = formateFn && isFunction(formateFn) && formateFn(echartEvent);

        if (!this.isCorrectType(componentType) || this.isExclude(echartEvent)) {
            this.hideToolTip();
        } else if (componentType === "series") {
            const seriesText = data?.text || name;
            this.updateToolTipStyle(formateValue ? formateValue : seriesText, event.offsetX, event.offsetY);
            this.showToolTip();
        } else {
            this.updateToolTipStyle(formateValue ? formateValue : value, event.offsetX, event.offsetY);
            this.showToolTip();
        }
    }

    showToolTip() {
        this.toolTipDom.style.opacity = "1";
    }

    updateToolTipStyle(text: string, x: number, y: number) {
        this.toolTipDom.innerHTML = text;
        this.toolTipDom.style.transform = `translate(${x + this.propData.x}px, ${y + this.propData.y}px)`;
    }

    hideToolTip() {
        this.toolTipDom.style.opacity = "0";
    }

    destroyToolTip(el: HTMLElement) {
        el.removeChild(this.toolTipDom);
    }

    isCorrectType(currentType: string) {
        return !this.propData.type || this.propData.type?.includes(currentType as CompType);
    }

    isExclude(echartEvent: EchartEvent) {
        if (!this.propData.exclude) {
            return false;
        } else {
            return Object.keys(this.propData.exclude).some(key => {
                return echartEvent[key] === this.propData.exclude?.[key];
            });
        }
    }
}

export default showEchartText;
