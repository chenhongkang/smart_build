import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import MultipleSelection from "../multiple-selection";
import { filter, forEach, isEmpty, isFunction, remove, find } from "lodash-es";
import { dealJump, getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import { MenuData, MenuRelationLayerType, InteractWithLayerOptions, LayerData, PassiveTriggerData } from "@/components/map-3d/layer-menu/common/utils/interface";
import { isLayerType, menuLayerFilter, showLayer, transferStringFunction, filterDefaultTypeGraphicLayers } from "@/components/map-3d/layer-menu/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { MultipleSelection }
};

@WithRender
@Component(componentOpts)
export default class LayerMenuBase extends Vue {
    @Prop({ type: Array, default: () => [] }) menus!: MenuData[];
    @Prop({ default: false }) mapLoad!: boolean;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: "mouseover" }) subMenuTriggerMode!: string;
    @Prop() passiveTriggerData!: PassiveTriggerData;

    relationMenuId: string[] = [];
    focusedMenuId: string = "";

    menuData: MenuData[] = [];

    get menuItemWarpper() {
        return (menu: MenuData) => {
            return [
                "menu-item",
                {
                    "menu-item-active": this.relationMenuId.includes(menu.id)
                }
            ];
        };
    }

    get showMultipleSelection() {
        return (menu: MenuData) => {
            return menu.menuType === "MULTIPLESELECTION" && this.focusedMenuId === menu.id;
        };
    }

    get interactionValues() {
        return this.interaction?.value;
    }

    @Watch("menus", { immediate: true })
    onMemusChange(nv: MenuData[]) {
        if (!nv || isEmpty(nv) || !this.mapLoad) {
            this.menuData = [];
            return;
        }
        this.menuData = nv.filter(it => it.enable);
        this.showDefaultMapLayer();
    }

    @Watch("mapLoad") // 地图加载完成在获取layer数据后
    onMapLoad(nv: boolean) {
        if (nv && !this.menuData?.length && this.menus?.length) {
            this.menuData = this.menus.filter(it => it.enable);
            this.showDefaultMapLayer();
        }
    }

    @Watch("relationMenuId", { immediate: true, deep: true })
    onRelationMenuIdChange(nv: string[]) {
        this.$emit("on-relation-menuId-change", nv);
    }

    @Watch("passiveTriggerData", { deep: true })
    onPassiveTriggerData(nv: PassiveTriggerData) {
        if (!nv || !nv.id) return;
        const searchKey: "layerId" | "sublayerId" = isLayerType(nv.type) ? "layerId" : "sublayerId";
        forEach(this.menuData, (menu: MenuData) => {
            const index = menu.layerMenuRelations.findIndex((item: any) => item[searchKey] === nv.id);
            if (~index) {
                this.triggerMenu(menu, nv);
                this.$bus.$emit("layerStatusChange", nv);
            } else {
                const findLayer = find(menu.menuLayersIsSubLayers, ["id", nv.id]);
                if (findLayer) {
                    this.triggerMenu(menu, { ...nv, id: findLayer.layerId });
                }
            }
        });
    }

    triggerMenu(menu: MenuData, triggerData: PassiveTriggerData) {
        if (menu.menuType === "SHOWANDHIDDEN") {
            this.updateMenu(menu, triggerData.state);
        } else if (menu.menuType === "MULTIPLESELECTION") {
            const instance: any = (<any>this.$refs[`MultiSelect-${menu.id}`])?.[0];
            const index = instance?.checkedList?.indexOf(triggerData.id);
            if (triggerData.state === true && index === -1) {
                instance.checkedList.push(triggerData.id);
            }
            if (triggerData.state === false && ~index) {
                instance.checkedList.splice(index, 1);
            }
            instance.onChange(instance.checkedList);
        }
    }

    showDefaultMapLayer() {
        forEach(this.menuData, (menu: MenuData) => {
            // 开启关联的图层
            this.showDefaultLayers(menu, "LAYER");
            // 开启关联的子图层
            this.showDefaultLayers(menu, "SUBLAYER");
            // 处理交互
            this.clickMenuInteraction(menu);
        });
    }

    showDefaultLayers(menu: MenuData, relationLayerType: MenuRelationLayerType) {
        const menuFilterKey = isLayerType(relationLayerType) ? "layers" : "subLayers";
        const needShowLayerList = menuLayerFilter(menu, menuFilterKey);
        if (isEmpty(needShowLayerList)) return;
        // 与地图交互，开启图层
        showLayer(needShowLayerList, relationLayerType, (layerId: string, state: boolean, subLayerID: string | null) => {
            const options: InteractWithLayerOptions = {
                id: menu.id,
                type: relationLayerType,
                switchLogic: menu.switchLogic
            };
            if (subLayerID) {
                options.subLayerID = subLayerID;
            }
            this.doInteractWithLayer(layerId, state, { ...options }, menu);
        });
        this.pushRelationMenuId(menu.id);
    }

    /**
     * @id 图层id
     * @state 图层状态
     * @options 图层交互的额外配置项
     */
    doInteractWithLayer(id: string, state: boolean, options: InteractWithLayerOptions, menu: MenuData) {
        const para = this.getTransferPara(menu);
        this.$bus.$emit(id, state, { ...options }, para);
    }

    onMenuClick(menu: MenuData) {
        if (menu.menuType === "SHOWANDHIDDEN") {
            this.handleRadioMenu(menu);
        } else if (menu.menuType === "MULTIPLESELECTION" && this.subMenuTriggerMode === "click") {
            this.handleMultiSelectMenu(menu);
        }
    }

    handleRadioMenu(menu: MenuData) {
        if (this.subMenuTriggerMode === "click") {
            this.focusedMenuId = menu.id;
        }
        if (isEmpty(menu.layers) && isEmpty(menu.subLayers)) {
            this.$message.warn("该菜单未关联图层！", 1);
            return;
        }
        let active = false;
        if (this.relationMenuId.includes(menu.id)) {
            this.spliceRelationMenuId(menu.id);
        } else {
            this.pushRelationMenuId(menu.id);
            active = true;
        }
        const layers: LayerData[] = filterDefaultTypeGraphicLayers(menu.layers);
        forEach(layers, layer => this.doInteractWithLayer(layer.id, active, { id: menu.id, type: "LAYER", switchLogic: menu.switchLogic }, menu));
        forEach(menu.subLayers, subLayer => this.doInteractWithLayer(subLayer.layerId, active, { id: menu.id, type: "SUBLAYER", subLayerID: subLayer.id, switchLogic: menu.switchLogic }, menu));
        this.clickMenuInteraction(menu, true);
    }

    handleMultiSelectMenu(menu: MenuData) {
        if (this.focusedMenuId === menu.id) {
            this.focusedMenuId = "";
            return;
        }
        this.focusedMenuId = menu.id;
    }

    spliceRelationMenuId(menuId: string) {
        let index = this.relationMenuId.findIndex(id => id === menuId);
        if (~index) {
            this.relationMenuId.splice(index, 1);
        }
    }

    pushRelationMenuId(menuId: string) {
        if (this.relationMenuId.includes(menuId)) return;
        this.relationMenuId.push(menuId);
    }

    getMultiSelecteds(menu: MenuData) {
        const instance: any = (<any>this.$refs[`MultiSelect-${menu.id}`])?.[0];
        return instance?.checkedList || [];
    }

    getTransferPara(menu: MenuData) {
        const getParaFunction = transferStringFunction(menu.params);
        return menu.hasParam && isFunction(getParaFunction) ? getParaFunction(menu, this.relationMenuId, this.getMultiSelecteds(menu)) : null;
    }

    clickMenuInteraction(menu: MenuData, isClick = false) {
        if (!isClick && !this.relationMenuId.includes(menu.id)) return;
        const para = this.getTransferPara(menu);
        let componentList: Array<any> = [],
            popupList: Array<any> = [],
            jumpList: Array<any> = [],
            layerList: Array<any> = [];
        forEach(this.getEmitInteraction(menu), it => {
            if (getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, para)) componentList.push(it);
            if (getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, para)) popupList.push(it);
            if (getInteraction(it.interactionEnable && it.action === "jump" && it.event === "click", it, para)) jumpList.push(it);
            if (getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, para)) layerList.push(it);
        });
        if (this.relationMenuId.includes(menu.id)) {
            forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(para, item), { tab: item.componentMode === "show" }));
            forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(para, item), getstringifyPara(para, item)));
            forEach(jumpList, (item: any) => dealJump(item, para));
            forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(para, item)));
        } else if (isClick) {
            forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(para, item), { tab: item.componentMode !== "show" }));
            forEach(popupList, (item: any) => this.$popup.hide(item));
        }
    }

    getEmitInteraction(data: MenuData) {
        return filter(this.interactionValues, item => item.upstream === data?.id);
    }

    updateMenu(item: MenuData, active: number | boolean | undefined) {
        if (!active) {
            this.spliceRelationMenuId(item.id);
        } else {
            this.pushRelationMenuId(item.id);
        }
    }

    onClickOutside(e: Event) {
        this.focusedMenuId = "";
        const map3d = document.getElementById("map-3d");
        if (!map3d) return;
        let cssTextArr = map3d.style.cssText.split(";").filter(Boolean);
        remove(cssTextArr, it => it.includes("pointer-events: none"));
        map3d.style.cssText = cssTextArr.join(";");
    }

    onMouseover(menu: MenuData) {
        if (this.subMenuTriggerMode === "click") return;
        if (this.focusedMenuId === menu.id) return;
        this.focusedMenuId = menu.id;
    }
}
