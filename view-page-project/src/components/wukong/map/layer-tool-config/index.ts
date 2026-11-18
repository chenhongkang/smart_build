import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { assignIn, cloneDeep, isEqual, isEmpty } from "lodash-es";
import Emitter from "@/common/mixins/emitter";
import { Columns } from "@/components/wukong/base/table/utils/interface";
import { openRoute } from "@/common/utils/route-url";
import "./index.scss";
type Map3DToolName = "mapSwitch" | "backCenter" | "migrate" | "mapRotate" | "getMapCenter" | "measureDistance";
type Map2DToolName = "backCenter" | "migrate" | "getMapCenter";
type CommonToolName = "customTool" | "setTerrainTranscluent" | "sliderTool" | "weatherSimulation" | "hideLayerFromLayerMenus";
type MapTGToolName = "backCenter_TG" | "getMapCenter_TG" | "mapRotate_TG";
export interface ToolConfigValue {
    name: Map3DToolName | Map2DToolName | CommonToolName | MapTGToolName;
    text: string;
    icon: string;
    state: boolean;
    sortIdx: number;
    isChecked: boolean;
    fn?: string;
}

type TableBody = ToolConfigValue;
interface ToolConfig {
    name: string;
    displayName: string;
    value: ToolConfigValue[];
    type: string;
}

const setDefaultData = (sortIdx: number): ToolConfigValue => {
    return {
        name: "customTool",
        text: "自定义工具",
        icon: "base base-gongnengdingyi",
        sortIdx: sortIdx,
        state: false,
        isChecked: false,
        fn: "function hook(emap,state){}"
    };
};

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class WLayerToolConfig extends Mixins(Emitter) {
    @Prop({ default: () => new Object() }) info!: ToolConfig;

    cloneData: Partial<ToolConfig> = {};

    openIcons() {
        openRoute("/icons");
    }

    columns: Columns[] = [
        {
            key: "isChecked",
            title: "选择",
            slot: "checkbox",
            width: 40
        },
        {
            key: "text",
            title: "名称",
            slot: "title",
            width: 100
        },
        {
            key: "icon",
            title: "图标",
            slot: "icon",
            width: 140,
            callback: "function hook(_this){_this.$parent.$parent.openIcons();}"
        },
        {
            key: "sortIdx",
            title: "排序",
            slot: "sort",
            width: 80
        },
        {
            key: "state",
            title: "默认状态",
            slot: "state",
            width: 100
        },
        {
            key: "fn",
            title: "自定义函数",
            slot: "fn",
            width: 100
        },
        {
            key: "action",
            title: "操作",
            slot: "action",
            width: 40
        }
    ];
    tableBody: TableBody[] = [
        {
            name: "mapSwitch",
            text: "二三维切换",
            icon: "base base-gongnengdingyi",
            sortIdx: 0,
            isChecked: false,
            state: false
        },
        {
            name: "backCenter",
            text: "回到中心点",
            icon: "base base-gongnengdingyi",
            sortIdx: 0,
            isChecked: false,
            state: false
        },
        {
            name: "migrate",
            text: "影像切换",
            icon: "base base-gongnengdingyi",
            sortIdx: 0,
            state: false,
            isChecked: false,
            fn: "function hook(emap,state){ if(state){ emap.showLayer('city_image');emap.hideLayer('city_map');}else{emap.showLayer('city_map');emap.hideLayer('city_image');}}"
        },
        {
            name: "mapRotate",
            text: "地图旋转",
            icon: "base base-gongnengdingyi",
            sortIdx: 0,
            state: false,
            isChecked: false
        },
        {
            name: "getMapCenter",
            text: "获取中心点",
            icon: "base base-gongnengdingyi",
            sortIdx: 0,
            state: false,
            isChecked: false
        },
        {
            name: "measureDistance",
            text: "测距",
            icon: "iconfont icon-chicun",
            sortIdx: 0,
            state: false,
            isChecked: false
        },
        {
            name: "setTerrainTranscluent",
            text: "地形半透明",
            icon: "base base-gongnengdingyi",
            sortIdx: 0,
            state: false,
            isChecked: false
        },
        {
            name: "sliderTool",
            text: "自定义滑块输入面板",
            icon: "base base-gongnengdingyi",
            sortIdx: 0,
            state: false,
            isChecked: false
        },
        {
            name: "weatherSimulation",
            text: "天气仿真",
            icon: "base base-gongnengdingyi",
            sortIdx: 0,
            state: false,
            isChecked: false
        },
        {
            name: "hideLayerFromLayerMenus",
            text: "隐藏图层菜单图层",
            icon: "base base-ditu2",
            sortIdx: 7,
            state: false,
            isChecked: false
        }
    ];

    tabLabelData = {
        name: "label",
        displayName: "添加",
        value: "",
        type: "w-label",
        config: {
            labelFunction: "click-event"
        }
    };

    get count() {
        const checkData = this.tableBody.filter(item => item.isChecked);
        return checkData.length;
    }

    get isShowFnColumn() {
        return (name: string) => ["customTool", "migrate", "setTerrainTranscluent", "sliderTool", "weatherSimulation", "hideLayerFromLayerMenus"].includes(name);
    }

    get isShowActionColumn() {
        return (name: string) => name === "customTool";
    }

    getCheckboxInfo(row: TableBody) {
        return {
            name: row.name,
            displayName: "",
            value: row.isChecked
        };
    }

    getTitleInfo(row: TableBody) {
        return {
            name: row.name,
            displayName: row.text,
            value: row.text
        };
    }

    getInputData(row: TableBody) {
        return {
            name: row.name,
            displayName: row.text,
            value: row.icon
        };
    }

    getSwitchData(row: TableBody) {
        return {
            name: row.name,
            displayName: "",
            value: row.state
        };
    }

    switchStateText(state: "open" | "close", name: string) {
        let openText = "开启";
        let closeText = "关闭";
        if (name === "mapSwitch") {
            openText = "3D";
            closeText = "2D";
        }
        return state === "open" ? openText : closeText;
    }

    customFn(val: string | undefined, name: string) {
        return {
            name: "customFn",
            value: (val || "").trim(),
            language: "javascript",
            type: "w-editor",
            config: {
                wordWrapColumn: 40,
                readOnly: ["migrate", "customTool", "setTerrainTranscluent", "sliderTool", "weatherSimulation", "hideLayerFromLayerMenus"].includes(name) ? false : true
            }
        };
    }

    @Watch("info", { immediate: true, deep: true })
    onInfoChange(nv: ToolConfig, ov: ToolConfig) {
        if (!nv || isEqual(nv, ov)) return;
        this.cloneData = cloneDeep(nv);
        if (nv.value.length !== 0) {
            const tableBody = cloneDeep(nv.value);
            if (!tableBody.some(item => item.name === "measureDistance")) {
                const measureDistance = this.tableBody.find(item => item.name === "measureDistance");
                const maxSortIdx = Math.max(0, ...tableBody.map(item => item.sortIdx));
                if (measureDistance) tableBody.push({ ...cloneDeep(measureDistance), sortIdx: maxSortIdx + 1 });
            }
            this.tableBody = tableBody;
        }
    }

    @Watch("tableBody", { deep: true })
    onTableBodyChange(nv: TableBody[]) {
        const sortArr = this.getSortData(nv);
        this.cloneData.value = cloneDeep(sortArr);
        this.onDebounceEmit("change", this.cloneData);
    }

    getSortData(filterArr: Array<TableBody>) {
        return [...filterArr]?.sort((a: TableBody, b: TableBody) => a.sortIdx - b.sortIdx);
    }

    onAddTableBody() {
        const maxSortIdx = Math.max(...this.tableBody.map(item => item.sortIdx));
        const defaultData = setDefaultData(maxSortIdx + 1);
        this.tableBody.push(defaultData);
    }

    onDeleteTableBody(index: number) {
        this.tableBody.splice(index, 1);
    }

    onTitleChange(item: any, row: TableBody) {
        row.text = item.value;
    }

    onCheckboxChange(item: any, row: TableBody) {
        row.isChecked = item.value;
    }

    onIconChange(item: any, row: TableBody) {
        row.icon = item.value;
    }

    onSortIdxChange(value: number, row: TableBody) {
        row.sortIdx = value;
    }

    onStateChange(item: any, row: TableBody) {
        row.state = item.value;
    }

    onEditorChange(item: any, row: TableBody) {
        row.fn = item.value;
    }
}
