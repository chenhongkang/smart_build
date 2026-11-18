import { Vue, Component, Prop } from "vue-property-decorator";
import { hexToRgbA } from "@/common/utils/function";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

export const arrowHeight = 25;
export const arrowWidth = 101;
export const arrowtopMargin = 5;

export const headerHeight = 45;
export const headerLinePosY = 54;
export const headerBoldLineStartX = 51;
export const headerBoldLineMarginRight = 80;
export const headerStartLineLength = 37;
export const headerRectStartY = 49;
export const headerRectEndY = 53;

export const contentRectNum = 6;
export const contentMarginTop = 20;
export const contentMarginLR = 20;

export const arrowIconLength = 10;

@WithRender
@Component(componentOpts)
class InfoWindowBorder extends Vue {
    @Prop() borderStyle!: any;

    get svgStyle() {
        const { width, height } = this.borderStyle;
        return {
            width,
            height
        };
    }

    get borderColor() {
        return this.borderStyle?.borderColor;
    }

    get isShow() {
        return this.borderStyle?.width && this.borderStyle?.height;
    }

    get maskFillColor() {
        return this.borderStyle?.maskFillColor;
    }

    get borderFillColor() {
        return this.borderStyle?.borderFillColor;
    }

    get borderStrokeColor() {
        return this.borderStyle?.borderStrokeColor;
    }

    get themeColor() {
        return this.borderStyle?.themeColor;
    }

    get backgroundColor() {
        return this.borderStyle.backgroundColor;
    }

    get rectBgPoints() {
        const { width, height } = this.borderStyle;
        const rectHeight = height - arrowHeight - arrowtopMargin;
        return `0 0 ${width} 0 ${width} ${rectHeight} 0 ${rectHeight}`;
    }

    get headerRectPoints() {
        const { width } = this.borderStyle;
        return `0 0 ${width} 0 ${width} ${headerHeight} 0 ${headerHeight}`;
    }

    get headerLineConfig() {
        const { width } = this.borderStyle;
        return {
            x1: 0,
            y1: headerLinePosY,
            x2: width,
            y2: headerLinePosY
        };
    }

    get headerBoldLineConfig() {
        const { width } = this.borderStyle;
        return {
            x1: headerBoldLineStartX,
            y1: headerLinePosY,
            x2: width - headerBoldLineMarginRight,
            y2: headerLinePosY
        };
    }

    get headerStartLineConfig() {
        return {
            x1: 0,
            y1: headerLinePosY,
            x2: headerStartLineLength,
            y2: headerLinePosY
        };
    }

    get contentRectPointsList() {
        const { width, height } = this.borderStyle;
        const rectPointsList = [];
        const rectHeight = (height - arrowHeight - arrowtopMargin - headerRectEndY - contentMarginTop) / contentRectNum;
        for (let i = 0; i < contentRectNum / 2; i++) {
            rectPointsList.push({
                x: contentMarginLR,
                y: contentMarginTop + headerRectEndY + i * rectHeight * 2,
                width: width - 2 * contentMarginLR,
                height: rectHeight
            });
        }
        return rectPointsList;
    }

    get leftBottomIconPoints() {
        const { height } = this.borderStyle;
        return `0 ${height - arrowHeight - arrowtopMargin - arrowIconLength} ${arrowIconLength} ${height - arrowHeight - arrowtopMargin} 0 ${height - arrowHeight - arrowtopMargin}`;
    }

    get rightBottomIconPoints() {
        const { width, height } = this.borderStyle;
        return `${width - arrowIconLength} ${height - arrowHeight - arrowtopMargin - arrowIconLength} ${width} ${height - arrowHeight - arrowtopMargin} ${width - arrowIconLength} ${height -
            arrowHeight -
            arrowtopMargin}`;
    }

    get rightBottomTransform() {
        const { width, height } = this.borderStyle;
        const halfIconLength = arrowIconLength / 2;
        return `translate(${width - halfIconLength}, ${height - arrowHeight - arrowtopMargin - halfIconLength}) scale(-1, 1) translate(-${width - halfIconLength}, -${height -
            arrowHeight -
            arrowtopMargin -
            halfIconLength})`;
    }

    get arrowPosition() {
        const { width, height } = this.borderStyle;
        return `translate(${(width - arrowWidth) / 2}, ${height - arrowHeight})`;
    }

    getHeaderRectPoint(offsetX: number, rectWidth: number) {
        const { width } = this.borderStyle;
        return `${width - offsetX} ${headerRectStartY} ${width - offsetX + rectWidth} ${headerRectStartY} ${width - offsetX + rectWidth} ${headerRectEndY} ${width - offsetX} ${headerRectEndY}`;
    }
}

export default InfoWindowBorder;
