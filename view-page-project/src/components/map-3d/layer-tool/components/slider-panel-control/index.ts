import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export class SliderPanelControl extends Vue {
    @Prop({})
    emap!: any;
    @Prop({})
    sliderFn!: any;
    @Prop({})
    slideArgFn!: any;
    @Prop({})
    sliderMin!: number;
    @Prop({})
    sliderMax!: number;
    @Prop({})
    sliderSuffix!: string;
    @Prop({})
    slideCloseFn!: any;
    @Prop({})
    sliceCloseArg!: any;
    @Prop({})
    panelTitle: string = "";
    @Prop({})
    isVertical: boolean = false;
    @Prop({})
    sliderStep: number = 1;

    inputValue: number = 0;

    callMap(v: number) {
        const argsArr = this.slideArgFn(v);
        if (!argsArr) return;
        this.sliderFn.call(this.emap, ...argsArr);
    }

    onSliderChange(v: number) {
        // 调用地图接口，本接口为晶石，如果是webgl，还需要再添加其它判断逻辑，或者统一接口
        // if (typeof this.emap?.SetTerrainAlpha === "function") {
        //     this.emap.SetTerrainAlpha(v / 100, 0.8);
        // }
        // this.sliderFn?.(...this.slideArgs);
        if (typeof this.sliderFn !== "function" || typeof this.slideArgFn !== "function") return;
        this.callMap(v);
    }
    onInputChange(v: number) {
        if (v === null) {
            this.inputValue = 0;
        }
        if (typeof this.sliderFn !== "function" || typeof this.slideArgFn !== "function") return;
        this.callMap(v);
    }

    closePanel() {
        this.$emit("closeSliderPanel");
        this.slideCloseFn?.call?.(this.emap, ...this.sliceCloseArg);
    }
}
