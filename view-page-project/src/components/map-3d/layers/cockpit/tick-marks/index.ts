import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
export class TickMarks extends Vue {
    @Prop({ default: "" }) arrowDirection!: "left" | "right";
    @Prop({ default: "" }) title!: string;
    @Prop({ default: "" }) tickVal!: number; // 每一个刻度代表的值
    @Prop({ default: "" }) curVal!: number; // 当前值
    @Prop({ default: "M" }) unitType!: "M" | "KM";

    screenTickStep: number = 36;
    basicTickNum: number = 6;
    extraDivCount: number = 7; // 上方额外div创建数量（5个最少）

    tickArr: any[] = Array.from({ length: 7 }, (ele, idx) => {
        let val = idx * this.$props.tickVal;
        if (this.$props.unitType === "KM") {
            val /= 1000;
        }
        return {
            id: idx, // 对应到curTickCount
            val
        };
    });

    @Watch("curVal")
    onUnitTypeChange(nv: number) {
        const lastEle = this.tickArr[this.tickArr.length - 1];
        const { id, val } = lastEle;

        const finalTickCOunt = Math.ceil(this.curTickCount) + this.extraDivCount;
        // 如果当前curTickCount加上10，大于最后一个元素的id（tickCount），则认为需要补充数组
        if (finalTickCOunt > id) {
            const unitType = this.$props.unitType;
            for (let newID = id + 1; newID < finalTickCOunt; newID++) {
                let val = newID * this.$props.tickVal;
                if (unitType === "KM") {
                    val /= 1000;
                }
                this.tickArr.push({
                    id: newID,
                    val
                });
            }
        }
    }

    get arrowRotateDeg() {
        if (this.$props.arrowDirection === "left") {
            return "-90deg";
        } else {
            return "90deg";
        }
    }

    get sideViewStyle() {
        if (this.$props.arrowDirection === "left") {
            return {
                left: "96px",
                justifyContent: "flex-start",
                flexDirection: "row"
            };
        } else {
            return {
                right: "96px",
                justifyContent: "flex-end",
                flexDirection: "row-reverse"
            };
        }
    }

    get curTickCount() {
        return Math.max(0, this.$props.curVal / this.$props.tickVal);
    }

    get bottom() {
        return (this.basicTickNum - this.curTickCount) * this.screenTickStep;
    }

    mounted() {}
}
