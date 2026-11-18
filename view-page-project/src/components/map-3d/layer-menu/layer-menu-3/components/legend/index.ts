import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class Legend extends Vue {
    @Prop({ type: Array, default: () => [] }) legendData!: [];

    showFlag: boolean = false;
    currentData: any = {};

    @Watch("legendData", { immediate: true, deep: true })
    onLegendDataChange(nv: any) {
        if (!nv || (nv && nv.length === 0) || (nv[0] && nv[0].data && nv[0].data.length == 0)) {
            this.showFlag = false;
        } else {
            this.showFlag = true;
            this.currentData = nv[0];
        }
    }
}
