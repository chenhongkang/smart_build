import UpdateMultiSelectionStatus from "@/components/map-3d/layer-menu/common/mixins/updateMultiSelectionStatus";
import { Component, Mixins } from "vue-property-decorator";
import { hexToRgbA } from "@/common/utils/function";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class MultipleSelectionBg extends Mixins(UpdateMultiSelectionStatus) {
    borderColor = "#0095A2";
    shadowColor = "#00edff";
    backgroundColor = "rgba(255,255,255,0.8)";

    get colorMatrix() {
        const value = this.shadowColor;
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
        const color = hexToRgbA(value);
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

    get strokeAttr() {
        return {
            stroke: this.borderColor,
            "stroke-width": "1",
            "stroke-linecap": "round"
        };
    }

    get borderPath() {
        const { width, height } = this.svgStyle;
        if (!width || !height) return "";
        const x = 2;
        const y = 2;
        const w = width - 8;
        const h = height - 4;
        const r = 6;
        return `
            M ${x} ${y} L ${w - r} ${y}
            Q ${w} ${y} ${w} ${y + r} L ${w} ${y + 10} L ${w + 8} ${y + 16} L ${w} ${y + 22} L ${w} ${h - r}
            Q ${w} ${h} ${w - r} ${h} L ${x} ${h} L ${x} ${y}
        `;
    }
}
