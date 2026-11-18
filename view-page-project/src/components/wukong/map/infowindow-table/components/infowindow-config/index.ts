import { Vue, Component, Model, Emit, Prop, Watch, Provide } from "vue-property-decorator";
import { Columns } from "@/components/wukong/base/table/utils/interface";
import Table from "@/components/wukong/base/table";
import InteractionSetting from "../interaction-setting";
import DataSetting from "../data-settings";
import { TableBody } from "../../index";
import { cloneDeep, isEqual, isNil, isString } from "lodash-es";
import Templates from "@/views/create/component/templates";
import "./index.scss";

const getArrIdx = (arr: unknown[], filterType?: string) => {
    let idxArr: number[] = [];
    arr.forEach((el: any, i) => (filterType ? el.type === filterType && idxArr.push(i) : idxArr.push(i)));
    return idxArr;
};

const exchangeArr = (arr: TableBody[], curIdx: number, exIdx: number) => {
    arr[exIdx] = arr.splice(curIdx, 1, arr[exIdx])[0];
    return arr;
};

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { Table, InteractionSetting, Templates, DataSetting }
};

@WithRender
@Component(componentOpts)
export default class IforwindowConfig extends Vue {
    @Provide() infowindowRoot = this;
    @Prop() moduleInfo!: any;
    @Prop() pageType!: any;
    @Prop() pageProjectInfo!: any;
    @Prop() layers!: Array<any>;
    @Prop() modules!: Array<any>;
    @Prop() mapBase!: any;
    @Prop() groupId!: any;
    @Prop() getCurInteraction!: Function;
    @Prop() infoWindowName!: string;
    @Model("change", { type: Boolean })
    visible!: boolean;
    eventName = "popupTemplateIsShowInfowindow";

    @Prop({ default: () => [] })
    responseResult!: object[];

    @Prop({ default: () => new Array([]) })
    tableData!: TableBody[];

    columns: Columns[] = [
        {
            key: "text",
            title: "显示名称",
            slot: "text",
            width: 100
        },
        {
            key: "value",
            title: "字段",
            slot: "value",
            width: 140
        },
        {
            key: "type",
            title: "类型",
            slot: "type",
            width: 80
        },
        {
            key: "style",
            title: "自定义样式",
            slot: "style",
            width: 100
        },
        {
            key: "styleFn",
            title: "条件样式",
            slot: "styleFn",
            width: 100
        },
        {
            key: "action",
            slot: "action",
            title: "操作"
        }
    ];
    cloneData: TableBody[] = [];
    updateTableData: TableBody[] = [];

    curRowName = "";
    curRowIdx: number | null = null;
    drawerVisible = false;

    @Emit("change")
    visibleChange(state: boolean) {
        //
    }

    @Emit("table-data-update")
    tableDataUpdate(data: TableBody[]) {
        //
    }

    @Watch("visible", { immediate: true })
    onVisibleUpdate(nv: boolean) {
        if (!nv) return;
        this.drawerVisible = false;
        this.cloneData = cloneDeep(this.tableData);
    }

    get titleLength() {
        return this.cloneData.filter((item: TableBody) => item.name === "title")?.length || 0;
    }

    get imageLength() {
        return this.cloneData.filter((item: TableBody) => item.name === "image")?.length || 0;
    }

    get fieldLength() {
        return this.cloneData.filter((item: TableBody) => item.name === "field")?.length || 0;
    }

    get moveStartIdx() {
        return this.titleLength + this.imageLength;
    }

    get moveEndIdx() {
        return this.moveStartIdx + this.fieldLength;
    }

    get jsonInfo() {
        return {
            name: "code",
            value: this.responseResult,
            type: "w-editor",
            config: {
                readOnly: true
            }
        };
    }

    customStyle(val: any) {
        return {
            name: "customStyle",
            value: val,
            type: "w-editor"
        };
    }

    customFnStyle(val: any) {
        return {
            name: "customFnStyle",
            value: val,
            type: "w-editor",
            displayName: "条件样式",
            language: "javascript",
            props: {
                style: {
                    height: "100px"
                }
            }
        };
    }

    inputData(val: string) {
        return {
            name: "input",
            displayName: "输入",
            value: val
        };
    }

    selectData(val: string) {
        return {
            name: "action",
            displayName: "",
            value: val,
            type: "w-select",
            needRelation: true,
            options: [
                {
                    name: "页面跳转",
                    value: "jump"
                },
                {
                    name: "显示弹窗",
                    value: "popup"
                }
            ]
        };
    }

    selectTypeData(val: string) {
        return {
            name: "type",
            displayName: "",
            value: val,
            type: "w-select",
            options: [
                {
                    name: "字段",
                    value: "field"
                },
                {
                    name: "交互",
                    value: "interaction"
                }
            ]
        };
    }

    tableAction(row: TableBody) {
        const delimiter = {
            name: "delimiter",
            text: "|"
        };
        const moveAction = [
            { ...delimiter },
            {
                name: "move-up",
                text: "上移"
            },
            { ...delimiter },
            {
                name: "move-down",
                text: "下移"
            }
        ];
        const configAction = [
            { ...delimiter },
            {
                name: "inter-config",
                text: "点击配置"
            }
        ];
        let actions = [
            {
                name: "reset",
                text: "重置"
            }
        ];
        if (row.name === "field") {
            actions.push(...moveAction);
        }
        if (row.type === "interaction") {
            actions.push(...configAction);
        }
        return actions;
    }

    // columnsFormat(data: TableBody[]) {
    //     let newColumns: Columns[] = [];
    //     forEach(this.columns, (col, idx) => {
    //         newColumns[idx] = cloneDeep(col);
    //         if (col.key === "text") {
    //             newColumns[idx].inputIndex = getArrIdx(data);
    //         }
    //         if (col.key === "value") {
    //             newColumns[idx].inputIndex = getArrIdx(data, "field");
    //             newColumns[idx].slotIndex = getArrIdx(data, "interaction");
    //         }
    //         if (col.key === "action") {
    //             newColumns[idx].inputIndex = getArrIdx(data, "field");
    //             newColumns[idx].slotIndex = getArrIdx(data);
    //         }
    //     });
    //     return newColumns;
    // }

    handleAction(row: TableBody, rowIdx: number, action: string) {
        switch (action) {
            case "reset":
                this.resetRow(row);
                break;
            case "move-up":
                this.moveRowUp(rowIdx);
                break;
            case "move-down":
                this.moveRowDown(rowIdx);
                break;
            case "inter-config":
                this.setInteraction(row, rowIdx);
                break;
        }
    }

    moveRowUp(rowIdx: number) {
        if (rowIdx === this.moveStartIdx) {
            this.$message.warning("当前行位于可移动行第一行，无法上移！", 1);
            return;
        }
        const curIdx = rowIdx;
        const exIdx = rowIdx - 1;
        this.cloneData = exchangeArr(this.cloneData, curIdx, exIdx);
    }

    moveRowDown(rowIdx: number) {
        if (rowIdx === this.moveEndIdx - 1) {
            this.$message.warning("当前行位于可移动行最后一行，无法下移！", 1);
            return;
        }
        const curIdx = rowIdx;
        const exIdx = rowIdx + 1;
        this.cloneData = exchangeArr(this.cloneData, curIdx, exIdx);
    }

    resetRow(row: TableBody) {
        row.text = "";
        row.value = "";
        delete row.style;
        delete row.config;
    }

    onTextInputChange(item: any, row: TableBody) {
        row.text = item.value;
    }

    onValueInputChange(item: any, row: TableBody) {
        row.value = item.value;
    }

    onSelectChange(item: any, row: TableBody) {
        row.value = item.value;
    }

    onSelectTypeChange(item: any, row: TableBody) {
        row.type = item.value;
    }

    onEditorChange(item: any, row: TableBody) {
        row.style = item.value;
    }

    onEditorClosse(item: any, row: TableBody) {
        if (!isEqual(row.style, item.value)) this.onEditorChange(item, row);
        this.styleShow = false;
    }

    onEditorFnChange(item: any, row: TableBody) {
        row.styleFn = item.value;
    }

    onEditorFnClosse(item: any, row: TableBody) {
        if (!isEqual(row.styleFn, item.value)) this.onEditorFnChange(item, row);
        this.styleFnShow = false;
    }

    setCurRow(row: TableBody, rowIdx: number) {
        this.curRowName = row.name;
        this.curRowIdx = rowIdx;
    }

    setInteraction(row: TableBody, rowIdx: number) {
        this.setCurRow(row, rowIdx);
        this.drawerVisible = true;
    }

    styleShow = false;
    styleFnShow = false;
    onCssConfig(row: TableBody, rowIdx: number, noUse: boolean) {
        if (noUse) return;
        this.setCurRow(row, rowIdx);
        this.styleShow = true;
    }

    onCssFnConfig(row: TableBody, rowIdx: number, noUse: boolean) {
        if (noUse) return;
        this.setCurRow(row, rowIdx);
        this.styleFnShow = true;
    }

    onInteractionChange(interaction: { interaction: any }, row: TableBody) {
        this.$set(row, "config", { ...interaction });
    }

    onUpdateTable(nv: TableBody[]) {
        this.updateTableData = cloneDeep(nv);
    }

    handleOk() {
        const updateTableData = this.cloneData.map((item, index) => {
            return {
                ...item,
                field: item.value,
                id: isNil(item.id) ? String(index) : item.id
            };
        });
        this.tableDataUpdate(updateTableData);
        this.visibleChange(false);
    }

    handleCancel() {
        this.visibleChange(false);
    }

    isShowPopupTemplate = false;

    onEventBus() {
        this.$bus.$on(
            this.eventName,
            (isShow?: boolean) => {
                this.isShowPopupTemplate = isShow !== undefined ? isShow : !this.isShowPopupTemplate;
            },
            this
        );
    }

    mounted() {
        this.onEventBus();
    }

    created() {
        this.$bus.$on("on-update-table", this.onUpdateTable, this);
    }

    beforeDestroy() {
        this.$bus.$off("on-update-table", this.onUpdateTable, this);
    }

    getJsonStr(obj: any) {
        if (!obj) return "";
        const str = !isString(obj) ? JSON.stringify(obj) : obj;
        if (str?.length) {
            const strArr = str.split("\n");
            if (strArr?.length > 5) {
                return strArr.slice(0, 5).join("\n") + "\n ...";
            }
        }
        return str;
    }
}
