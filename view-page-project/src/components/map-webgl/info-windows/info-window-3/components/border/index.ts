import { Vue, Component, Prop } from "vue-property-decorator";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class InfoWindow1Border extends Vue {
    @Prop()
    borderStyle!: { width: number; height: number; color: string; backgroundColor: string; titleHeight: number };
    @Prop() themeStyle!: any;

    flag = true;

    get svgStyle() {
        const { width, height } = this.borderStyle;
        const viewBox = `0 0 ${width} ${height}`;
        return {
            width,
            height,
            viewBox
        };
    }

    get strokeAttr() {
        return {
            stroke: "#2F98F7",
            "stroke-width": "1"
        };
    }

    get svgConfig() {
        const { width, height } = this.borderStyle;
        const s = 5;
        if (!width || !height) {
            return {
                x: 0,
                y: 0,
                w: 0,
                h: 0
            };
        }
        return {
            x: s,
            y: s,
            w: width - s,
            h: height - s
        };
    }

    get leftTriangle() {
        const { x, y } = this.svgConfig;
        return `M ${x} ${y} L ${x + 8} ${y} L ${x} ${y + 8} Z`;
    }

    get rightTriangle() {
        const { w, h } = this.svgConfig;
        return `M ${w} ${h - 10} L ${w - 10} ${h} L ${w - 5} ${h} L ${w} ${h - 5} L ${w} ${h - 10} Z`;
    }

    get path() {
        let { x, y, w, h } = this.svgConfig;
        x = x + 1;
        y = y + 1;
        return `${x + 5} ${y + 5} ${w - 5} ${y + 5} ${w - 5} ${h - 5} ${x + 5} ${h - 5} `;
    }

    get path1() {
        let { x, y, w } = this.svgConfig;
        x = x + 1;
        y = y + 1;
        return `${x} ${y + 50} ${x} ${y + 8} ${x + 8} ${y} ${w - 8} ${y} ${w} ${y + 8} ${w} ${y + 50}`;
    }

    get path2() {
        let { x, w, h } = this.svgConfig;
        x = x + 1;
        return `${x} ${h - 50} ${x} ${h} ${w - 13} ${h} ${w} ${h - 13} ${w} ${h - 50}`;
    }

    get path3() {
        let { y, w } = this.svgConfig;
        const o = 1;
        return `${w - 8} ${y + 3 + o} ${w - 3 - o} ${y + 8} ${w - 3 - o} ${y + 30 + o} ${w - 27 - o} ${y + 30 + o} ${w - 51 - o} ${y + 6 + o} ${w - 51 - o} ${y + 3 + o}`;
    }

    get line1() {
        let { x, y } = this.svgConfig;
        x = x + 1;
        y = y + 1;
        return {
            x1: x,
            y1: `${y + 54}`,
            x2: x,
            y2: `${y + 58}`
        };
    }

    get line2() {
        let { y, w } = this.svgConfig;
        y = y + 1;
        return {
            x1: w,
            y1: `${y + 54}`,
            x2: w,
            y2: `${y + 58}`
        };
    }

    get line3() {
        let { x, h } = this.svgConfig;
        x = x + 1;
        return {
            x1: x,
            y1: `${h - 54}`,
            x2: x,
            y2: `${h - 58}`
        };
    }

    get line4() {
        let { w, h } = this.svgConfig;
        return {
            x1: w,
            y1: `${h - 54}`,
            x2: w,
            y2: `${h - 58}`
        };
    }

    get line5() {
        let { x, y, h } = this.svgConfig;
        x = x + 1;
        y = y + 1;
        return {
            x1: x,
            y1: `${y + 62}`,
            x2: x,
            y2: `${h - 62}`,
            ...this.strokeAttr
        };
    }

    get line6() {
        let { y, w, h } = this.svgConfig;
        y = y + 1;
        return {
            x1: w,
            y1: `${y + 62}`,
            x2: w,
            y2: `${h - 62}`,
            ...this.strokeAttr
        };
    }

    get rect1() {
        let { x, y } = this.svgConfig;
        return {
            x: `${x + 20}`,
            y: `${y + 42}`
        };
    }

    get rect2() {
        let { y, w } = this.svgConfig;
        return {
            x: `${w - 30}`,
            y: `${y + 42}`
        };
    }

    get rect3() {
        let { y, w } = this.svgConfig;
        return {
            x: `${w - 38}`,
            y: `${y + 42}`
        };
    }
}

export default InfoWindow1Border;
