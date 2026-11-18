import { Component, Prop, Vue, Watch } from "vue-property-decorator";
import { cloneDeep, isEqual } from "lodash-es";
import ModuleStyleSettings from "@/views/create/component/module-style-settings";
import { reduceConfig } from "@/common/utils/function";
import { getConfigs, updateConfigData } from "../../utils/get-config";
import "./index.scss";
import { config } from "./config/config";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { ModuleStyleSettings }
};

@WithRender
@Component(componentOpts)
export default class WPartDefaultConfig extends Vue {
    @Prop() info: any;
    cloneDataDefault: any = cloneDeep(config);
    cloneData: any = cloneDeep(config);
    cloneDataKV: any = cloneDeep(getConfigs(config));
    pointConfig: any = cloneDeep({ configuration: this.cloneData?.pointConfig });
    point3DConfig: any = cloneDeep({ configuration: this.cloneData?.point3DConfig });
    polylineConfig: any = cloneDeep({ configuration: this.cloneData?.polylineConfig });
    polygonConfig: any = cloneDeep({ configuration: this.cloneData?.polygonConfig });
    isPtConfigChanged: boolean = false;
    isPt3DConfigChanged: boolean = false;
    isPlConfigChanged: boolean = false;
    isPgConfigChanged: boolean = false;

    @Watch("info", { deep: true, immediate: true })
    onInfo(nv: any) {
        if (!nv || isEqual(nv, this.cloneDataKV)) return;
        this.cloneDataKV = cloneDeep(nv);

        updateConfigData(this.pointConfig.configuration, this.cloneDataKV?.pointConfig);
        updateConfigData(this.point3DConfig.configuration, this.cloneDataKV?.point3DConfig);
        updateConfigData(this.polylineConfig.configuration, this.cloneDataKV?.polylineConfig);
        updateConfigData(this.polygonConfig.configuration, this.cloneDataKV?.polygonConfig);

        this.cloneData.pointConfig = this.pointConfig.configuration;
        this.cloneData.point3DConfig = this.point3DConfig.configuration;
        this.cloneData.polylineConfig = this.polylineConfig.configuration;
        this.cloneData.polygonConfig = this.polygonConfig.configuration;

        this.changeResetBtnStyle();
    }

    onItemStyleChange(style: any, type: any) {
        this.cloneData[type] = cloneDeep(style?.style);
        this.cloneDataKV[type] = reduceConfig(this.cloneData[type]?.configuration);
        this.$emit("change", this.cloneDataKV);
        this.changeResetBtnStyle();
    }

    onResetConfig(e: any, type: string) {
        (<any>this)[type] = cloneDeep({ configuration: (<any>config)[type] });
        this.cloneDataKV[type] = reduceConfig((<any>this)[type]?.configuration);

        this.$emit("change", this.cloneDataKV);

        if (type == "pointConfig") {
            this.isPtConfigChanged = false;
        } else if (type == "polylineConfig") {
            this.isPlConfigChanged = false;
        } else if (type == "polygonConfig") {
            this.isPgConfigChanged = false;
        } else if (type == "point3DConfig") {
            this.isPt3DConfigChanged = false;
        }
        this.$message.success("恢复默认样式成功！", 1);
    }

    changeResetBtnStyle() {
        if (!isEqual(this.cloneDataDefault?.pointConfig, this.cloneData?.pointConfig)) {
            this.isPtConfigChanged = true;
        }

        if (!isEqual(this.cloneDataDefault?.polylineConfig, this.cloneData?.polylineConfig)) {
            this.isPlConfigChanged = true;
        }

        if (!isEqual(this.cloneDataDefault?.polygonConfig, this.cloneData?.polygonConfig)) {
            this.isPgConfigChanged = true;
        }

        if (!isEqual(this.cloneDataDefault?.point3DConfig, this.cloneData?.point3DConfig)) {
            this.isPt3DConfigChanged = true;
        }
    }
}
