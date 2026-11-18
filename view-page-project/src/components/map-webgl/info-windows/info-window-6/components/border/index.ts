import { Vue, Component, Prop } from "vue-property-decorator";
import { hexToRgbA } from "@/common/utils/function";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

const svgScreen = {
    w: 282,
    h: 182
};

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

    get colorMatrix() {
        if (!this.themeColor) return "";
        const words = (str: string, pattern: RegExp) => str.match(pattern)?.filter(Boolean) || [];
        const parseValue = (val: number) => Math.round((val / 255) * 10000) / 10000;
        const parseValueArr = (arr: string[]) => {
            let rgba: number[] = [];
            arr?.forEach((val: string, idx: number) => {
                const isLastIdx = idx === arr.length - 1;
                rgba[idx] = isLastIdx ? +val : parseValue(+val);
            });
            return rgba;
        };
        const color = hexToRgbA(this.themeColor);
        const rgbaArr = words(color, /\d+\.?\d*/g);
        const parseRgbaArr = parseValueArr(rgbaArr);
        const { r, g, b, a } = { r: parseRgbaArr[0], g: parseRgbaArr[1], b: parseRgbaArr[2], a: parseRgbaArr[3] };
        return `
        ${r} 0 0 0 ${r}
        0 ${g} 0 0 ${g}
        0 0 ${b} 0 ${b}
        0 0 0 ${a} 0
        `;
    }

    get backgroundColor() {
        return this.borderStyle.backgroundColor;
    }

    get innerBorderPath() {
        const { width, height } = this.borderStyle;
        if (!width || !height) return "";
        const x = 0;
        const y = 0;
        const w = width - 10;
        const h = height - 8 - 8 - 2;
        const s = 8;
        const hw = w / 2;

        return `${x} ${y + s} ${x + s} ${y} ${x + w - s} ${y} ${x + w} ${y + s} ${x + w} ${y + h - s} ${x + w - s} ${y + h} ${x + hw + s} ${y + h} ${x + hw} ${y + h + s} ${x + hw - s} ${y + h}
        ${x + s} ${y + h} ${x} ${y + h - s}`;
    }

    get borderPath() {
        const { width, height } = this.borderStyle;
        if (!width || !height) return "";
        const x = 0;
        const y = 0;
        const w = width - 2;
        const h = height - 8 - 2;
        const s = 8;
        const hw = w / 2;
        return `M ${x} ${y + s} L ${x + s} ${y} L ${x + w - s} ${y} L ${x + w} ${y + s} L ${x + w} ${y + h - s} L ${x + w - s} ${y + h}
        L ${x + hw + s} ${y + h} L ${x + hw} ${y + h + s} L ${x + hw - s} ${y + h}
        L ${x + s} ${y + h} L ${x} ${y + h - s} Z  `;
    }

    get maskPath() {
        const { width, height } = this.borderStyle;
        if (!width || !height) return "";
        const x = 6;
        const y = 6;
        const w = width - 2 * x;
        const h = height - 2 * y;
        return `M ${x} ${y} L ${w} ${y} L ${w} ${h - y} L ${x} ${h - y} Z`;
    }

    get leftRectTransform() {
        const { width, height } = this.borderStyle;
        if (!width || !height) return "";
        const y = height - svgScreen.h - 2;
        return `translate(0, ${y})`;
    }

    get rightRectTransform() {
        const { width, height } = this.borderStyle;
        if (!width || !height) return "";
        const x = 258 + (width - svgScreen.w) / 2;
        const y = 163 + height - svgScreen.h - 2;
        return `translate(${x}, ${y}) scale(-1, 1) translate(${-x}, -163)`;
    }
}

export default InfoWindowBorder;
