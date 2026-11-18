import { Component, Prop, Vue, Watch } from "vue-property-decorator";
import { PartsTree } from "@/components/wukong/map/part-advanced-style/components/parts-tree";
import ModuleStyleSettings from "@/views/create/component/module-style-settings";
import { config } from "../part-default-config/config/config";
import { PartsChildren } from "../parts-tree/index";
import { cloneDeep, isEqual } from "lodash-es";
import { reduceConfig } from "@/common/utils/function";
import { updateConfigData } from "@/components/wukong/map/part-advanced-style/utils/get-config";
import "./index.scss";

//1：点、2：线、3：面
const partsTypeConfig: Map<number, string> = new Map([
    [1, "pointConfig"],
    [2, "polylineConfig"],
    [3, "polygonConfig"]
]);

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { PartsTree, ModuleStyleSettings }
};

@WithRender
@Component(componentOpts)
export default class WPartCustomConfig extends Vue {
    @Prop() getResponse!: any;
    @Prop() info!: any;
    @Prop() getCurrentConfig!: Function;
    @Prop({ default: () => -1 }) mapId!: any;

    part: any = {};
    // 部件配置
    partsConfig: any = {};
    // 默认配置
    defaultPartConfig: any;
    // 自定义部件配置
    customPartsConfig: any = {};
    isConfigChanged: boolean = false;
    emap: any = undefined;
    isUnity: boolean = false;

    onSelectPart(part: PartsChildren) {
        const { subUniqueCode } = part;
        this.part = part;
        this.changeResetBtnStyle();
        if (this.partsConfig && this.partsConfig[subUniqueCode]) {
            let curPartConfig = this.customPartsConfig[subUniqueCode];
            if (!curPartConfig?.iconSize) this.customPartsConfig[subUniqueCode] = reduceConfig(this.partsConfig[subUniqueCode]);
            return;
        }
        this.initConfig();
    }

    @Watch("info", { deep: true, immediate: true })
    onPartConfig(nv: any) {
        if (!nv) return;

        const { subUniqueCode, geomType } = this.part;
        if (subUniqueCode) {
            let configName = <string>partsTypeConfig.get(geomType);
            if (this.isUnity) configName = "point3DConfig";
            let curPartConfigDef = reduceConfig(cloneDeep((<any>config)[configName]));
            let curPartConfig = reduceConfig(nv[subUniqueCode]);
            let curPartConfigEx = cloneDeep(curPartConfig);
            if (curPartConfigEx && curPartConfigEx.iconSize && !isEqual(curPartConfigEx, curPartConfigDef)) {
                this.customPartsConfig = cloneDeep(nv);
            }
            this.changeResetBtnStyle();
        } else {
            this.customPartsConfig = reduceConfig(nv);
        }
        this.initConfig();
    }

    onPartConfigChange(nv: any) {
        const { subUniqueCode, geomType } = this.part;
        this.customPartsConfig[subUniqueCode] = reduceConfig(nv?.style?.configuration);
        this.changeResetBtnStyle();
        this.emitConfig();
    }

    initConfig() {
        const { subUniqueCode, geomType } = this.part;
        if (subUniqueCode) {
            let configName = <string>partsTypeConfig.get(geomType);
            if (this.isUnity) configName = "point3DConfig";
            let newVal = cloneDeep((<any>config)[configName]);
            // 自定义配置 > 默认配置 > 初始化配置
            if (this.customPartsConfig[subUniqueCode]) {
                updateConfigData(newVal, this.customPartsConfig[subUniqueCode]);
            } else if (this.defaultPartConfig) {
                updateConfigData(newVal, this.defaultPartConfig[configName]);
            }
            Vue.set(this.partsConfig, subUniqueCode, { configuration: newVal });
        }
    }

    onResetConfig() {
        const { subUniqueCode } = this.part;
        // 删除当前部件的自定义样式
        if (subUniqueCode) this.customPartsConfig[subUniqueCode] = {};
        else return;

        this.changeResetBtnStyle();
        this.emitConfig();

        this.$message.success("恢复默认样式成功！", 1);
    }

    changeResetBtnStyle() {
        const { subUniqueCode, geomType } = this.part;
        let configName = <string>partsTypeConfig.get(geomType);
        if (this.isUnity) configName = "point3DConfig";
        let curPartConfigDef = reduceConfig(cloneDeep((<any>config)[configName]));
        if (subUniqueCode) {
            let curPartConfig = this.customPartsConfig[subUniqueCode];
            if (!curPartConfig) {
                curPartConfig = curPartConfigDef;
                this.customPartsConfig[subUniqueCode] = curPartConfig;
            }

            let curPartConfigEx = cloneDeep(curPartConfig);
            curPartConfigEx && delete curPartConfigEx.isConfigChanged;
            if (curPartConfigEx.iconSize && !isEqual(curPartConfigEx, curPartConfigDef)) {
                this.customPartsConfig[subUniqueCode].isConfigChanged = true;
                this.isConfigChanged = true;
            } else {
                this.customPartsConfig[subUniqueCode] = curPartConfigDef;
                this.customPartsConfig[subUniqueCode].isConfigChanged = false;
                this.isConfigChanged = false;
            }
        } else this.isConfigChanged = false;
    }

    emitConfig() {
        let keys: Array<string> = [];
        let defaultConfig: any = {};
        let partsConfig = cloneDeep(this.customPartsConfig);

        Object.keys(partsConfig).forEach((key: any) => {
            let geomType = (<any>this.$refs).partsTree?.getPartGeomType(key);
            if (geomType > 0) {
                let configName = <string>partsTypeConfig.get(geomType);
                if (this.isUnity) configName = "point3DConfig";
                if (this.defaultPartConfig) {
                    defaultConfig = this.defaultPartConfig[configName];
                } else {
                    defaultConfig = reduceConfig((<any>config)[configName]);
                }
                let curPartConfig = partsConfig[key];
                let curPartConfigEx = cloneDeep(curPartConfig);
                delete curPartConfigEx.isConfigChanged;
                if (isEqual(curPartConfigEx, defaultConfig)) {
                    keys.push(key);
                }
            }
        });
        keys.forEach(key => delete partsConfig[key]);
        this.$emit("change", partsConfig);
    }

    mounted() {
        this.defaultPartConfig = cloneDeep(this.getCurrentConfig()["WPartDefaultConfig"]);
        // 主要为了获取是否为晶石地图
        this.onEventBus();
        this.$bus.$emit("needMapTypeForPartCustomConfig");
    }

    onEventBus() {
        this.$bus.$on(
            "mapTypeForPartCustomConfig",
            (isUnity: any) => {
                this.isUnity = isUnity;
            },
            this
        );
    }

    get pointImg() {
        let emap = this.getResponse() ? this.getResponse()[0].emap : undefined;
        if (!emap) return;
        let serverURL: any = "";
        if (emap.getMapConfig) {
            emap.getMapConfig("serverURL", function(key: string, data: any) {
                serverURL = data;
            });
        } else {
            if (emap.gisConfig) {
                serverURL = emap.gisConfig.serverURL;
            }
        }

        const { subUniqueCode, geomType } = this.part;
        return geomType === 1 && serverURL ? `${serverURL}/symbol/${subUniqueCode}.png` : "";
    }

    get imgStyle() {
        const { subUniqueCode, geomType } = this.part;
        if (!isEqual(geomType, 1)) return;
        const { iconSizeW, iconSizeH } = reduceConfig(this.partsConfig[subUniqueCode].configuration)?.iconSize;
        return { width: `${iconSizeW}px`, height: `${iconSizeH}px` };
    }
}
