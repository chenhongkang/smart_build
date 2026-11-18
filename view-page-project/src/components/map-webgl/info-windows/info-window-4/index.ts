import { Component, Prop, Vue, Watch } from "vue-property-decorator";
import { getConfigs } from "./utils/get-config";
import { parsingData, setData, cycleSetData } from "./utils/get-data";
import { InfoConf, ExteriorConf, InfoData, PartMapDataType } from "./utils/interface";
import InfoWindow4Border from "./components/border";
import settings from "./config/settings.json";
import interaction from "./config/interaction.json";
import { isFurl } from "@/common/utils/function";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: {
        InfoWindow4Border
    }
};

@WithRender
@Component(componentOpts)
class InfoWindow4 extends Vue {
    @Prop() info!: InfoConf;
    @Prop({ default: () => [] }) data!: InfoData[];
    @Prop() close?: Function;

    borderStyle: { width?: number; height?: number; color?: string; backgroundColor?: string; titleHeight?: number } = {};
    fieldKeyWidth = "auto";
    defaultImg = 'this.src= window == top ? "egovamap/info-window/assets/images/placeholder.png":"info-window/assets/images/placeholder.png"';

    previewTitleData = {
        name: "titel",
        text: "",
        value: "标题示例"
    };

    get exteriorStyle() {
        let { exteriorConf } = this.info;
        return {
            width: exteriorConf.enable ? exteriorConf.style.width : "unset",
            height: exteriorConf.enable ? exteriorConf.style.height : "unset",
            padding: "0 20px 20px",
            boxSizing: "border-box",
            "--theme-color": exteriorConf.style.color
        };
    }

    get themeStyle() {
        return {
            "--theme-color": this.exteriorStyle["--theme-color"]
        };
    }

    get titleStyle() {
        let { titleConf } = this.info;
        let { exteriorConf } = this.info;
        const ellipsisStyle = {
            overflow: "hidden",
            "-ms-text-overflow": "ellipsis",
            "text-overflow": "ellipsis",
            "white-space": "nowrap"
        };
        return {
            ...titleConf.fontStyle,
            ...(exteriorConf.enable ? { ...ellipsisStyle } : {})
        };
    }

    get closeStyle() {
        return {};
    }

    get imageStyle() {
        return {};
    }

    get fieldStyle() {
        let { exteriorConf } = this.info;
        return {
            ...(exteriorConf.enable ? { "max-height": `${(<any>this.$refs.content)?.clientHeight || "92"}px`, "overflow-y": "auto" } : {}),
            width: this.imageData ? " calc(100% - 140px)" : "100%"
        };
    }

    get propertyStyle() {
        let { contentConf } = this.info;
        return { ...contentConf.propertyStyle };
    }

    get valueStyle() {
        let { contentConf } = this.info;
        // let width = (<any>this.$refs.fieldKey)?.clientWidth;
        const { valueStyle } = contentConf;
        const { rowLimit, rowCount } = valueStyle;
        return (style: object) => {
            return {
                ...contentConf.valueStyle,
                ...style,
                ...(rowLimit
                    ? {
                          width: `calc(100% - ${this.fieldKeyWidth}px)`,
                          overflow: "hidden",
                          display: "-webkit-box",
                          "-webkit-line-clamp": rowCount ?? 0,
                          "-webkit-box-orient": "vertical"
                      }
                    : {})
            };
        };
    }

    get titleData() {
        return this.data?.find(item => item.name === "title") || this.previewTitleData;
    }

    get imageData() {
        console.log(this.data?.find(item => item.name === "image"));
        return this.data?.find(item => item.name === "image");
    }

    get previewFieldData() {
        const count = 3;
        let arr: InfoData[] = [];
        cycleSetData(count, () => {
            arr.push(setData("field", "字段：", "字段内容"));
        });
        return arr;
    }

    get fieldData() {
        const data = this.data?.filter(item => item.name === "field");
        return data && data.length === 0 ? this.previewFieldData : data;
    }

    get previewButtonData() {
        const count = 2;
        let arr: InfoData[] = [];
        cycleSetData(count, () => {
            arr.push(setData("button", "按钮", null, "interaction"));
        });
        return arr;
    }

    get buttonData() {
        const data = this.data?.filter(item => item.name === "button");
        return data && data.length === 0 ? this.previewButtonData : data;
    }

    @Watch("info", { immediate: true, deep: true })
    handleInfoChange(nv: InfoConf) {
        this.$nextTick(() => {
            this.fieldKeyWidth = (<any>this.$refs.fieldKey)?.[0]?.clientWidth;

            setTimeout(() => {
                this.initBorderStyle();
                this.setFieldDomStyle(nv.exteriorConf);
            }, 200);
        });
    }

    @Watch("info.exteriorConf")
    handleExteriorChange(nv: ExteriorConf) {
        this.$nextTick(() => {
            setTimeout(() => {
                this.initBorderStyle();
                this.setFieldDomStyle(nv);
            }, 200);
        });
    }

    setFieldDomStyle(nv: ExteriorConf) {
        const fieldDom: any = this.$refs.field;
        if (!fieldDom) return;
        fieldDom.style.maxHeight = nv.enable ? `${(<any>this.$refs.content)?.clientHeight || "unset"}px` : "unset";
    }

    mounted() {
        this.initBorderStyle();
    }

    initBorderStyle() {
        const { exteriorConf } = this.info;
        const el: HTMLElement = <HTMLElement>this.$refs.info;
        this.borderStyle = {
            width: el?.offsetWidth || 0,
            height: el?.offsetHeight || 0,
            color: exteriorConf.style.color,
            backgroundColor: exteriorConf.style.backgroundColor
        };
    }

    handleClick(data: InfoData) {
        data.fn && data.fn();
    }

    viewPic() {
        const img = this.imageData?.value || ".";
        const imageUrl = isFurl(img) ? img : (<any>window).webSetting.serviceUrl + "/" + img;
        this.$viewerApi({
            images: [imageUrl]
        });
    }

    static parsingData: (item: { [propName: string]: PartMapDataType[] }, point: any) => any;
    static initInfoData: (infoConf: InfoConf, prevData: InfoData[]) => InfoData[];

    static staticConfig: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
    static previewImage: any;
}
InfoWindow4.staticConfig = settings;
InfoWindow4.staticInteraction = interaction;
InfoWindow4.getConfigs = getConfigs;
InfoWindow4.parsingData = parsingData;

export default InfoWindow4;
