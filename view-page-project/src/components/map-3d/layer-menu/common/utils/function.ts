import { getFunction } from "@/common/utils/function";
import { MenuData, LayerData, MenuRelationLayerType, LayerStyle } from "@/components/map-3d/layer-menu/common/utils/interface";
import { forEach, find } from "lodash-es";

const isLayerType = (type: MenuRelationLayerType) => type === "LAYER";

const menuLayerFilter = (data: MenuData, key: "layers" | "subLayers") => {
    let result: MenuData[typeof key] = [];
    const value = data[key];
    if (value && Array.isArray(value)) {
        result = value.filter(item => item.showDefault);
    }
    return result;
};

const showLayer = (layerList: LayerData[], relationLayerType: MenuRelationLayerType, callback: Function) => {
    forEach(layerList, layer => {
        const state = layer.showDefault;
        let layerId = layer.id;
        let subLayerID = null;
        if (!isLayerType(relationLayerType)) {
            layerId = layer.layerId;
            subLayerID = layer.id;
        }
        callback(layerId, state, subLayerID);
    });
};

const transferStringFunction = (stringFun: string | undefined) => {
    if (!stringFun || typeof stringFun !== "string") return;
    try {
        return getFunction(stringFun);
    } catch (error) {
        console.error(error);
    }
};

const getCurLayerStyleTypeConfig = (style: LayerStyle) => {
    if (!style) return;
    const { configuration } = style;
    const styleConfig = find(configuration, ["name", "textStyle"]);
    const layerTypeConfig = find(styleConfig?.value, ["name", "styleType"]);
    // 如果是undefined或者null，说明图层是旧版本没有styleType配置
    return layerTypeConfig?.value ?? "NoStyleType";
};

const isGraphic2dLayer = (layerName: string) => /Graphic2d/.test(layerName);

const filterDefaultTypeGraphicLayers = (layers: LayerData[]) => {
    return layers.filter(layer => {
        const { style } = layer;
        // 只有二维点图层会判断类型
        if (!isGraphic2dLayer(style.base.moduleName)) return true;
        const layerType = getCurLayerStyleTypeConfig(style);
        // 兼容不包含styleType配置的图层
        if (layerType === "NoStyleType") return true;
        return layerType === "default";
    });
};
export { isLayerType, menuLayerFilter, showLayer, transferStringFunction, filterDefaultTypeGraphicLayers };
