import { Vue, Component, Prop, Watch, Emit } from "vue-property-decorator";
import PartsPanelSelect from "./components/select";
import { getRgbaPointOne } from "@/common/utils/function";
import mock from "./mock.json";
import "./index.scss";
import { cloneDeep, debounce, merge, find, forEach } from "lodash-es";
import { message } from "ant-design-vue";
import axios from "axios";

const prefixCls: string = "egovamap-radio";
const regionTypeName: Map<number, string> = new Map([
    [1, "city"],
    [2, "district"],
    [3, "street"],
    [4, "community"],
    [5, "cell"]
]);

//区域图层用途ID
enum RegionUsageid {
    city = "3029",
    district = "3012",
    street = "3002",
    community = "3003",
    cell = "3004"
}

interface PartsChildren {
    geomType: any;
    subTypeName: string;
    subUniqueCode: string;
    phyLayerID: number;
    nums: number;
    select?: boolean;
}

export interface PartsData {
    mainUniqueCode: string;
    mainTypeName: string;
    nums: number;
    childrens: PartsChildren[];
    selectSize?: number; // 选中的图层，浅色模式用
}

interface Font {
    size: number; //字体大小
    color: number; //字体颜色
}

interface PartsStyle {
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
    mapId: number;
    showPartNum: boolean; // 是否显示部件数量: true:显示|false:不显示
    highlightColor: string; //高亮颜色  十六进制
    titleBgColor: string; //标题背景颜色
    bgStartColor: string; //背景渐变开始的颜色
    bgEndColor: string; //背景渐变结束的颜色
    regionBgColor?: string; // 区域栏颜色
    regionDownBgColor?: string; // 区域栏列表颜色
    regionSelectBgColor?: string; // 区域选中背景
    mainSubBgColor?: string; // 大类栏颜色
    mainSubBgSelectColor?: string; // 大类栏高亮颜色
    checkBoxBorderColor?: string; // 复选边框颜色
    titleFont: Font; // 标题的字体大小和颜色
    regionFont: Font; //区域的字体大小和颜色
    mainFont: Font; //大类的字体大小和颜色
    subFont: Font; //小类的字体大小和颜色
    closeBtn: any;
    selectedPromptBtn: boolean;
    searchBar: any;
    layerSelectionBar: any;
    bottomBtns?: {
        solid: {
            backgroundColor: string;
            color: string;
        };
        hollow: {
            backgroundColor: string;
            color: string;
            borderColor: string;
        };
    };
}

interface SearchResult {
    name: string; // 名称：区划名称或小类名称
    code: string; // 编码：区划编码或者小类编码
    text: string; // 文本显示
    subItem: PartsChildren;
    mainItem: PartsData;
}

export function getDefaultPanelStyle(theme = "deep") {
    if (theme === "deep") {
        return {
            offsetX: 200,
            offsetY: 100,
            width: 480,
            height: 800,
            selectedPromptBtn: false,
            highlightColor: "#3ea1c6ff",
            titleBgColor: "#237DB2",
            bgStartColor: "#1E3B69",
            bgEndColor: "#0D2338",
            titleFont: {
                size: 18,
                color: "#fff"
            },
            regionFont: {
                size: 14,
                color: "#fff"
            },
            mainFont: {
                size: 16,
                color: "#fff"
            },
            subFont: {
                size: 14,
                color: "#fff"
            },
            closeBtn: {
                show: true,
                color: "#fff"
            },
            searchBar: {
                background: "#00275199",
                defaultTextColor: "#FFFFFF",
                highlightColor: "#33E2FF",
                resultBackground: "#002751",
                selectBg: "#33e2ff66",
                selectColor: "#33E2FF"
            },
            layerSelectionBar: {
                active: false,
                background: "#00275199",
                defaultTextColor: "#FFFFFF",
                selectedColor: "#33e2ff66",
                highlightColor: "#33E2FF"
            }
        };
    }
    return {
        offsetX: 200,
        offsetY: 100,
        width: 480,
        height: 800,
        selectedPromptBtn: false,
        highlightColor: "#0095A2", // 浅色模式只小类编码高亮有效
        titleBgColor: "#F2F9F9",
        bgStartColor: "#E4F0F1",
        bgEndColor: "#E4F0F1",
        regionBgColor: "#ffffff80", // 区域栏颜色
        regionDownBgColor: "#F2F9F9", // 区域栏列表颜色
        regionSelectBgColor: "#4D4B6514", // 区域选中背景
        mainSubBgColor: "#ffffff80", // 大类栏颜色
        mainSubBgSelectColor: "#ffffff", // 大类栏颜色
        checkBoxBorderColor: "#4d4b6566", // 复选边框颜色
        titleFont: {
            size: 26,
            color: "#0095A2"
        },
        regionFont: {
            size: 16,
            color: "#4D4B65"
        },
        mainFont: {
            size: 18,
            color: "#0095A2"
        },
        subFont: {
            size: 16,
            color: "#0095A2"
        },
        closeBtn: {
            show: true,
            color: "#4D4B65"
        },
        searchBar: {
            background: "#ffffff80",
            defaultTextColor: "#4D4B65",
            highlightColor: "#4D4B65",
            resultBackground: "#F2F9F9",
            selectBg: "#4D4B6514",
            selectColor: "#4D4B65"
        },
        layerSelectionBar: {
            active: true,
            background: "#ffffff80",
            defaultTextColor: "#4D4B65",
            selectedColor: "#0095A2",
            highlightColor: "#FFFFFF"
        },
        bottomBtns: {
            solid: {
                backgroundColor: "#0095A2",
                color: "#FFFFFF"
            },
            hollow: {
                backgroundColor: "#F2F9F9",
                color: "#4D4B65",
                borderColor: "#4d4b6566"
            }
        }
    };
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { PartsPanelSelect }
};

@WithRender
@Component(componentOpts)
export default class WPartsXZPanel extends Vue {
    // @Prop({ default: () => [] }) partsData!: PartsData[];
    @Prop({
        default: () => getDefaultPanelStyle()
    })
    panelStyle!: PartsStyle;

    @Prop({}) developerSetting?: any;

    @Prop({}) emap!: any;

    //区域类型：1:市 | 2:区 | 3:街道
    @Prop({ default: 1 }) regionType!: number;
    @Prop({}) info!: any;

    //是否采用假数据展示
    @Prop({ default: false }) ismock!: boolean;

    currentSubType = "";
    currentSubTypeCache = "";
    themeStyle = "deep";
    currentValue: PartsChildren | null = null;
    currentMainType: string | null = null;
    currentCollapseCode: string | null = null; //当前展开
    needChildRegion: boolean = false;
    partsData: PartsData[] = [];
    partsDataCache: PartsData[] = [];
    region: any = null;
    initialFilter: boolean = false;
    regionShowAmount: number = 0;
    //区域下拉数据
    regionSelectData: any[] = [];
    projectRegionCode: string = "";
    hasInitFirstRegion: boolean = false; // 是否已经加载第一级行政区划
    enableMainUniqueCode: string | null = null; // 查询只显示的大类编码
    enableSubUniqueCode: string | null = null; // 查询显示小类编码
    externalOption: boolean = false; // 是否处于外部查询状态-行政区划
    lastMatchType: number = 0; // 最后一次匹配的级别
    drawType: "point" | "heatmap" | "cluster" = "point"; // 点部件展示形式点或热力
    searchValue: string = ""; // 部件搜索
    searchTypes = [
        { type: "Parts", label: "部件", placeholder: "请输入" },
        { type: "Region", label: "区划", placeholder: "请输入" }
    ];
    searchType = this.searchTypes[0]; // 部件搜索
    searchTypeEnable = false;
    searchResult: SearchResult[] = [];
    searchResultEnable = false;
    searchPlaceholder = "搜索部件类型";
    emptyPic = require("@/assets/images/none.svg");
    layerLoading = false; // 正在搜索
    limitRegion: boolean | string = false; // 限制匹配行政区划以上不可选
    limitRegionType: number = -1;

    isRegionLink: boolean = false; // 是否是聚类点击进入
    lastSelectedSub = [];
    partsRequestRevision = 0;
    regionRequestRevision = 0;
    subTypes: any[] | undefined = [];
    mainTypes: any[] | undefined = [];
    defaultCheckModel = {
        // 单选/多选模式指令
        single: true
    };
    isSelectRegion: boolean = false;

    get projectRegionType() {
        return this?.developerSetting?.projectRegionType || 0;
    }
    get resetButtonEnable() {
        return this?.developerSetting?.resetButtonEnable === false ? false : true;
    }
    get customizeRequest() {
        return (
            this?.developerSetting?.customizeRequest || {
                enableField: "",
                region: {
                    url: "",
                    params: {}
                },
                parts: {
                    url: "",
                    params: {}
                }
            }
        );
    }

    get customizeRequestEnable() {
        const globalPara = (window as any).globalPara;
        const enableField = this.customizeRequest?.enableField;

        if (!globalPara || !enableField) {
            return false;
        }

        return globalPara[enableField] === true;
    }

    get mapBaseInfo() {
        return this.emap?.baseInfo;
    }

    getRegionSelectData() {
        // 用来控制是否需要显示regionType为1的菜单，如果不显示，则自动请求数据并隐藏
        let projectRegionType = Number(this?.developerSetting?.projectRegionType);
        // 去掉type的限制
        if (projectRegionType > 4) {
            projectRegionType = 4;
        }

        // 用来控制regionSelectData中的placeholder文字
        let regionPlaceHolder = this?.developerSetting?.regionPlaceHolder;
        // 控制区域选择的情况，单元网格筛选是否显示
        let cellRegionSelect = this?.developerSetting?.enableRegionCell;

        let regionSelectData = [
            {
                regionType: 1,
                disabled: false,
                placeholder: regionPlaceHolder?.[1] && regionPlaceHolder[1] ? regionPlaceHolder[1] : "城",
                regionData: [],
                select: null, //用来记录每次选择区域的记录，后续使用场景为，删除回退时使用
                show: projectRegionType <= 1 ? true : false
            },
            {
                regionType: 2,
                disabled: true,
                placeholder: regionPlaceHolder?.[2] && regionPlaceHolder[2] ? regionPlaceHolder[2] : "区",
                regionData: [],
                select: null,
                show: projectRegionType <= 2 ? true : false
            },
            {
                regionType: 3,
                disabled: true,
                placeholder: regionPlaceHolder?.[3] && regionPlaceHolder[3] ? regionPlaceHolder[3] : "街",
                regionData: [],
                select: null,
                show: projectRegionType <= 3 ? true : false
            },
            {
                regionType: 4,
                disabled: true,
                placeholder: regionPlaceHolder?.[4] && regionPlaceHolder[4] ? regionPlaceHolder[4] : "社",
                regionData: [],
                select: null,
                show: projectRegionType <= 4 ? true : false
            }
        ];
        if (cellRegionSelect) {
            regionSelectData.push({
                regionType: 5,
                disabled: true,
                placeholder: regionPlaceHolder?.[5] && regionPlaceHolder[5] ? regionPlaceHolder[5] : "单元网格",
                regionData: [],
                select: null,
                show: projectRegionType <= 5 ? true : false
            });
        }

        this.regionShowAmount = regionSelectData.filter(a => a.show).length;
        this.regionSelectData = regionSelectData;
    }

    beforeDestroy() {
        this.partsRequestRevision++;
        this.regionRequestRevision++;
    }

    mounted() {
        this.projectRegionCode = this?.developerSetting?.projectRegionCode || "";
        this.currentSubType = this.developerSetting?.defaultSubField || "";
        this.themeStyle = this.developerSetting?.themeStyle || "deep";
        this.isRegionLink = this.developerSetting?.isRegionLink || false;
        if (this.themeStyle !== "deep") {
            this.changePointType("cluster");
        }
        this.initMock(this.ismock);
        //获取区域下拉初始数据的一些状态
        this.getRegionSelectData();
        if (!this.emap) return;
        //查询初始区域数据
        this.getRegionData(0, 1);
        //查询初始全部数据(未设置初始区县的情况下)
        this.projectRegionType <= 1 && this.getInitPartsData();
        this.$bus.$on(
            "part-passive-interactive",
            (params: { regionCode?: string; mainCode?: string; subCode?: string; subTypes?: any[]; regionType?: number; mainTypes?: any[] }) => {
                this.partPassiveInteractive(params);
            },
            this
        );
        // 监听聚类下钻方法
        this.$bus.$on(
            "cluster-region-click",
            (params: { regionName: string; regionType: number }) => {
                this.clusterRegionClick(params);
            },
            this
        );
    }

    @Watch("region", { immediate: true, deep: true })
    onRegion() {
        this.cancelSelect();
    }

    @Watch("ismock")
    onIsMock(nv: boolean) {
        this.initMock(nv);
    }

    @Watch("searchValue")
    onSearchValue(nv: string) {
        if (!this.searchValue.trim()) {
            this.searchResultEnable = false;
            this.searchResult = [];
            return;
        }
        this.partsTreeSearchDebounce();
    }

    @Emit()
    selected(parts: any, region: any, visible = true) {
        return { parts, region, visible };
    }

    @Emit("regionSelected")
    @Emit("region-selected")
    regionSelected(region: any) {
        return { ...region };
    }

    @Emit()
    cancel() {
        //
    }

    @Emit()
    close() {
        //
    }

    @Emit()
    change(type: string, only = false) {
        return { type, only };
    }

    @Emit("showPopup")
    showPopup(type: string) {
        const subList: any = [];
        this.partsData.forEach(mainItem => {
            if (mainItem.selectSize) {
                mainItem.childrens.forEach(subItem => {
                    if (subItem.select) {
                        subList.push({ ...subItem, mainUniqueCode: mainItem.mainUniqueCode, mainTypeName: mainItem.mainTypeName });
                    }
                });
            }
        });
        const data = { ...this.region, subList };
        data.currentSubType = this.currentSubType;
        return { type, data };
    }

    get pointClickEnable() {
        if (!this.region || this.region?.regionType < 4) {
            return false;
        }
        return true;
    }

    get CheckBoxBorderColor() {
        return this.panelStyle?.checkBoxBorderColor;
    }

    get bottomBtns() {
        return this.panelStyle?.bottomBtns;
    }

    get orderFiled() {
        return this.developerSetting?.orderFiled;
    }

    get selectSubList() {
        const subList: any = [];
        this.partsData.forEach(mainItem => {
            if (mainItem.selectSize) {
                mainItem.childrens.forEach(subItem => {
                    if (subItem.select) {
                        subList.push({ ...subItem, mainUniqueCode: mainItem.mainUniqueCode, mainTypeName: mainItem.mainTypeName });
                    }
                });
            }
        });
        return subList;
    }

    changePointType(type: "point" | "heatmap" | "cluster") {
        if (type === "cluster" && this.clusterDisabled) return;
        if (type === "point" && this.scatterPointDisabled) {
            message.warn(`超出散点的类型数量，目前限制为${this.subTypeNumberLimit}个，请减少选择的类型或者切换为聚类显示！`, 5);
            return;
        }
        if (this.drawType === type) {
            return;
        }
        this.drawType = type;
        this.change(type);
    }

    partsTreeSearchDebounce = debounce(this.search, 600, { leading: false, trailing: true });

    search() {
        if (this.searchType.type === "Parts") {
            this.partsTreeSearch(true);
        } else {
            this.regionSearch();
        }
    }

    partsTreeSearch(visible = false) {
        const searchKey = this.searchValue.trim();
        if (!searchKey) {
            this.searchResultEnable = false;
            this.searchResult = [];
            return;
        }
        if (this.searchType.type !== "Parts") {
            return;
        }
        const filteData = [];
        for (const mainItem of this.partsData) {
            const childrens = mainItem.childrens || [];
            for (const subItem of childrens) {
                if (subItem.subTypeName.includes(searchKey) || subItem.subUniqueCode === searchKey) {
                    filteData.push({
                        name: subItem.subTypeName,
                        code: subItem.subUniqueCode,
                        text: `${subItem.subTypeName}(${subItem.nums})`,
                        subItem,
                        mainItem
                    });
                }
            }
        }
        this.searchResult = filteData;
        this.searchResultEnable = visible;
    }

    async regionSearch() {
        const { serverURL, sceneId } = this.mapBaseInfo;
        const searchKey = this.searchValue.trim();
        if (!searchKey) {
            this.searchResultEnable = false;
            this.searchResult = [];
            return;
        }

        const params: any = {
            regionName: searchKey,
            sceneUid: sceneId
        };
        let url = `${serverURL}/unity/gis/region/getseniorregionbykeywords?regionName=${params.regionName}&sceneUid=${params.sceneUid}`;
        const res: any = await this.service.get(url);
        if (res.hasError) return;
        this.searchResultEnable = true;
        const filteData: any = [];
        res.result.forEach((element: any) => {
            filteData.push({ name: element.name, code: element.code, text: element.name });
        });
        this.searchResult = filteData;
    }
    searchFocus() {
        if (this.searchResult.length > 0) {
            this.searchResultEnable = true;
        }
    }

    searchBlur() {
        this.searchResultEnable = false;
    }

    searchResultClick(item: SearchResult) {
        if (this.searchType.type === "Parts") {
            this.searchResultEnable = false;
            this.currentCollapseCode = (<PartsData>item.mainItem).mainUniqueCode;
            if (this.themeStyle === "deep") {
                if (this.currentValue?.subUniqueCode === (<PartsChildren>item.subItem).subUniqueCode) {
                    return;
                }
                this.select(<PartsChildren>item.subItem, <PartsData>item.mainItem);
            } else {
                const subItem = item.subItem;
                if (!subItem.select) {
                    subItem.select = true;
                    const mainItem = item.mainItem;
                    mainItem.selectSize = mainItem.selectSize ? mainItem.selectSize + 1 : 1;
                }
            }
        } else {
            // 跳转行政区划
            this.setSelectRegion(item.code);
        }
    }

    serchTypeClick(item: { type: string; label: string; placeholder: string }) {
        if (this.searchType.type === item.type) {
            return;
        }
        this.searchType = item;
        this.searchTypeEnable = false;
        this.searchValue = "";
    }

    dealPartData(data: PartsData[]) {
        data.forEach(mainItem => {
            if (!mainItem.mainUniqueCode) {
                mainItem.mainUniqueCode = mainItem.mainTypeName;
            }
            mainItem.selectSize = 0;
        });
    }
    searchTypeEnableChange(visible: boolean) {
        this.searchTypeEnable = visible;
    }

    collapseChange(item: PartsData) {
        if (this.currentCollapseCode === item.mainUniqueCode) this.currentCollapseCode = null;
        else this.currentCollapseCode = item.mainUniqueCode;
    }

    cancelSelect(item?: PartsChildren) {
        this.currentValue = null;
        this.currentMainType = null;
        this.cancel();
    }

    select(item: PartsChildren, patrsItem: PartsData) {
        if (this.currentValue?.subUniqueCode == item.subUniqueCode) {
            this.cancelSelect(item);
            return;
        }
        this.currentValue = item;
        this.currentMainType = patrsItem.mainUniqueCode;
        const { mainUniqueCode, mainTypeName } = patrsItem;
        this.selected({ mainUniqueCode, mainTypeName, ...this.currentValue }, this.region);
    }
    // 多选切换
    toggleModel() {
        if (!this.defaultCheckModel.single) {
            for (const mainItem of this.partsData) {
                const childrens = mainItem.childrens || [];
                mainItem.selectSize = 0;
                for (const subItem of childrens) {
                    if (subItem.subTypeName || subItem.subUniqueCode) {
                        subItem.select = false;
                    }
                }
            }
        }
        this.cancelSelect();
        this.defaultCheckModel.single = !this.defaultCheckModel.single;
    }

    selectDeepAll(evt: any, patrsItem: PartsData) {
        const lis = [...evt.currentTarget.parentElement.parentElement.children[2].children];
        lis.forEach(li => {
            li.children[0].children[0].children[0].style.display = "block";
            li.children[0].children[0].classList.add("custom-check-box-bg");
        });
        if (patrsItem.selectSize === patrsItem.childrens.length) {
            return;
        } else {
            patrsItem.childrens.forEach(item => {
                item.select = true;
            });
            patrsItem.selectSize = patrsItem.childrens.length;
        }
        this.selectedParts(true);
    }

    clearDeepAll(evt: any, patrsItem: PartsData) {
        const lis = [...evt.currentTarget.parentElement.parentElement.children[2].children];
        lis.forEach(li => {
            li.children[0].children[0].children[0].style.display = "none";
            li.children[0].children[0].classList.remove("custom-check-box-bg");
        });
        if (patrsItem.selectSize === 0) {
            return;
        } else {
            patrsItem.childrens.forEach(item => {
                item.select = false;
            });
            patrsItem.selectSize = 0;
        }
        this.selectedParts(true);
    }

    selectDeepMulti(evt: any, item: PartsChildren, patrsItem: PartsData) {
        item.select = !item.select;
        if (item.select) {
            evt.currentTarget.children[0].classList.add("custom-check-box-bg");
            evt.currentTarget.children[0].children[0].style.display = "block";
        } else {
            evt.currentTarget.children[0].classList.remove("custom-check-box-bg");
            evt.currentTarget.children[0].children[0].style.display = "none";
        }
        let size = 0;
        patrsItem.childrens.forEach(item => {
            if (item.select) {
                size++;
            }
        });
        patrsItem.selectSize = size;
        this.selectedParts(true);
    }

    selectMuilt(item: PartsChildren, patrsItem: PartsData) {
        item.select = !item.select;
        let size = 0;
        patrsItem.childrens.forEach(item => {
            if (item.select) {
                size++;
            }
        });
        patrsItem.selectSize = size;
        this.selectedParts(false);
    }

    selectAllChange(patrsItem: PartsData) {
        if (patrsItem.selectSize === patrsItem.childrens.length) {
            patrsItem.childrens.forEach(item => {
                item.select = false;
            });
            patrsItem.selectSize = 0;
        } else {
            patrsItem.childrens.forEach(item => {
                item.select = true;
            });
            patrsItem.selectSize = patrsItem.childrens.length;
        }
        this.selectedParts(false);
    }

    async getRegionData(pRegionCode: number | string, regionType: number) {
        const revision = ++this.regionRequestRevision;
        const params = {
            regionCode: pRegionCode == 0 ? "" : pRegionCode,
            needChildRegion: this.needChildRegion
        };
        const cb = ([{ regionList }]: { regionList: any[] }[]) => {
            if (revision !== this.regionRequestRevision) return;
            let data: any = [];
            if (regionList && regionList.length > 0) data = [...regionList];
            this.$set(this.regionSelectData, regionType - 1, {
                ...this.regionSelectData[regionType - 1],
                regionData: data,
                disabled: data.length === 0,
                ...(data.length === 0 ? { select: null } : {})
            });
            if (data.length === 0) {
                const child = (this.$refs?.[`regionSelect${regionType}`] as Array<any>)?.[0];
                child?.clearMethod();
                return;
            }
            if (pRegionCode === 0) {
                this.hasInitFirstRegion = true;
            }
            // 如果高级配置里面指定了projectRegionType，那么默认将上一级得数据填充到regionSelectData中得对应项内
            let curRegionType = data[0]?.regionType;
            let projectRegionType = Number(this.projectRegionType);
            let matchType = projectRegionType;
            if (this.projectRegionCode) {
                const matchCodeLength = Math.floor(this.projectRegionCode.length / 3);
                // 默认填充的数据由传入的code长度决定
                matchType = Math.max(matchType, matchCodeLength + 1);
            }
            if (curRegionType < matchType) {
                let childName = `regionSelect${curRegionType}`;
                let child = (this.$refs[childName] as Array<any>)[0];
                let macthRegion = null;
                if (this.projectRegionCode) {
                    const endIndex = 3 * curRegionType;
                    const matchCode = this.projectRegionCode.substring(0, endIndex);
                    // 初次加载才选择默认区域，后面则不默认选择
                    if (curRegionType >= Math.floor(this.projectRegionCode.length / 3)) {
                        this.externalOption = false;
                        this.projectRegionCode = "";
                    }
                    let macthRegions = data.filter((region: { regionCode: string }) => {
                        const regionCodeCache = region.regionCode.substring(0, endIndex); // 兼容现场市级regioncode是6位。
                        return regionCodeCache === matchCode;
                    });
                    if (macthRegions.length > 0) macthRegion = macthRegions[0];
                    else if (curRegionType > projectRegionType) {
                        this.externalOption = false;
                        return; // 错误的code 此时又不大于设置的长度则返回
                    }
                }
                if (macthRegion) {
                    this.lastMatchType = curRegionType;
                    this.setLimitRegionType(curRegionType);
                    child.change(macthRegion);
                }
            }
        };

        if (this?.customizeRequestEnable && this.customizeRequest?.region?.url) {
            // 外部设置的接口
            const regionParams = {
                regionCode: params.regionCode,
                ...this.customizeRequest.region.params
            };
            const res: any = await axios.get(this.customizeRequest?.region?.url, { params: regionParams });
            if (!res || res.data?.hasError || !res.data?.result) {
                console.error("访问接口失败！", res.message);
                return;
            }
            cb([res.data.result]);
        } else {
            const { serverURL, sceneId } = this.mapBaseInfo;
            const params: any = {
                sceneUid: sceneId
            };
            if (pRegionCode !== 0) {
                params.regionCode = pRegionCode;
                params.regionType = regionType - 1;
            }
            let url = `${serverURL}/unity/gis/region/getsubregionbycode?`;
            url += Object.entries(params)
                .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value as string)}`)
                .join("&");
            const res: any = await this.service.get(url);
            if (res.hasError) return;
            const resData = res.result.map((item: any) => {
                const { coordinateX, coordinateY, code, name, type } = item;
                return {
                    coordinateX: coordinateX ? coordinateX : 0,
                    coordinateY: coordinateY ? coordinateY : 0,
                    regionCode: code,
                    regionName: name,
                    regionType: type
                };
            });
            cb([{ regionList: resData }]);
        }
    }

    sortByExtraIdArray(objects: PartsData[]) {
        const idOrder = new Map();
        this.mainTypeOrder.forEach((id: string, index: number) => {
            idOrder.set(id, index);
        });

        return [...objects].sort((a, b) => {
            const aInExtra = idOrder.has(a.mainUniqueCode);
            const bInExtra = idOrder.has(b.mainUniqueCode);

            if (aInExtra && bInExtra) {
                return idOrder.get(a.mainUniqueCode) - idOrder.get(b.mainUniqueCode);
            } else if (aInExtra) {
                return -1;
            } else if (bInExtra) {
                return 1;
            } else {
                return 0;
            }
        });
    }

    async getPartsData(regionCode: number | string, regionType: number) {
        const revision = ++this.partsRequestRevision;
        const { sceneId } = this.emap?.baseInfo;
        let params: any = {
            sceneUid: sceneId,
            regionCode
        };
        if (this.mapId) params.themeId = this.mapId;
        if (this.currentSubType) {
            params.extendparam = this.currentSubType;
            this.currentSubTypeCache = this.currentSubType;
        }
        let cb = (data: PartsData[]) => {
            if (revision !== this.partsRequestRevision) return;
            if (this.mainTypeOrder.length > 0) {
                data = this.sortByExtraIdArray(data);
            }
            this.lastSelectedSub = this.selectSubList; // 缓存上次选中的小类
            let dataCache = data || [];
            if (this.subTypes?.length) {
                dataCache = this.getPartsDataBySubTypes(this.subTypes, dataCache);
            } else if (this.mainTypes?.length) {
                dataCache = this.getPartsDataByMainTypes(this.mainTypes, dataCache);
            }
            this.dealPartData(dataCache);
            this.partsDataCache = cloneDeep(dataCache);
            if (this.enableMainUniqueCode) {
                dataCache = dataCache.filter(a => {
                    return a.mainUniqueCode == this.enableMainUniqueCode;
                });
                if (!this.externalOption && (this.lastMatchType === 0 || this.lastMatchType === regionType)) {
                    this.enableMainUniqueCode = null; // 只外部逻辑显示大类
                    this.lastMatchType = 0;
                }
            }
            this.partsData = dataCache;
            this.partsTreeSearch();

            // 聚类点击
            if (this.isRegionLink) this.loadRegionAndQuery();
        };
        if (this?.customizeRequestEnable && this.customizeRequest?.parts?.url) {
            const partsParmas = { ...params, ...this.customizeRequest?.parts?.params };
            const res: any = await axios.get(this.customizeRequest.parts.url, { params: partsParmas });
            if (!res || res.data?.hasError || !res.data.result) {
                console.error("获取信息失败！", res.message);
                return;
            }
            cb(res.data.result);
        } else {
            cb(await this.getPartsStat(regionCode));
        }
    }
    getPartsDataBySubTypes(subTypes: any[], data: PartsData[]) {
        let tempPartDatas = [];
        for (const partData of data) {
            const tempPartData = { ...partData };
            let isMatched = false;
            tempPartData.childrens = [];
            tempPartData.nums = 0;
            for (const children of partData.childrens) {
                for (const subTypeName of subTypes) {
                    if (subTypeName === children.subTypeName || subTypeName === children.subUniqueCode) {
                        tempPartData.childrens.push(children);
                        tempPartData.nums += children.nums;
                        isMatched = true;
                        break;
                    }
                }
            }
            if (isMatched) tempPartDatas.push(tempPartData);
        }
        return tempPartDatas;
    }

    getPartsDataByMainTypes(mainTypes: any[], data: PartsData[]) {
        let tempPartDatas = [];
        for (const partData of data) {
            const tempPartData = { ...partData };
            let isMatched = false;
            for (const mainTypeName of mainTypes) {
                if (mainTypeName === partData.mainTypeName || mainTypeName === partData.mainUniqueCode) {
                    isMatched = true;
                    break;
                }
            }
            if (isMatched) tempPartDatas.push(tempPartData);
        }
        return tempPartDatas;
    }

    async getInitPartsData() {
        const revision = ++this.partsRequestRevision;
        const { sceneId } = this.emap?.baseInfo;
        let params: any = {
            sceneUid: sceneId
        };
        if (this.mapId) params.themeId = this.mapId;
        let cb = (data: PartsData[]) => {
            if (revision !== this.partsRequestRevision) return;
            if (this.mainTypeOrder.length > 0) {
                data = this.sortByExtraIdArray(data);
            }
            let dataCache = data || [];
            if (this.subTypes?.length) {
                dataCache = this.getPartsDataBySubTypes(this.subTypes, dataCache);
            } else if (this.mainTypes?.length) {
                dataCache = this.getPartsDataByMainTypes(this.mainTypes, dataCache);
            }
            this.dealPartData(dataCache);
            this.partsDataCache = cloneDeep(dataCache);
            this.partsData = dataCache;
            this.partsTreeSearch();
        };
        if (this.currentSubType) {
            params.extendparam = this.currentSubType;
            this.currentSubTypeCache = this.currentSubType;
        }
        if (this?.customizeRequestEnable && this.customizeRequest?.parts?.url) {
            const partsParmas = { ...params, ...this.customizeRequest?.parts?.params };
            const res: any = await axios.get(this.customizeRequest?.parts?.url, { params: partsParmas });
            if (!res || res.data?.hasError || !res.data.result) {
                console.error("获取信息失败！", res.message);
                return;
            }
            cb(res.data.result);
        } else {
            cb(await this.getPartsStat());
        }
    }

    async getPartsStat(regionCode?: string | number) {
        const { serverURL, sceneId } = this.emap?.baseInfo;
        const params: any = {
            sceneUid: sceneId
        };
        if (this.mapId) params.themeId = this.mapId;
        if (regionCode) {
            params.regionCode = regionCode;
        }
        const res: any = await this.service.post(`${serverURL}/unity/gis/stat/querypartregionstat`, params);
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
        return resData;
    }

    // 如果开启单元网格的区域筛选则最后一级为第五级
    get lastLevel() {
        return this?.developerSetting?.enableRegionCell ? 5 : 4;
    }

    selectChange(region: { regionName: string; regionCode: number | string; coordinateX: number; coordinateY: number }, item: { regionType: number }, regionSOptsIdx: number) {
        // 切到末级也要使先前的下级区划请求失效。
        this.regionRequestRevision++;
        this.region = region;
        // hth 触发部件图层的区域选择函数
        if (!this.externalOption) {
            this.regionSelected(region);
        }

        //记录每一级的选中
        this.$set(this.regionSelectData, regionSOptsIdx, { ...this.regionSelectData[regionSOptsIdx], select: region });
        // 如果有必要，进行zoom操作
        if (this.developerSetting?.regionZoomSetting?.[item.regionType]?.zoom) {
            const { coordinateX, coordinateY } = region;
            let level = this.developerSetting.regionZoomSetting[item.regionType]?.level;
            if (level === undefined) level = 10;
            if (coordinateX && coordinateY && coordinateX !== 0 && coordinateY !== 0) {
                this.emap.centerAndZoom(coordinateX, coordinateY, level, undefined, undefined, { auto: false });
            }
        }
        if (item.regionType == this.lastLevel) {
            this.getPartsData(region.regionCode, item.regionType);
            return;
        }
        let type = item.regionType;
        while (type < this.lastLevel) {
            type++;
            //调用Select组件的删除
            (this.$refs[`regionSelect${type}`] as Array<any>)[0].clearMethod();
            this.$set(this.regionSelectData, type - 1, { ...this.regionSelectData[type - 1], regionData: [], select: null, disabled: true });
        }

        this.needChildRegion = true;
        this.getRegionData(region.regionCode, item.regionType + 1);
        if (item.regionType >= Number(this.projectRegionType) - 1) this.getPartsData(region.regionCode, item.regionType);
    }

    regionClear(regionType: number) {
        this.regionRequestRevision++;
        if (regionType > 0) this.$set(this.regionSelectData, regionType - 1, { ...this.regionSelectData[regionType - 1], select: null });
        let type = regionType;
        while (type < this.lastLevel) {
            type++;
            //调用Select组件的删除
            (this.$refs[`regionSelect${type}`] as Array<any>)[0].clearMethod();
            this.$set(this.regionSelectData, type - 1, { ...this.regionSelectData[type - 1], regionData: [], select: null, disabled: true });
        }
        //计算当前应当回退的区域值
        let curRegionSelect: any = regionType - 2 > -1 ? this.regionSelectData[regionType - 2] : null;
        if (curRegionSelect) this.region = curRegionSelect.select;
        else this.region = null;

        // hth 当部件目录树区域选择中点击x按钮取消某个区域选择时，触发该事件
        this.regionSelected(this.region);
        // 回退的区域可能select不显示，但是实际数据存在。判断是否存在，存在则查存在区域，反之则查所有数据
        if (this.region) {
            this.getPartsData(this.region.regionCode, regionType - 1);
        } else this.getInitPartsData();
    }

    initMock(ismock: boolean) {
        if (!ismock) return;
        this.partsData = mock;
        this.currentValue = this.partsData[0].childrens[0];
        this.currentCollapseCode = this.partsData[0].mainUniqueCode;
    }

    get currentValues() {
        return this.currentValue ? [this.currentValue] : [];
    }

    get wrapClasses() {
        return (item: PartsChildren) => [
            `${prefixCls}-warpper`,
            {
                [`${prefixCls}-warpper-checked`]: this.currentValue?.subUniqueCode === item?.subUniqueCode
            }
        ];
    }

    get radioClasses() {
        return (item: PartsChildren) => [
            `${prefixCls}`,
            {
                [`${prefixCls}-checked`]: this.currentValue?.subUniqueCode === item?.subUniqueCode
            }
        ];
    }

    get innerClasses() {
        return `${prefixCls}-inner`;
    }

    get inputClasses() {
        return `${prefixCls}-input`;
    }

    get isChecked() {
        return (item: PartsChildren) => this.currentValue?.subUniqueCode === item?.subUniqueCode;
    }

    get panel() {
        const { width, height, highlightColor, mainSubBgColor, regionBgColor, mainSubBgSelectColor } = this.panelStyle;
        const customColor = getRgbaPointOne(highlightColor, 0.2);
        return {
            width: width + "px",
            height: height + "px",
            "--theme-color": highlightColor,
            "--custom-color": customColor,
            "--region-bg-color": regionBgColor || customColor,
            "--main-sub-color": mainSubBgColor || customColor,
            "--main-select-sub-color": mainSubBgSelectColor || highlightColor
        };
    }

    get title() {
        const { titleBgColor, titleFont } = this.panelStyle;
        const { size, color } = titleFont;
        return {
            backgroundColor: titleBgColor,
            fontSize: size + "px",
            color: color,
            height: size * 2 + 4 + "px",
            lineHeight: size * 2 + 4 + "px"
        };
    }

    get mainTitle() {
        const { mainFont } = this.panelStyle;
        return {
            fontSize: mainFont?.size + "px",
            color: mainFont.color,
            height: mainFont?.size * 2 + 8 + "px",
            lineHeight: mainFont?.size * 2 + 8 + "px"
        };
    }

    get subTitle() {
        const { subFont } = this.panelStyle;
        let lineHeight = subFont?.size * 2.5 + "px";
        if (this.themeStyle === "shallow") {
            lineHeight = subFont?.size + 6 + "px";
        }
        return {
            fontSize: subFont?.size + "px",
            color: subFont?.color,
            lineHeight
        };
    }

    get regionStyle() {
        return this.panelStyle.regionFont;
    }

    get regionHeight() {
        let height = this.regionStyle.size * 2.5 + "px";
        if (this.themeStyle === "shallow") {
            height = "40px";
        }
        return height;
    }

    get selectStyle() {
        const { width, highlightColor, bgStartColor, bgEndColor, regionDownBgColor, regionSelectBgColor } = this.panelStyle;
        let strokeColor = highlightColor;
        if (this.themeStyle === "shallow") {
            strokeColor = "rgba(0,0,0,0)";
        }
        return {
            strokeColor: strokeColor,
            startColor: regionDownBgColor || bgStartColor,
            endColor: regionDownBgColor || bgEndColor,
            regionSelectBgColor: regionSelectBgColor || highlightColor,
            width: (width - 23) / this.regionShowAmount,
            height: 184,
            ...this.regionStyle,
            fontSize: this.regionStyle?.size
        };
    }

    get bgLinear() {
        const { bgStartColor, bgEndColor } = this.panelStyle;
        return {
            backgroundImage: `linear-gradient(0deg, ${bgEndColor}, ${bgStartColor})`
        };
    }

    get searchStyle() {
        const { background, defaultTextColor } = this.panelStyle?.searchBar;
        return {
            backgroundColor: background,
            border: this.themeStyle === "deep" ? `0.8px solid #33e2ff4d` : "0",
            color: defaultTextColor,
            "--placeholder-color": getRgbaPointOne(defaultTextColor, 0.6)
        };
    }

    get searchBarHighLightColor() {
        return this.panelStyle?.searchBar?.highlightColor;
    }

    get layerSelectStyle() {
        const { background, defaultTextColor } = this.panelStyle?.layerSelectionBar;
        return {
            backgroundColor: background,
            border: this.themeStyle === "deep" ? `0.8px solid #33e2ff4d` : "0",
            color: defaultTextColor
        };
    }

    get layerDefaultColor() {
        const { defaultTextColor } = this.panelStyle?.layerSelectionBar;
        return defaultTextColor;
    }

    get layerSelectHightStyle() {
        const { selectedColor, highlightColor } = this.panelStyle?.layerSelectionBar;
        return {
            backgroundColor: selectedColor,
            color: highlightColor
        };
    }

    get layerHighlightColor() {
        return this.panelStyle?.layerSelectionBar?.highlightColor;
    }

    get buttonText() {
        return this.developerSetting?.buttonText?.text;
    }

    get showPanel() {
        return this.developerSetting?.buttonText?.showPanel;
    }

    get mainTypeOrder() {
        return this.developerSetting?.mainTypeOrder || [];
    }

    // 散点小类数量最大配置(默认最大为10)，并限制最小为1
    get subTypeNumberLimit() {
        const limit = this.developerSetting?.subTypeNumberLimit;
        return Math.max(typeof limit === "number" ? limit : Number(limit || 10), 1);
    }

    // 获取自动散点的级别
    get scatterPointRegionType() {
        return this.developerSetting?.scatterPointRegionType || 4;
    }

    get scatterPointDisabled() {
        return this.selectSubList.length > this.subTypeNumberLimit && (this.region?.regionType || 0) < this.scatterPointRegionType;
    }

    get clusterDisabled() {
        return (this.region?.regionType || 0) >= 5;
    }

    // 下拉框背景样式
    get searchResultStyle() {
        const defaultSearchStyle = getDefaultPanelStyle(this.themeStyle).searchBar;
        const { resultBackground, defaultTextColor } = merge(defaultSearchStyle, this.panelStyle?.searchBar);
        return {
            backgroundColor: resultBackground,
            color: defaultTextColor
        };
    }

    // 下拉框选择的样式
    get searchBarHightStyle() {
        const defaultSearchStyle = getDefaultPanelStyle(this.themeStyle).searchBar;
        const { selectBg, selectColor } = merge(defaultSearchStyle, this.panelStyle?.searchBar);
        return {
            "--search-result-bgcolor": selectBg,
            "--search-result-color": selectColor
        };
    }
    get closeBtn() {
        return this.panelStyle?.closeBtn;
    }

    get mapId() {
        const { mapId } = this.panelStyle;
        return mapId;
    }

    get showPartNum() {
        return this.panelStyle?.showPartNum;
    }

    get visibleParams() {
        return { selectedPromptBtn: this.panelStyle?.selectedPromptBtn, layerSelectBarEnable: this.panelStyle?.layerSelectionBar?.active };
    }

    // 开关多选/单选
    get itemCheckModel() {
        return this.defaultCheckModel;
    }

    // 部件图层树被动交互
    partPassiveInteractive(params: {
        regionCode?: string;
        mainCode?: string;
        subCode?: string;
        subType?: string;
        limitRegion?: boolean | string;
        subTypes?: any[];
        regionType?: number;
        mainTypes?: any[];
    }) {
        if (!params) {
            return;
        }
        const { regionCode, mainCode, subCode, subType, limitRegion, subTypes, regionType, mainTypes } = params;
        this.subTypes = subTypes;
        this.mainTypes = mainTypes;
        this.enableMainUniqueCode = mainCode || null;
        this.enableSubUniqueCode = subCode || null;
        this.currentCollapseCode = this.enableMainUniqueCode;
        this.currentSubType = subType || "";
        this.currentSubType = subType || "";
        this.limitRegion = false;
        if (limitRegion === true || limitRegion === "true") {
            this.limitRegion = true;
        }
        if (!regionCode && (subTypes || mainTypes)) {
            this.getInitPartsData();
        }
        if (regionCode) {
            if (regionType && (subTypes || mainTypes)) {
                if (this.isSelectRegion) this.getPartsData(regionCode, regionType);
                if (!this.isSelectRegion) {
                    this.projectRegionCode = regionCode;
                    this.needChildRegion = false;
                    this.getRegionData(regionCode, regionType + 1);
                    this.isSelectRegion = true;
                }
                return;
            }
            if (this.region && this.region.regionCode === regionCode) {
                this.selectMainParts();
                this.limitRegionType = this.limitRegion ? this.region.regionType : -1;
                return;
            }

            this.externalOption = true;
            if (this.hasInitFirstRegion) {
                this.setSelectRegion(regionCode);
            } else {
                setTimeout(() => {
                    this.projectRegionCode = regionCode;
                    this.needChildRegion = false;
                    this.getRegionData(0, 1);
                }, 200);
            }

            return;
        }

        // 没传regioncode，只筛选
        if (mainCode) {
            this.selectMainParts();
            return;
        }

        if (subType !== undefined) {
            if (this.currentSubType !== this.currentSubTypeCache) {
                // 需重新加载数据
                if (this.region) {
                    this.getPartsData(this.region.regionCode, this.region.regionType);
                } else {
                    this.getInitPartsData();
                }
            }
            return;
        }

        if (subCode) {
            this.cancelSelect();
            this.selectParts();
        }
    }

    // 部件聚类点击下钻
    clusterRegionClick(params: { regionName: string; regionType: number; regionCode?: string | number; x?: number; y?: number }) {
        const { regionName, regionType, regionCode, x, y } = params;
        const regionTypeInfo = find(this.regionSelectData, (item: any) => item.regionType === regionType);
        if (!regionTypeInfo) return;
        const regionInfo = find(regionTypeInfo.regionData, (item: any) => {
            if (regionCode !== undefined && regionCode !== null) return String(item.regionCode) === String(regionCode);
            if (item.regionName !== regionName) return false;
            if (Number.isFinite(x) && Number.isFinite(y)) return Math.abs(Number(item.coordinateX) - Number(x)) < 1e-8 && Math.abs(Number(item.coordinateY) - Number(y)) < 1e-8;
            return true;
        });
        if (!regionInfo) return;
        // 先确定展示类型，等待新区划目录返回并恢复勾选后再上图。
        this.isRegionLink = true;
        // 如果到达指定的散点区域级别则自动散点
        if (regionType >= this.scatterPointRegionType || regionType >= 5) {
            this.drawType = "point";
            this.change(this.drawType, true);
        }
        this.selectRegionNode(regionInfo, true);
    }

    loadRegionAndQuery() {
        // 加载默认选中的data
        forEach(this.lastSelectedSub, (item: PartsChildren) => {
            for (let index = 0; index < this.partsData.length; index++) {
                const subData = this.partsData[index].childrens;
                if (subData && subData.length === 0) continue;
                for (let i = 0; i < subData.length; i++) {
                    if (subData[i].phyLayerID === item.phyLayerID) {
                        subData[i].select = true;
                        (<number>this.partsData[index].selectSize)++;
                    }
                }
            }
        });
        // 落点
        // 自动查询不能被按钮的 250ms 节流丢弃。
        this.selectedParts();
    }

    // 根据regioncode，设置区域选择默认选项
    setSelectRegion(regionCodeMsg: string) {
        this.lastMatchType = 0;
        let regionCode = regionCodeMsg;
        let matchCodeLength = Math.floor(regionCode.length / 3);
        if (matchCodeLength === 0) {
            return;
        }
        const length = this.regionSelectData.length;
        const currentType = this.region ? this.region.regionType : 0;
        let nextType = currentType + 1;
        if (nextType > length) {
            nextType = length;
        }

        if (matchCodeLength > length) {
            matchCodeLength = length;
            regionCode = regionCode.substring(0, 3 * length);
        }

        let lastMatchInfo = null;
        for (let regionIndex = 0; regionIndex < nextType; regionIndex++) {
            let machType = regionIndex + 1;
            const regionData = this.regionSelectData[regionIndex].regionData;
            let matchCode = regionCode.substring(0, 3 * machType);
            for (const regionInfo of regionData) {
                let regionCodeCache = regionInfo.regionCode;
                if (machType === 1) {
                    regionCodeCache = regionCodeCache.substring(0, 3); // 兼容现场市级regioncode是6位。
                }
                if (regionCodeCache === matchCode) {
                    lastMatchInfo = regionInfo;
                    this.selectRegionNode(regionInfo, false);
                    break;
                }
            }
        }
        if (!lastMatchInfo) {
            // 没有匹配的。
            this.setLimitRegionType();
            this.externalOption = false;
            this.enableMainUniqueCode = null;
            this.enableSubUniqueCode = null;
            let type = 0;
            this.region = null;
            while (type < length) {
                type++;
                //调用Select组件的删除
                (this.$refs[`regionSelect${type}`] as Array<any>)[0]?.clearMethod();
                const disabled = type === 1 ? false : true;
                this.$set(this.regionSelectData, type - 1, { ...this.regionSelectData[type - 1], disabled });
            }
            this.partsData = [];
            this.partsDataCache = [];
            return;
        }
        this.setLimitRegionType(lastMatchInfo.regionType);
        let lastMatchRegionType = lastMatchInfo.regionType;
        if (lastMatchRegionType < matchCodeLength) {
            this.projectRegionCode = regionCode;
        } else {
            this.externalOption = false;
        }
        this.lastMatchType = lastMatchRegionType;
        this.selectChange(lastMatchInfo, lastMatchInfo, lastMatchRegionType - 1);
    }

    // 被动选择节点
    selectRegionNode(regionInfo: { regionType: number }, emit = true) {
        let childName = `regionSelect${regionInfo.regionType}`;
        let child = (this.$refs[childName] as Array<any>)[0];
        child.change(regionInfo, emit);
    }

    // 筛选大类
    selectMainParts() {
        if (this.currentSubType !== this.currentSubTypeCache) {
            // 需重新加载数据
            if (this.region) {
                this.getPartsData(this.region.regionCode, this.region.regionType);
            } else {
                this.getInitPartsData();
            }
            return;
        }
        if (!this.enableMainUniqueCode) {
            return;
        }
        this.cancelSelect();
        this.partsData = this.partsDataCache.filter(a => {
            return a.mainUniqueCode === this.enableMainUniqueCode;
        });
        this.partsTreeSearch();
        this.enableMainUniqueCode = null;
    }

    selectParts() {
        if (!this.enableSubUniqueCode) {
            return;
        }
        for (const mainPart of this.partsData) {
            const mainUniqueCode = mainPart.mainUniqueCode;
            const subCode = this.enableSubUniqueCode.substring(0, mainUniqueCode.length);
            if (subCode === mainUniqueCode) {
                const childrens = mainPart.childrens;
                for (const subPart of childrens) {
                    if (subPart?.subUniqueCode === this.enableSubUniqueCode) {
                        this.select(subPart, mainPart);
                    }
                }
            }
        }
        this.enableSubUniqueCode = null;
    }

    selectedParts(visible = true) {
        const subList = this.selectSubList;
        if (this.drawType === "cluster" && this.clusterDisabled) {
            this.drawType = "point";
            this.change(this.drawType, true);
        }
        // 限制落点时小类的数量
        if (visible && this.drawType === "point" && this.scatterPointDisabled) {
            message.warn(`超出散点的类型数量，目前限制为${this.subTypeNumberLimit}个，请减少选择的类型或者切换为聚类显示！`, 5);
            return;
        }
        this.selected(subList, this.region, visible);
    }
    // 浅色版查询
    shallowQuery() {
        if (this.layerLoading) {
            return;
        }
        this.layerLoading = true;
        this.selectedParts();
        setTimeout(() => {
            this.layerLoading = false;
        }, 250);
    }

    // 浅色版清空
    shallowClear() {
        this.partsData.forEach(mainItem => {
            if (mainItem.selectSize) {
                mainItem.childrens.forEach(subItem => {
                    subItem.select = false;
                });
                mainItem.selectSize = 0;
            }
        });
        this.cancel();
    }

    // 浅色版显示数据看板
    popupShow() {
        this.showPopup("panel");
    }

    // 根据行政区划级别设置图层样式-暂不用
    setLayerType() {
        if (this.themeStyle !== "shallow") {
            return;
        }
        let type: "point" | "cluster" = "cluster";
        if (this.region) {
            const regionType = this.region?.regionType;
            if (regionType < 4) {
                type = "cluster";
            }
            if (regionType > 4) {
                type = "point";
            }
        }
        this.drawType = type;
        this.change(type, true);
    }

    setLimitRegionType(type: number = -1) {
        if (this.limitRegion === true || this.limitRegion === "true") {
            this.limitRegionType = type;
            return;
        }
        this.limitRegionType = -1;
    }

    resetPartsPanel() {
        this.isSelectRegion = false;
        this.mainTypes = [];
        this.subTypes = [];
        this.regionClear(0);
        this.getRegionData(0, 1);
        this.getInitPartsData();
    }
}
