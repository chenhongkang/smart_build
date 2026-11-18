import { Vue, Component, Prop } from "vue-property-decorator";
import "./index.scss";

class Decorate {
    constructor() {
        this.d = this.setDecorate();
    }

    d: { x: number; y: number }[][] = [];

    getDecorate = (count: number = 4) => {
        let num = count > 4 ? 4 : count ?? 4;
        this.d = this.d.slice(-num);
    };

    getDecoratePath = (x: number, y: number, symbol: 1 | -1 = 1) => {
        let path = "";
        this.d.forEach(item => {
            path += "M";
            item.forEach((g, i) => {
                path += `${x + g.x * symbol} ${y + g.y}`;
                path += i !== item.length - 1 ? "L" : "Z";
            });
            x = x + 5 * symbol + item[1].x * symbol;
        });
        return path;
    };

    private setDecorate = () => {
        let init = [
            { x: 0, y: 0 },
            { x: 7.5, y: 0 },
            { x: 14, y: 5 },
            { x: 6.5, y: 5 }
        ];
        let arr = [[...init]];
        for (let i = 0; i < 3; i++) {
            init = init.map((g, idx) => {
                return {
                    x: this.setX(g.x, idx),
                    y: this.setY(g.y, idx)
                };
            });
            arr.push(init);
        }
        return arr;
    };

    private setX = (val: number, idx: number) => {
        let newVal = val;
        if (idx === 2) {
            newVal -= 1;
        } else if (idx === 1 || idx === 3) {
            newVal -= 0.5;
        }
        return newVal;
    };
    private setY = (val: number, idx: number) => {
        let newVal = val;
        if (idx === 0 || idx === 1) {
            newVal += 1;
        }
        return newVal;
    };
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class InfoWindow4Border extends Vue {
    @Prop()
    borderStyle!: { width: number; height: number; color: string; backgroundColor?: string; titleHeight: number };
    @Prop()
    titleBgSize!: { width: number; height: number };

    @Prop() themeStyle!: any;

    get svgStyle() {
        const { width, height } = this.borderStyle;
        return {
            width,
            height
        };
    }

    get themeColor() {
        return this.borderStyle.color;
    }

    get backgroundColor() {
        return this.borderStyle.backgroundColor;
    }

    get bgPath() {
        const { width, height } = this.borderStyle;
        if (!width || !height) return "";
        const x = 2;
        const y = 2;
        const w = width - x;
        const h = height - y;

        const hw = w / 2;
        const t = 8;

        const s = 14;
        const p = 140;
        return `M ${x + s} ${y} L ${x + p} ${y} L ${x + p + s + 5} ${y + s} L ${w - s} ${y + s} L ${w} ${y + 2 * s}
                L ${w} ${h - s - t} L ${w - s} ${h - t}
                L ${hw + t} ${h - t} L ${hw} ${h} L ${hw - t} ${h - t}
                L ${x + s} ${h - t} L ${x} ${h - s - t} L ${x} ${y + s}Z`;
    }

    get borderPath() {
        const { width, height } = this.borderStyle;
        if (!width || !height) return "";
        const x = 2;
        const y = 2;
        const w = width - x;
        const h = height - y;

        const hw = w / 2;
        const t = 8;

        const s = 14;
        const p = 140;

        const o = 5;
        return `M ${x + s + o - 3} ${y + o} L ${x + p - 3} ${y + o} L ${x + p - 3 + s + 5} ${y + s + o} L ${w - s - o + 3} ${y + s + o} L ${w - o} ${y + 2 * s + o - 3}
                L ${w - o} ${h - o - s - t + 3} L ${w - o - s + 3} ${h - o - t}
                L ${hw + t} ${h - o - t} L ${hw} ${h - o} L ${hw - t} ${h - o - t}
                L ${x + o + s - 3} ${h - o - t} L ${x + o} ${h - o - s - t + 3} L ${x + o} ${y + s + o - 3}Z`;
    }

    get decorate1() {
        const { width, height } = this.borderStyle;
        if (!width || !height) return "";
        const x = 2;
        const y = 2;
        const s = 14;
        const p = 140;
        const o = 5;
        let x1 = x + p + s + o - 3;
        const y1 = y + o;
        let d = new Decorate();
        d.getDecorate();
        return d.getDecoratePath(x1, y1);
    }

    get decorate2() {
        const { width, height } = this.borderStyle;
        if (!width || !height) return "";
        const x = 2;
        const y = 2;
        const h = height - y;
        const s = 14;
        const o = 5;
        const t = 8;
        const x1 = x + o + s - 3;
        const y1 = h - o - s - t - 3;
        let d = new Decorate();
        d.getDecorate(3);
        return d.getDecoratePath(x1, y1);
    }

    get decorate3() {
        const { width, height } = this.borderStyle;
        if (!width || !height) return "";
        const x = 2;
        const y = 2;
        const w = width - x;
        const h = height - y;
        const s = 14;
        const o = 5;
        const t = 8;

        const x1 = w - o - s + 3;
        const y1 = h - o - s - t - 3;

        let d = new Decorate();
        d.getDecorate(3);
        return d.getDecoratePath(x1, y1, -1);
    }
}

export default InfoWindow4Border;
