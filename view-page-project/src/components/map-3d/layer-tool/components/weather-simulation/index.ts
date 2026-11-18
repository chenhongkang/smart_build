import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
export class WeatherSimulation extends Vue {
    @Prop({})
    emap!: any;

    @Prop({})
    state: boolean = false;

    avtiveType: string = "";

    close() {
        this.avtiveType = "";
        this.$emit("closeWeatherSimulation");
        this.emap.changeWeather({ type: "close" }); // 传递没有的类型就会清除效果
    }
    changeState(type: string) {
        this.avtiveType = type;
        this.emap.changeWeather({ type });
    }

    get type() {
        return this.avtiveType;
    }

    @Watch("state", { immediate: true })
    onStateChange(nv: boolean) {
        this.avtiveType = nv ? "sunny" : "";
    }
}
