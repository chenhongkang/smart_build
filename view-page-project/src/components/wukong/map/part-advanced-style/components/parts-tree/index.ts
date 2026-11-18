import { Vue, Component, Prop, Emit, Watch } from "vue-property-decorator";
import { cloneDeep, isEqual } from "lodash-es";
import "./index.scss";

//1：点、2：线、3：面
const partsTypeIcon: Map<number, string> = new Map([
    [1, "icon-dianbujian"],
    [2, "icon-xianbujian"],
    [3, "icon-mianbujian"]
]);

interface SearchOption {
    type: string | number;
    name: string;
}

const selectOptions: SearchOption[] = [
    {
        type: 0,
        name: "全部"
    },
    {
        type: 1,
        name: "点部件"
    },
    {
        type: 2,
        name: "线部件"
    },
    {
        type: 3,
        name: "面部件"
    }
];

export interface PartsChildren {
    subTypeName: string;
    subUniqueCode: string;
    phyLayerID: number;
    nums: number;
    geomType: number;
}

export interface PartsData {
    mainUniqueCode: string;
    mainTypeName: string;
    nums: number;
    childrens: PartsChildren[];
    isOpen?: boolean;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export class PartsTree extends Vue {
    @Prop({}) getResponse!: any;
    @Prop({ default: () => {} }) customPartsConfig!: object;
    @Prop({ default: () => -1 }) mapId!: any;

    partsData: PartsData[] = [];

    selectOptions: SearchOption[] = selectOptions;
    currentValue: PartsChildren | null = null;
    currentType: SearchOption | null = selectOptions[0];
    selectOpen: boolean = false;
    currentInput: string = "";
    initTree: boolean = false;

    @Emit()
    select(part: PartsChildren) {
        return part;
    }

    get emap() {
        return this.getResponse() ? this.getResponse()[0].emap : undefined;
    }

    @Watch("emap")
    onEmap(nv: any) {
        if (nv && this.initTree) this.getTreeData();
    }

    mounted() {
        this.getTreeData();
    }

    async getTreeData(geomtype?: number | string | null, subname?: string) {
        let params;
        const cb = (data: PartsData[]) => {
            this.partsData = data || [];
            this.partsData.forEach(d => {
                d.isOpen = false;
            });
            if (this.partsData.length > 0) this.partsData[0].isOpen = true;
        };
        if (!this.emap) return;
        this.initTree = true;
        const { serverURL, sceneId } = this.emap?.baseInfo;
        if (sceneId) {
            const res: any = await this.service.post(`${serverURL}/unity/gis/stat/querypartregionstat`, { sceneUid: sceneId });
            if (res.hasError) return;
            const data = res.result;
            const resData = data.map((item: any) => {
                const { mainUniqueCode, mainTypeName, num } = item.extraData;
                return {
                    mainUniqueCode,
                    mainTypeName,
                    nums: num,
                    childrens:
                        item.children && item.children.length > 0
                            ? item.children.map((cItem: any) => {
                                  const { subTypeName, geomType, num, subUniqueCode, phyLayerId } = cItem.extraData;
                                  return {
                                      subTypeName,
                                      geomType,
                                      subUniqueCode,
                                      phyLayerID: phyLayerId,
                                      nums: num
                                  };
                              })
                            : []
                };
            });
            cb(resData);
        } else if (this.emap?.getMainSubTypeTree) {
            params = {
                geomtype: geomtype ?? 0,
                subname: subname || "",
                orderfield: "SUB_UNIQUE_CODE",
                returntree: true,
                mapId: this.mapId,
                queryAll: true
            };
            this.emap.getMainSubTypeTree(params, cb);
        } else if (this.emap?.gisConfig) {
            params = {
                geomtype: geomtype ?? 0,
                subname: subname || "",
                orderfield: "SUB_UNIQUE_CODE",
                returntree: true,
                mapId: this.mapId
            };
            // 如果地图已经挂在了gisConfig属性
            let requestURL = this.emap?.gisConfig.serverURL;
            requestURL += "/home/gis/event/getspatialcontainstattree.htm";
            let res: any = await this.service.get(requestURL, { params });
            cb(res);
        } else {
            console.log("无gis配置项");
        }
    }

    partsTypeClass(type: number | string | null) {
        return partsTypeIcon.get(Number(type || 1));
    }

    treeClick(item: PartsChildren) {
        this.currentValue = item;
        this.select(item);
    }

    openTree(index: number) {
        const item = this.partsData[index];
        this.$set(this.partsData, index, { ...item, isOpen: !item.isOpen });
    }

    selectChange(option: SearchOption) {
        this.currentType = option;
        this.selectOpen = false;
        this.getTreeData(this.currentType.type, this.currentInput);
    }

    handleInput(e: any) {
        let value = e.target.value;
        if (value === this.currentInput) return;
        this.currentInput = value;
    }

    handleEnter() {
        this.getTreeData(this.currentType?.type, this.currentInput);
    }

    getPartGeomType(subUniqueCode: string) {
        for (const partData of this.partsData) {
            if (partData.childrens) {
                const { childrens } = partData;
                for (const item of childrens) {
                    if (isEqual(item.subUniqueCode, subUniqueCode)) {
                        return item.geomType;
                    }
                }
            }
        }

        return -1;
    }
}
