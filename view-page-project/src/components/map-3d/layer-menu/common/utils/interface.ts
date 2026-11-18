type MenuType = "SHOWANDHIDDEN" | "MULTIPLESELECTION";

export type MenuRelationLayerType = "LAYER" | "SUBLAYER";

export interface LayerData {
    [index: string]: any;
    id: string; // 图层Id
    name: string; // 图层名称
    showDefault: boolean; // 默认状态
    sort: number; // 排序字段
    style: LayerStyle;
}

export interface SubLayerData extends LayerData {
    layerId: string; // 子图层所属的图层Id，注：子图层只是某个图层的下的子类，比如 立案图层是点图层的子类
    parentLayer: LayerData;
}

interface LayerMenuRelations {
    id: string;
    layerId: string;
    sublayerId: null | string;
}
export interface MenuData {
    id: string; // 菜单id
    name: string; // 菜单名称
    level: number; // 菜单排序字段
    enable: boolean; // enable 表示该菜单是否存在
    beHidden: boolean; // beHidden 表示存在的菜单是否需要渲染
    hasParam: boolean; // 交互是否传参
    params: string; // 交互参数处理函数
    icon: string; // 菜单图标
    iconSize: number; // 图标尺寸
    menuType: MenuType; // 菜单类型
    parentId: null | string; // 菜单父级Id
    layers: LayerData[]; // 菜单关联的图层数据
    subLayers: SubLayerData[]; // 菜单关联的子图层数据
    layerMenus: MenuData[]; // 菜单关联的子菜单
    layerMenuRelations: LayerMenuRelations[];
    switchLogic: "reload" | "visibility"; // 开关逻辑：重载|显隐
    menuLayersIsSubLayers: SubLayerData[];
}

export interface InteractWithLayerOptions {
    id: string; // 菜单id
    type: MenuRelationLayerType;
    subLayerID?: string; // 菜单关联的子图层id
    switchLogic: "reload" | "visibility"; // 开关逻辑：重载|显隐
}

export interface PlainOptions {
    name: string;
    value: string;
}

interface LayerStyleBase {
    developer: string;
    moduleName: string;
    moduleText: string;
    version: string;
}
export interface LayerStyle {
    base: LayerStyleBase;
    configuration: Array<any>;
}

/**
 * @abstract 菜单被动触发数据结构
 * @argument id 图层id
 * @argument state 图层状态
 * @argument type 图层类型
 */
export interface PassiveTriggerData {
    id: string;
    state: boolean;
    type: MenuRelationLayerType;
}
