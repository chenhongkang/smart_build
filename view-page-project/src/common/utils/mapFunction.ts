import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

export function isDynamicData(dataType: string) {
    return dataType?.toLocaleLowerCase() === "dynamicdata";
}

export function isLayerSwitchOnly(switchAction: InteractWithLayerOptions["switchLogic"], dynamicData: boolean, dataRefresh: boolean): boolean {
    // 如果是动态数据，但是图层控制菜单的逻辑是仅显隐，那也不需要刷新
    if (switchAction === "visibility") {
        return true;
    }
    return false;
}
