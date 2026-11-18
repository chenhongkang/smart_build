import UpdateMultiSelectionStatus from "@/components/map-3d/layer-menu/common/mixins/updateMultiSelectionStatus";
import { Component, Mixins } from "vue-property-decorator";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class MultipleSelectionBg extends Mixins(UpdateMultiSelectionStatus) {
    borderColor = "#FFFFFF";
    shadowColor = "#072B48";
    backgroundColor = "#F0F3F8";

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
        const r = 8;
        return `
            M ${x} ${y} L ${w - r} ${y}
            Q ${w} ${y} ${w} ${y + r} L ${w} ${y + 10} L ${w + 8} ${y + 16} L ${w} ${y + 22} L ${w} ${h - r}
            Q ${w} ${h} ${w - r} ${h} L ${x} ${h} L ${x} ${y}
        `;
    }
}
