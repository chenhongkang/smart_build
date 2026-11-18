import { Vue, Component, Prop, Emit } from "vue-property-decorator";
import { getRgbaPointOne } from "@/common/utils/function";
import "./index.scss";

interface Dropdown {
    strokeColor: string;
    startColor: string;
    endColor: string;
    width: number;
    height: number;
    fontSize: number;
    color: string;
    regionSelectBgColor: string;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class PartsPanelSelect extends Vue {
    @Prop({
        default: () => ({
            strokeColor: `#33E2FF`,
            startColor: `#00CBFF`,
            endColor: `#00F0FF`,
            width: 146,
            height: 184,
            fontSize: 14,
            color: "#fff"
        })
    })
    dropdown!: Dropdown;

    @Prop({ default: "name" }) labelName!: string;
    @Prop({ default: "key" }) labelValue!: string;
    @Prop({ default: "请选择" }) placeholder!: string;
    @Prop({ default: false }) disabled!: boolean;
    @Prop({ default: true }) show!: boolean;
    @Prop({ default: -1 }) limitRegionType!: number;
    @Prop({ default: 0 }) regionType!: number;

    @Prop({ default: () => [] }) selectOptions!: any[];

    @Emit()
    selectChange(option: any) {
        return option;
    }

    @Emit()
    clear() {
        //
    }

    currentValue: string = "";
    public currentKey: string = "";

    isOpen: boolean = false;

    get isPlaceholder() {
        return this.currentValue ? false : true;
    }

    isDelete: boolean = false;

    get dropdownStrokeColor() {
        return this.dropdown?.strokeColor;
    }

    get dropdownStartColor() {
        return this.dropdown?.startColor;
    }

    get dropdownEndColor() {
        return this.dropdown?.endColor;
    }

    get fontSize() {
        return this.dropdown.fontSize + "px";
    }

    get lineHeight() {
        return this.dropdown.fontSize * 2.5 + "px";
    }

    get color() {
        return this.dropdown.color;
    }

    get regionDisabled() {
        if (this.regionType <= this.limitRegionType) {
            return true;
        }
        return this.disabled;
    }

    get theme() {
        return {
            "--placeholder-color": getRgbaPointOne(this.color, 0.4),
            "--theme-color": this.dropdownStrokeColor,
            "--font-color": this.color,
            "--region-hover-color": this.dropdown.regionSelectBgColor
        };
    }

    get path() {
        let { width, height } = this.dropdown;
        width = Math.round(width);
        const t1 = Math.round((width / 3) * 2 - 20);
        return `M4,12.4184763 L${t1}.239211,12.4184763 C${t1 + 1}.4143113,12.4184763 ${t1 + 2}.5299687,11.9017635 ${t1 + 3}.2899789,11.0055239 L${t1 + 9}.5207382,3.65792041 C${t1 +
            10}.9495251,1.97302784 ${t1 + 13}.4736611,1.76541323 ${t1 + 15}.1585537,3.19420018 C${t1 + 15}.3422462,3.34997125 ${t1 + 15}.5114945,3.52201466 ${t1 + 15}.6642361,3.70823384 L${t1 +
            21}.608387,10.9552105 C${t1 + 22}.368151,11.8814986 ${t1 + 23}.503097,12.4184763 ${t1 + 24}.701117,12.4184763 L${width - 4},12.4184763 C${width -
            2}.209139,12.4184763 ${width},14.2093373 ${width},16.4184763 L${width},${height - 4}.418476 C${width},${height - 2}.627615 ${width - 2}.209139,${height}.418476 ${width -
            4},${height}.418476 L4,${height}.418476 C1.790861,${height}.418476 1.59674182e-14,${height - 2}.627615 0,${height -
            4}.418476 L0,16.4184763 C2.01575622e-14,14.2093373 1.790861,12.4184763 4,12.4184763 Z`;
    }

    change(item: any, emit = true) {
        this.currentValue = item[this.labelName];
        this.currentKey = item[this.labelValue];
        this.isOpen = false;
        if (emit) {
            this.selectChange(item);
        }
    }

    inputMousemove() {
        if (this.currentValue) this.isDelete = true;
    }

    clearValue() {
        if (this.isDelete) {
            this.clear();
            this.currentValue = "";
            this.isDelete = false;
        } else {
            this.isOpen = !this.isOpen;
        }
    }

    clearMethod() {
        this.currentValue = "";
    }

    regionClick() {
        if (!this.regionDisabled) {
            this.isOpen = !this.isOpen;
        }
    }
}
