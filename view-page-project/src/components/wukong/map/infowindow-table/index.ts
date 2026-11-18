import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import Emitter from "@/common/mixins/emitter";
import { cloneDeep } from "lodash-es";
import { Columns } from "@/components/wukong/base/table/utils/interface";
import Table from "@/components/wukong/base/table";
import IforwindowConfig from "./components/infowindow-config";
import "./index.scss";
const prefixCls: string = "wk-infowindow-table";
export interface TableBody {
    id?: string;
    name: string;
    text: string;
    value: string;
    field: string;
    type: string;
    style?: unknown;
    styleFn?: string;
    config?: unknown;
}
interface TableData {
    name: string;
    displayName: string;
    value: TableBody[];
    type: string;
    config: {
        fieldArr?: string[];
        buttonArr?: string[];
        eventArr?: string[];
    };
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { Table, IforwindowConfig }
};

@WithRender
@Component(componentOpts)
export default class WInfoWindowTable extends Mixins(Emitter) {
    @Prop() moduleInfo!: any;
    @Prop() pageType!: any;
    @Prop() pageProjectInfo!: any;
    @Prop() layers!: Array<any>;
    @Prop() getResponse!: Function;
    @Prop() modules!: Array<any>;
    @Prop() mapBase!: any;
    @Prop() groupId!: any;
    @Prop() getCurInteraction!: Function;
    @Prop() infoWindowName!: string;
    @Prop({ default: () => new Object() }) info!: TableData;

    visible: boolean = false;
    tableLabelData = {
        name: "label",
        displayName: "编辑",
        value: "",
        type: "w-label",
        config: {
            labelFunction: "click-event"
        }
    };

    caption = "展示内容";
    columns: Columns[] = [
        {
            key: "name",
            title: "name"
        },
        {
            key: "text",
            title: "text"
        },
        {
            key: "value",
            title: "value"
        }
    ];
    tableBodyData: TableBody[] = [];

    cloneData!: TableData;
    prefixCls = prefixCls;

    get wrapClasses() {
        return [`${prefixCls}-wrapper`];
    }

    get responseResult() {
        return this.getResponse?.()?.[0]?.cardData || [];
    }

    @Watch("info", { immediate: true, deep: true })
    onDataChange(nv: TableData) {
        this.cloneData = cloneDeep(nv);
        this.tableBodyData = nv.value || [];
    }

    // defaultDataFormat(data: TableData) {
    //     const { fieldArr, buttonArr, eventArr } = data.config;
    //     if (!fieldArr || !eventArr || !buttonArr) return [];
    //     const totalArr = fieldArr.concat(buttonArr);
    //     const defaultData: TableBody[] = data.value || [];
    //     if (isEmpty(defaultData)) {
    //         forEach(totalArr, (key: string, idx: number) => {
    //             defaultData[idx] = {
    //                 name: key,
    //                 text: "",
    //                 value: "",
    //                 type: eventArr.includes(key) ? "interaction" : "filed"
    //             };
    //         });
    //     }
    //     return defaultData;
    // }

    @Watch("tableBodyData", { immediate: true, deep: true })
    onTableBodyDataChange(nv: TableBody[]) {
        this.cloneData.value = cloneDeep(nv);
        this.onDebounceEmit("change", this.cloneData);
    }

    handleClick() {
        this.visible = true;
    }

    onDataUpdate(data: TableBody[]) {
        this.$nextTick(() => {
            this.tableBodyData = cloneDeep(data);
        });
    }
}
