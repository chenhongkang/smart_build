import { Component, Prop, Vue, Watch } from "vue-property-decorator";
import { getConfigs } from "./utils/get-config";
import { parsingData, registerInteraction, initInfoData, cycleSetData, setData } from "./utils/get-data";
import { InfoConf, ExteriorConf, InfoData } from "./utils/interface";
import { getInfoStyle, isFurl } from "@/common/utils/function";
import settings from "./config/settings.json";
import interaction from "./config/interaction.json";
import "./index.scss";
const errorImage = require("@/assets/images/placeholder-graphic.png");

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: {}
};

@WithRender
@Component(componentOpts)
class InfoWindowXk extends Vue {
    @Prop() info!: InfoConf;
    @Prop({ default: () => [] }) data!: InfoData[];
    @Prop() close?: Function;
    @Prop({ default: () => {} }) mapData!: any;

    infoData: InfoData[] = [];

    borderStyle: { width?: number; height?: number; color?: string; backgroundColor?: string; titleHeight?: number } = {};
    titleBgStyle = {};

    previewTitleData = {
        name: "titel",
        text: "",
        value: "标题示例"
    };

    get exteriorStyle() {
        let { exteriorConf, titleConf, bgImageStyle } = this.info;
        return {
            width: exteriorConf.enable ? exteriorConf.style.width : "unset",
            height: exteriorConf.enable ? exteriorConf.style.height : "unset",
            ...(titleConf.show ? { padding: "0 20px 20px" } : { padding: "25px" }),
            "--theme-color": exteriorConf.style.color,
            "box-sizing": "border-box",
            "background-image": bgImageStyle.backgroundImage,
            "background-repeat": "no-repeat",
            "background-size": bgImageStyle.backgroundSize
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
            width: "100%",
            overflow: "hidden",
            "-ms-text-overflow": "ellipsis",
            "text-overflow": "ellipsis",
            "white-space": "nowrap"
        };
        return {
            ...(titleConf.show ? {} : { display: "none" }),
            ...titleConf.fontStyle,
            ...titleConf.gradientStyle,
            ...titleConf.shadowStyle,
            ...titleConf.strokeStyle,
            ...(exteriorConf.enable ? { ...ellipsisStyle } : {})
        };
    }

    get closeStyle() {
        return { ...this.info.closeStyle };
    }

    get imageStyle() {
        let { imageConf, contentConf, exteriorConf } = this.info;
        const marginStyle = exteriorConf.style.flexFlow === "row" ? { "margin-right": "20px" } : { "margin-left": "20px" };
        return {
            ...(imageConf.show ? { ...marginStyle } : { display: "none" }),
            ...(contentConf.show ? {} : { margin: 0 }),
            ...imageConf.style
        };
    }

    get contentStyle() {
        let { exteriorConf } = this.info;
        return {
            flexFlow: exteriorConf.style.flexFlow
        };
    }

    get fieldStyle() {
        let { contentConf, imageConf, exteriorConf } = this.info;
        return {
            ...(exteriorConf.enable ? { "max-height": `${(<any>this.$refs.content)?.clientHeight || "92"}px`, "overflow-y": "auto" } : {}),
            ...(contentConf.show ? {} : { display: "none" }),
            ...(imageConf.show ? { flex: 1 } : {})
        };
    }

    get footerLineStyle() {
        return { ...this.info.footerLineStyle };
    }

    get propertyStyle() {
        let { contentConf } = this.info;
        return { ...contentConf.propertyStyle };
    }

    get valueStyle() {
        let { contentConf } = this.info;
        return (item: InfoData) => {
            return { ...contentConf.valueStyle, ...item?.style, ...getInfoStyle(item, this.mapData) };
        };
    }

    get buttonGropuStyle() {
        let { buttonConf } = this.info;
        return {
            ...(buttonConf.show ? {} : { display: "none" })
        };
    }

    get buttonStyle() {
        let { buttonConf } = this.info;
        return (item: InfoData) => {
            return { ...buttonConf.buttonStyle, ...item?.style, ...getInfoStyle(item, this.mapData) };
        };
    }

    get titleData() {
        return this.data?.find(item => item.name === "title") || this.previewTitleData;
    }

    get placeholderImg() {
        return this.info?.imageConf?.placeholderImg || errorImage;
    }

    get imageData() {
        return this.data?.find(item => item.name === "image");
    }

    get previewFieldData() {
        const { contentConf } = this.info;
        const count = contentConf.count;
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
        const { buttonConf } = this.info;
        const count = buttonConf.count;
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

    initBorderStyle() {
        const { exteriorConf, titleConf } = this.info;
        const el: HTMLElement = <HTMLElement>this.$refs.info;
        this.borderStyle = {
            width: exteriorConf.enable ? +exteriorConf.style.width?.replace("px", "") : el.clientWidth || 0,
            height: exteriorConf.enable ? +exteriorConf.style.height?.replace("px", "") : el.clientHeight || 0,
            color: exteriorConf.style.color,
            backgroundColor: exteriorConf.style.backgroundColor
        };

        this.titleBgStyle = {
            width: titleConf?.bgStyle?.width,
            height: 38,
            show: titleConf?.show
        };
    }

    handleClick(data: InfoData) {
        data.fn && data.fn();
    }

    viewPic() {
        const img = this.imageData?.value || this.placeholderImg;
        const imageUrl = isFurl(img) ? img : (<any>window).webSetting.serviceUrl + "/" + img;
        this.$viewerApi({
            images: [imageUrl]
        });
    }

    static parsingData: (fileds: any[], point: any) => any;
    static registerInteraction: (fileds: any[], point: any, component: any) => any;
    static initInfoData: (infoConf: InfoConf, prevData: InfoData[]) => InfoData[];

    static staticConfig: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
    static previewImage: any;
}
InfoWindowXk.staticConfig = settings;
InfoWindowXk.staticInteraction = interaction;
InfoWindowXk.getConfigs = getConfigs;

InfoWindowXk.parsingData = parsingData;
InfoWindowXk.registerInteraction = registerInteraction;
InfoWindowXk.initInfoData = initInfoData;

export default InfoWindowXk;
