import { Vue, Component, Prop } from "vue-property-decorator";
import { forEach } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class CascadeLayer extends Vue {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) data!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) id!: any;
    level: number = 0; // 当前钻取的层级
    levelInfo: any = {};
    show: boolean = false;

    get layerName() {
        return `wukong-cascadelayer-${this.id}`;
    }

    get cascadeLayer() {
        return (this.config && getConfigs(this.config)?.cascadeLayer) || [];
    }

    onCascadeClick(info: any) {
        // 网格信息
        const nextLevel = this.level + 1;
        if (nextLevel >= this.cascadeLayer.length) return;
        this.$bus.$emit(`cascade-${this.cascadeLayer[this.level].layerId}`, { show: false });
        const value = info[this.cascadeLayer[this.level].outField];
        const mactchField = this.cascadeLayer[nextLevel].layerField;
        const filterString = value ? `${mactchField}=${value}` : "1=1";
        this.$bus.$emit(`cascade-${this.cascadeLayer[nextLevel].layerId}`, { show: true, filterString });
        this.level++;
        this.levelInfo[this.level] = filterString;
    }

    layerControl(active: boolean) {
        this.show = active;
        if (this.cascadeLayer.length === 0) {
            this.$message.warn("请关联网格图层！", 1);
            return;
        }
        const initLayerInfo = this.cascadeLayer[0];
        if (active) {
            // 展示
            this.$bus.$emit(`cascade-${initLayerInfo.layerId}`, { show: true });
        } else {
            this.$bus.$emit(`cascade-${this.cascadeLayer[this.level].layerId}`, { show: false });
            this.level = 0;
            this.levelInfo = {};
        }
    }

    // 返回上一级  先用请求数据方法替代
    layerRequest() {
        if (!this.show) return;
        const preLevel = this.level - 1;
        if (preLevel < 0) return;
        this.$bus.$emit(`cascade-${this.cascadeLayer[this.level].layerId}`, { show: false });
        this.$bus.$emit(`cascade-${this.cascadeLayer[preLevel].layerId}`, { show: true, filterString: this.levelInfo[preLevel] });
        this.level--;
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(this.id, this.layerControl, this);
            this.$bus.$on(`cascade-click`, this.onCascadeClick, this);
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                },
                this
            );
        });
    }

    created() {
        this.onEventBus();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

CascadeLayer.staticData = data;
CascadeLayer.staticConfig = settings;
CascadeLayer.staticInteraction = interaction;
CascadeLayer.getConfigs = getConfigs;

export default CascadeLayer;
