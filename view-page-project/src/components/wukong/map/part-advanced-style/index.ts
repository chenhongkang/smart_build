import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { reduceConfig } from "@/common/utils/function";
import WPartAdvancedConfig from "./components/part-advanced-config";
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
        mapId?: any;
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
    components: { WPartAdvancedConfig }
};

@WithRender
@Component(componentOpts)
export default class WPartAdvancedStyle extends Vue {
    @Prop() moduleInfo!: any;
    @Prop() getResponse!: Function;
    @Prop() getCurInteraction!: Function;
    @Prop() infoWindowName!: string;
    @Prop() pageType!: any;
    @Prop() layers!: Array<any>;
    @Prop() modules!: Array<any>;
    @Prop() groupId!: any;
    @Prop({ default: () => new Object() })
    info!: InfoWindowStyleData;

    cloneData!: InfoWindowStyleData;
    visible: boolean = false;
    config: any = cloneDeep(config);
    mapId: number = -1;

    get componentName() {
        return this.info?.value?.componentName || this.info?.config?.componentName;
    }

    get style() {
        return this.cloneData?.value?.style || this.cloneData?.config?.style;
    }

    get defaultLayOutConfig() {
        return this.info?.value || {};
    }

    get scale() {
        return {
            zoom: 0.5,
            transform: `scale(1.2)`
        };
    }

    get themeStyle() {
        if (this.moduleInfo?.style?.configuration) {
            const configuration = reduceConfig(this.moduleInfo?.style?.configuration);
            const { themeStyle } = configuration.layerTreeStyle;
            return themeStyle || "deep";
        }
        return "deep";
    }

    getInfoWindowCmp(name: string): any {
        return Vue.component(name);
    }

    @Watch("info", { deep: true, immediate: true })
    onInfo(nv: InfoWindowStyleData) {
        if (!nv || isEqual(nv, this.cloneData)) return;
        this.cloneData = cloneDeep(nv);
        this.mapId = this.cloneData?.value?.mapId;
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
        this.$set(this.cloneData, "value", cloneDeep({ ...this.cloneData.value, ...info }));
        if (!isEqual(this.cloneData, this.info)) this.$emit("change", this.cloneData);
    }
}
