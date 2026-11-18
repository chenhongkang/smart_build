import { Vue, Component, Prop, Watch } from "vue-property-decorator";
export type Position = { top: string; left: string };

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export class ToolBG extends Vue {
    @Prop() toolCount!: number;
    @Prop({ default: "rgba(0,58,96,0.8)" }) fillStyle!: string;

    canvas!: HTMLCanvasElement;
    ctx!: CanvasRenderingContext2D;

    canvasWidth = 0;
    canvasHeight = 0;

    @Watch("toolCount", { immediate: true })
    onToolCountChange() {
        this.$nextTick(() => {
            this.initSize();
            this.$nextTick(() => {
                this.initCanvas();
                this.drawCanvas();
            });
        });
    }

    initSize() {
        const isQuadrant = this.toolCount < 5;
        const width = this.$parent?.$el?.clientWidth || 0;
        const height = this.$parent?.$el?.clientHeight || 0;
        this.canvasWidth = Math.min(width, height);
        this.canvasHeight = isQuadrant ? this.canvasWidth : 2 * this.canvasWidth;
    }

    getCanvasScale() {
        const ratio = "devicePixelRatio";
        if (!(ratio in window)) return 1;
        return window[ratio] > 1 ? window[ratio] : 1;
    }

    createCanvas(width: number, height: number, scaleFactor: number) {
        const canvas = <HTMLCanvasElement>this.$refs.canvas;
        canvas.width = width * scaleFactor;
        canvas.height = height * scaleFactor;
        canvas.style.width = width + "px";
        canvas.style.height = height + "px";
        (<CanvasRenderingContext2D>canvas.getContext("2d")).scale(scaleFactor, scaleFactor);
        return canvas;
    }

    initCanvas() {
        const scaleFactor = this.getCanvasScale();
        this.canvas = this.createCanvas(this.canvasWidth, this.canvasHeight, scaleFactor);
        this.ctx = <CanvasRenderingContext2D>this.canvas.getContext("2d");
    }

    drawCanvas() {
        if (!this.canvasWidth) {
            console.warn("未获取到宽高，无法绘制地图工具栏！");
            return;
        }
        const isQuadrant = this.toolCount < 5;
        const w = this.canvasWidth - 10;
        const h = w;

        const s = (2 / 7) * w;

        const r1 = h - s;
        const r2 = h - 2 * s;
        const r3 = s / 2;
        const r4 = r1 - r3;

        const x = w - s;
        const y = h - s;

        const x1 = x;
        const y1 = r3;

        const x2 = r3;
        const y2 = y;

        const x3 = x;
        const y3 = 3 * r3 + 2 * r2;

        const x4 = isQuadrant ? x2 : x3;
        const y4 = isQuadrant ? y2 : y3;

        const a1 = 0;
        const a2 = (Math.PI * 3) / 2;
        const a3 = Math.PI;
        const a4 = Math.PI / 2;

        const a5 = isQuadrant ? a1 : a2;
        const a6 = isQuadrant ? a3 : a4;

        // 变量表示的含义参考descript.png
        this.ctx.beginPath();
        this.ctx.arc(x, y, r1, a2, a6, true);
        this.ctx.arc(x4, y4, r3, a6, a5, true);
        this.ctx.arc(x, y, r2, a6, a2, false);
        this.ctx.arc(x1, y1, r3, a4, a2, true);

        // this.ctx.lineWidth = 0.8;
        // this.ctx.strokeStyle = this.strokeStyle;
        // this.ctx.stroke();
        this.ctx.fillStyle = this.fillStyle;
        this.ctx.fill();

        // 计算按钮位置及图标位置
        this.getBtnPosition(x, y);
        this.getToolStartPosition(x, y);
        this.getToolPosition(x, y, r4, [a6, a2]);
    }

    getBtnPosition(x: number, y: number) {
        const width = (<HTMLDivElement>this.$parent?.$refs.btn)?.clientWidth;
        const height = (<HTMLDivElement>this.$parent?.$refs.btn)?.clientHeight;
        const position = {
            top: y - height / 2 + "px",
            left: x - width / 2 + "px"
        };
        this.$emit("get-btn-position", position);
    }

    getToolStartPosition(x: number, y: number) {
        const width = (<any>this.$parent?.$refs.icon)[0]?.clientWidth;
        const height = (<any>this.$parent?.$refs.icon)[0]?.clientHeight;
        const position = [];
        for (let index = 0; index < this.toolCount; index++) {
            position[index] = {
                top: y - height / 2 + "px",
                left: x - width / 2 + "px"
            };
        }
        this.$emit("get-tool-start-position", position);
    }

    getToolPosition(x: number, y: number, r: number, ranges: Array<number>) {
        const width = (<any>this.$parent?.$refs.icon)[0]?.clientWidth;
        const height = (<any>this.$parent?.$refs.icon)[0]?.clientHeight;
        const sitaList = this.getSitaList(ranges);
        const equation = this.parametricEquation(x, y, r);

        const position: Position[] = [];
        sitaList.forEach((sita: number) => {
            const p = equation(sita);
            position.push({
                top: p.y - height / 2 + "px",
                left: p.x - width / 2 + "px"
            });
        });
        this.$emit("get-tool-end-position", position);
    }

    getSitaList(ranges: Array<number>) {
        const count = this.toolCount;

        const maxAngel = ranges[1];
        const minAngel = ranges[0];
        const diffAngel = maxAngel - minAngel;
        const perAngel = diffAngel / (count - 1);

        let arr = [];
        arr[0] = maxAngel;
        arr[count - 1] = minAngel;

        for (let i = 0; i < count; i++) {
            if (i !== 0 && i !== count - 1) {
                arr[i] = maxAngel - perAngel * i;
            }
        }
        return arr;
    }

    parametricEquation(a: number, b: number, r: number) {
        return (sita: number) => {
            const x = a + r * Math.cos(sita);
            const y = b + r * Math.sin(sita);
            return { x, y };
        };
    }
}
