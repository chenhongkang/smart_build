import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep } from "lodash-es";

import "./index.scss";

interface BimFloorData {
    [key: string]: string;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export class BimControlPanel extends Vue {
    @Prop({ default: "" })
    public id!: string;

    @Prop({})
    public emap!: any;

    @Prop({})
    public showBIMControlPanel!: boolean;

    actionIndex: number = 0;
    layerID: string | null = null;
    elementID: string | null = null;
    buildingID: string | null = null;
    floorID: number | null = null;
    ActionType = [
        { value: 0, text: "弹开" },
        { value: 1, text: "裁剪" },
        { value: 3, text: "室内" }
    ];
    floors: BimFloorData[] = [];

    public mounted() {
        console.log("mounted!");
    }

    beforeDestroy() {
        this.clear();
    }

    clear(): void {
        this.emap.activeCommand(0);
    }

    @Watch("showBIMControlPanel", { immediate: true, deep: true })
    onShowBIMControlPanel(nv: any, ov: any) {
        this.emap.activeCommand(6, null, this.bimClickCallback);
    }

    public handleSlideChange(command: number) {
        this.floorID = this.floors.length - 1 - command;
        this.handleCommand(this.actionIndex, this.floorID);
    }

    public handleTypeChange(command: number) {
        this.actionIndex = command;
        this.handleCommand(this.actionIndex, this.floorID);
    }

    public handleCommand(command: number, floorID: number | null) {
        this.actionIndex = command;
        const action = this.ActionType[this.actionIndex];
        console.info("handleCommand:" + action?.value);
        this.emap.BimOperation(this.layerID, this.elementID, this.buildingID, floorID, action.value);
        const floorDetail = {
            buildingID: this.buildingID,
            floorID,
            actionName: this.ActionType[this.actionIndex]?.text,
            actionIndex: this.actionIndex
        };
        const parent = this.$parent as any;
        parent?.selectFloor(floorDetail);
    }

    // bim模型点击回调
    bimClickCallback(_floors: BimFloorData[], _layerID: string, _elementID: string, _buildingID: string, _current: number) {
        this.layerID = _layerID;
        this.elementID = _elementID;
        this.buildingID = _buildingID;
        this.floors = _floors.reverse();
        this.floorID = _current;
        this.handleCommand(this.actionIndex, _current);
    }
}
