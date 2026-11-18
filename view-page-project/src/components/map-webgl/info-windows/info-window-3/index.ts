import { Component, Prop, Vue, Watch } from "vue-property-decorator";
import { getConfigs } from "./utils/get-config";
import { parsingData, registerInteraction, initInfoData, cycleSetData, setData } from "./utils/get-data";
import { InfoConf, ExteriorConf, InfoData } from "./utils/interface";
import InfoWindow1Border from "./components/border";
import settings from "./config/settings.json";
import interaction from "./config/interaction.json";
import { getInfoStyle, isFurl } from "@/common/utils/function";
import "./index.scss";
const errorImage = require("@/assets/images/placeholder-graphic.png");

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: {
        InfoWindow1Border
    }
};

@WithRender
@Component(componentOpts)
class InfoWindow3 extends Vue {
    @Prop() info!: InfoConf;
    @Prop() close?: Function;
    @Prop({ default: () => [] }) data!: InfoData[];
    @Prop({ default: () => {} }) mapData!: any;

    infoData: InfoData[] = [];

    borderStyle: { width?: number; height?: number; color?: string; backgroundColor?: string; titleHeight?: number } = {};
    titleBgSize = {};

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
        return {
            ...(titleConf.show ? {} : { display: "none" }),
            ...titleConf.fontStyle,
            ...titleConf.gradientStyle,
            ...titleConf.shadowStyle,
            ...titleConf.strokeStyle
        };
    }

    get closeStyle() {
        return { ...this.info.closeStyle };
    }

    get imageStyle() {
        let { imageConf, contentConf } = this.info;
        return {
            ...(imageConf.show ? {} : { display: "none" }),
            ...(contentConf.show ? {} : { margin: 0 }),
            ...imageConf.style
        };
    }

    get contentStyle() {
        let { exteriorConf, contentConf } = this.info;
        return {
            alignItems: exteriorConf.style.alignItems,
            height: contentConf.propertyStyle?.contntHeight
        };
    }

    get fieldStyle() {
        let { contentConf, exteriorConf } = this.info;
        return {
            ...(exteriorConf.enable ? { "max-height": `${(<any>this.$refs.content)?.clientHeight || "unset"}px`, "overflow-y": "auto" } : {}),
            ...(contentConf.show ? {} : { display: "none" })
            // ...(imageConf.show ? { flex: 1 } : {})
        };
    }

    get footerColor() {
        return this.info.footerColor;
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
            ...(buttonConf.show ? { height: buttonConf.buttonStyle.height } : { display: "none" })
        };
    }

    get buttonStyle() {
        let { buttonConf } = this.info;
        return (item: InfoData) => {
            return { ...buttonConf.buttonStyle, ...item?.style, ...getInfoStyle(item, this.mapData) };
        };
    }

    get iconColor() {
        let { buttonConf } = this.info;
        return buttonConf.iconColor || [];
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

    mounted() {
        this.initBorderStyle();
    }

    initBorderStyle() {
        const { exteriorConf, titleConf } = this.info;
        const el: HTMLElement = <HTMLElement>this.$refs.info;
        this.borderStyle = {
            width: el?.offsetWidth || 0,
            height: el?.offsetHeight || 0,
            color: exteriorConf.style.color,
            backgroundColor: exteriorConf.style.backgroundColor
        };

        this.titleBgSize = {
            width: titleConf?.bgStyle?.width,
            height: 38
        };
    }

    onClick(data: InfoData) {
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
InfoWindow3.staticConfig = settings;
InfoWindow3.staticInteraction = interaction;
InfoWindow3.getConfigs = getConfigs;

InfoWindow3.parsingData = parsingData;
InfoWindow3.registerInteraction = registerInteraction;
InfoWindow3.initInfoData = initInfoData;

export default InfoWindow3;
