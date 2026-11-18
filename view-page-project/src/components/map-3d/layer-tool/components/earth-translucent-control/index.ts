import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export class EarthTranslucentControl extends Vue {
    @Prop({})
    emap!: any;
    @Prop({ default: "" })
    styleType!: string;
    @Prop({})
    customeStyle!: any; // 用户自定义样式，预留用

    panelTitle: string = "地形不透明度";

    inputValue: number = 100;

    @Watch("styleType", { immediate: true })
    onStyleTypeChange(nv: string) {
        // if (nv === "custome") {
        //     // 如果是用户自定义样式，则需要遍历每一个属性名，动态生成新的class并进行赋值
        //     // 暂时没有这方面的需求，预留
        // }
    }

    onSliderChange(v: number) {
        // 调用地图接口，本接口为晶石，如果是webgl，还需要再添加其它判断逻辑，或者统一接口
        if (typeof this.emap?.SetTerrainAlpha === "function") {
            this.emap.SetTerrainAlpha(v / 100, 0.8);
        }
    }
    onInputChange(v: number) {
        if (v === null) {
            this.inputValue = 0;
        }
        // 调用地图接口，本接口为晶石，如果是webgl，还需要再添加其它判断逻辑，或者统一接口

        if (typeof this.emap?.SetTerrainAlpha === "function") {
            this.emap.SetTerrainAlpha(v / 100, 0.8);
        }
    }

    closePanel() {
        this.$emit("closeTranslucentPanel");
    }
}
