import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { MenuData, LayerData, SubLayerData, InteractWithLayerOptions, PlainOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { isLayerType } from "@/components/map-3d/layer-menu/common/utils/function";
import { isEqual } from "lodash-es";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class MultipleSelection extends Vue {
    @Prop({ default: () => new Object() }) menu!: MenuData;

    relationMainLayerList: LayerData[] = [];
    relationSubLayerList: SubLayerData[] = [];

    plainOptions: PlainOptions[] = [];
    checkedList: string[] = [];
    indeterminate = false;
    checkAll = false;

    get mainLayerIdList() {
        return this.relationMainLayerList.map(layer => layer.id);
    }

    @Watch("menu", { immediate: true })
    onMenuDataChange(nv: MenuData, ov: MenuData) {
        if (!nv || isEqual(nv, ov)) return;
        const relationLayerList = this.getRelationLayerList(nv);
        this.checkedList = relationLayerList.filter(g => g.showDefault)?.map(t => t.id);
        this.plainOptions = relationLayerList.map(g => {
            return {
                name: g.name,
                value: g.id
            };
        });
        this.onChange(this.checkedList);
    }

    @Watch("checkedList")
    onCheckedListChange(nv: string[], ov: string[]) {
        const nvLength = nv.length;
        const ovLength = ov.length;
        let differLayerIdList = [];
        let state = false;
        if (nvLength > ovLength) {
            // 过滤出需要新增的图层id
            differLayerIdList = nv.filter(g => !ov.includes(g));
            state = true;
        } else {
            // 过滤出需要清除的图层id
            differLayerIdList = ov.filter(g => !nv.includes(g));
        }
        this.dealIteractForLayer(differLayerIdList, state);
        if (nvLength === 0) {
            this.$emit("splice-relation-menu-id", this.menu.id);
        } else {
            this.$emit("push-relation-menu-id", this.menu.id);
        }
        this.$emit("click-menu-interaction", this.menu, true);
    }

    getRelationLayerList(menuData: MenuData) {
        this.relationMainLayerList = menuData.layers || [];
        this.relationSubLayerList = menuData.subLayers || [];
        let reationLayerList: MenuData["subLayers"] & MenuData["layers"] = [];
        menuData.layerMenuRelations?.forEach(item => {
            if (item.sublayerId) {
                const subLayer = this.relationSubLayerList.find(layer => layer.id === item.sublayerId);
                subLayer && reationLayerList.push(subLayer);
            } else {
                const mainLayer = this.relationMainLayerList.find(layer => layer.id === item.layerId);
                mainLayer && reationLayerList.push(mainLayer);
            }
        });
        return reationLayerList;
    }

    onChange(checkedList: string[]) {
        if (!checkedList) return;
        this.indeterminate = !!checkedList.length && checkedList.length < this.plainOptions.length;
        this.checkAll = checkedList.length === this.plainOptions.length;
    }

    onCheckAllChange(e: any) {
        Object.assign(this, {
            checkedList: e.target.checked ? this.plainOptions.map(g => g.value) : [],
            indeterminate: false,
            checkAll: e.target.checked
        });
    }

    getSubLayerId(id: string) {
        const subLayer = this.relationSubLayerList.find(layer => layer.id === id);
        if (!subLayer) return "";
        return subLayer.layerId;
    }

    dealIteractForLayer(layerIdList: string[], state: boolean) {
        layerIdList.forEach(id => {
            const layerType = this.mainLayerIdList.includes(id) ? "LAYER" : "SUBLAYER";
            let layerId = id;
            let options: InteractWithLayerOptions = {
                id: this.menu.id,
                type: layerType,
                switchLogic: this.menu.switchLogic
            };
            /**
             * 如果是子图层:
             * 1.需要取子图层的图层id
             * 2.需要设置subLayerID属性给地图，该属性的值是子图层id
             */
            if (!isLayerType(layerType)) {
                layerId = this.getSubLayerId(id);
                options.subLayerID = id;
            }
            this.$emit("do-interact-with-layer", layerId, state, { ...options }, this.menu);
        });
    }
}
