import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import WInfoWindowConfig from "../info-window-config";
import { updateConfig } from "@/common/utils/function";
import { config } from "./config";
import { InfoConf } from "@/components/map-3d/info-windows/info-window-1/utils/interface";
import { cloneDeep, isEqual, find, findIndex } from "lodash-es";
import "./index.scss";

interface InfoWindowStyleData {
    name: string;
    displayName: string;
    value: {
        component?: any;
        componentName?: string;
        style?: any;
        fields?: any;
        layOutConfig?: any;
        gisRender?: boolean;
    };
    type: "w-info-window-style";
    config?: {
        component?: any;
        componentName?: string;
        style?: any;
    };
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { WInfoWindowConfig }
};

@WithRender
@Component(componentOpts)
export default class WInfoWindowStyle extends Vue {
    @Prop() mapBase!: any;
    @Prop() moduleInfo!: any;
    @Prop() getResponse!: Function;
    @Prop() getCurInteraction!: Function;
    @Prop() infoWindowName!: string;
    @Prop() pageType!: any;
    @Prop() pageProjectInfo!: any;
    @Prop() layers!: Array<any>;
    @Prop() modules!: Array<any>;
    @Prop() groupId!: any;
    @Prop({ default: () => new Object() })
    info!: InfoWindowStyleData;

    cloneData!: InfoWindowStyleData;
    visible: boolean = false;
    config: any = cloneDeep(config);
    scaleInfo = { name: "scale", displayName: "缩放", value: 100, config: { min: 50, max: 100, step: 5 } };

    get componentName() {
        return this.info?.value?.componentName || this.info?.config?.componentName;
    }

    style() {
        return this.cloneData?.value?.style || this.cloneData?.config?.style;
    }

    get gisRender() {
        return Boolean(this.info?.value?.gisRender);
    }

    get defaultLayOutConfig() {
        return this.info?.value?.layOutConfig || {};
    }

    get scale() {
        return { zoom: 0.5, transform: `scale(${(this.scaleInfo.value / 100).toFixed(1)})`, "transform-origin": "center center", "pointer-events": "none" };
    }

    getInfoWindowCmp(name: string): any {
        return Vue.component(name);
    }

    @Watch("info", { deep: true, immediate: true })
    onInfo(nv: InfoWindowStyleData) {
        if (!nv || isEqual(nv, this.cloneData)) return;
        this.cloneData = cloneDeep(nv);
        //初始化table值
        updateConfig(this.config, { one: "wrapper", two: "inforwindowTable", value: nv.value.fields });
    }

    onCmpChange(para: any, name: string, configName: string) {
        let configCur = cloneDeep(this.config);
        let value: any = find(configCur, ["name", configName])?.value;
        let curIndex: any = findIndex(value, ["name", name]);
        let cur: any = find(value, ["name", name]);
        if (isEqual(para, cur)) return;
        value[curIndex] = para;
        this.config = cloneDeep(configCur);
        this.$set(this.cloneData, "value", cloneDeep({ ...this.cloneData.value, fields: para.value }));
        this.$emit("change", this.cloneData);
    }

    onSelectStyle(info: { componentName: string; style: InfoConf; layOutConfig: any }) {
        const dataList = this.getInfoWindowCmp(info.componentName)?.initInfoData(info.style, this.cloneData.value?.fields);
        updateConfig(this.config, { one: "wrapper", two: "inforwindowTable", value: dataList });
        const configCur: any = {};
        configCur[info.componentName] = cloneDeep(info.layOutConfig);
        this.$set(this.cloneData, "value", cloneDeep({ ...this.cloneData.value, ...info, fields: dataList, layOutConfig: { ...configCur } }));
        if (!isEqual(this.cloneData, this.info)) this.$emit("change", this.cloneData);
    }

    onScaleChange(para: any) {
        this.scaleInfo = cloneDeep(para);
    }

    onGisRender(state: boolean) {
        this.$set(this.cloneData, "value", cloneDeep({ ...this.cloneData.value, gisRender: state }));
    }
}
