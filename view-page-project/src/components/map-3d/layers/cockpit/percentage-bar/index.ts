import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
export class PercentageBar extends Vue {
    @Prop({ default: "" }) titleText!: string;
    @Prop({ default: 0 }) cur!: number | undefined;
    @Prop({ default: 100 }) total!: number | undefined;
    @Prop({ default: "" }) iconName!: string;

    get barState() {
        let [percent, integerPart, decimalPart] = [0, 0, 0];
        if (this.isAllNumber) {
            percent = 10 * (this.$props.cur / this.$props.total);
            integerPart = Math.trunc(percent);
            decimalPart = percent - integerPart;
        }

        return Array.from({ length: 10 }, (ele, idx) => {
            if (!this.isAllNumber) {
                return 0;
            }
            if (idx < integerPart) {
                return 1;
            }
            if (idx === integerPart) {
                return decimalPart < 0.3 ? 0 : decimalPart > 0.7 ? 1 : 0.5;
            }
            return 0;
        });
    }

    get isAllNumber() {
        return typeof this.$props.cur === "number" && typeof this.$props.total === "number";
    }

    get iconUrl() {
        return require(`./assets/images/${this.$props.iconName}`);
    }

    get percentage() {
        if (!this.isAllNumber) {
            return "--";
        }
        const percent = (this.$props.cur / this.$props.total) * 100;
        return Math.trunc(Math.max(0, Math.min(100, percent)));
    }

    get curVal() {
        return this.isAllNumber ? Math.min(this.$props.cur, this.$props.total).toFixed(1) : "-";
    }
    get totalVal() {
        return this.isAllNumber ? this.$props.total.toFixed(1) : "-";
    }

    mounted() {}
}
