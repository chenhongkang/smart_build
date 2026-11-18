import { Component, Prop, Vue, Watch } from "vue-property-decorator";
import { getConfigs } from "./utils/get-config";
import { parsingData, registerInteraction, initInfoData, cycleSetData, setData } from "./utils/get-data";
import { InfoConf, ExteriorConf, InfoData } from "./utils/interface";
import { getInfoStyle, isFurl } from "@/common/utils/function";
import "./index.scss";
const errorImage = require("@/assets/images/placeholder-graphic.png");

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class InfoWindow5 extends Vue {
    @Prop() info!: InfoConf;
    @Prop({ default: () => [] }) data!: InfoData[];
    @Prop() close?: Function;
    @Prop({ default: () => {} }) mapData!: any;

    infoData: InfoData[] = [];

    isPreviewImg = false;
    selectImageIndex = 0;

    previewTitleData = {
        name: "titel",
        text: "",
        value: "标题示例"
    };

    get exteriorStyle() {
        let { exteriorConf, titleConf } = this.info;
        return {
            width: exteriorConf.enable ? exteriorConf.style.width : "unset",
            height: exteriorConf.enable ? exteriorConf.style.height : "unset",
            ...(titleConf.show ? { padding: "0 8px 20px" } : { padding: "25px" })
        };
    }

    get wrapperStyle() {
        let { exteriorConf } = this.info;
        return {
            "--theme-color": exteriorConf.style.color,
            "--background-color": exteriorConf.style.backgroundColor
        };
    }

    get titleStyle() {
        let { titleConf } = this.info;
        let { exteriorConf } = this.info;
        const ellipsisStyle = {
            width: "100%",
            // overflow: "hidden",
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
        let { imageConf, contentConf } = this.info;
        return {
            display: imageConf.show ? "flex" : "none",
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
        let { exteriorConf, contentConf, imageConf } = this.info;
        return {
            ...(exteriorConf.enable ? { "max-height": `${(<any>this.$refs.content)?.clientHeight || "92"}px`, "overflow-y": "auto" } : {}),
            ...(contentConf.show ? {} : { display: "none" }),
            ...(imageConf.show ? { flex: 1 } : {})
        };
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
        const data = this.data?.find(item => item.name === "image")?.value;
        let imgData;
        if (typeof data === "string") {
            imgData = [data];
        } else if (Array.isArray(data)) {
            imgData = data;
        } else {
            imgData = [null, null];
        }
        return imgData;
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

    get footerLineStyle() {
        return { ...this.info.footerLineStyle };
    }

    @Watch("info", { immediate: true, deep: true })
    handleInfoChange(nv: InfoConf) {
        this.$nextTick(() => {
            setTimeout(() => {
                this.setFieldDomStyle(nv.exteriorConf);
            }, 200);
        });
    }

    @Watch("info.exteriorConf")
    handleExteriorChange(nv: ExteriorConf) {
        this.$nextTick(() => {
            setTimeout(() => {
                this.setFieldDomStyle(nv);
            }, 200);
        });
    }

    setFieldDomStyle(nv: ExteriorConf) {
        const fieldDom: any = this.$refs.field;
        if (!fieldDom) return;
        fieldDom.style.maxHeight = nv.enable ? `${(<any>this.$refs.content)?.clientHeight || "unset"}px` : "unset";
    }

    handleClick(data: InfoData) {
        data.fn && data.fn();
    }

    onCloseMask(e: any) {
        if (e.target.nodeName === "IMG") return;
        this.isPreviewImg = false;
    }

    getImageUrl(imageSrc: string) {
        const img = imageSrc || this.placeholderImg;
        if (!img || isFurl(img) || img.indexOf((<any>window).webSetting?.serviceUrl) === 0 || img.indexOf("data:image") === 0 || img.indexOf("static/") === 0 || img.indexOf("./static/") === 0)
            return img;
        return (<any>window).webSetting.serviceUrl + "/" + img;
    }

    viewPic(index = 0) {
        const images = (this.imageData as any).map((imageSrc: string) => {
            const imageUrl = this.getImageUrl(imageSrc);
            return {
                src: imageUrl,
                "data-source": imageUrl
            };
        });
        this.$viewerApi({
            options: {
                toolbar: true,
                url: "data-source",
                initialViewIndex: index,
                zIndex: 999999
            },
            images
        });
    }

    static parsingData: (fileds: any[], point: any) => any;
    static registerInteraction: (fileds: any[], point: any, component: any) => any;
    static initInfoData: (infoConf: InfoConf, prevData: InfoData[]) => InfoData[];

    static staticConfig: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}
InfoWindow5.staticConfig = {};
InfoWindow5.staticInteraction = {};
InfoWindow5.getConfigs = getConfigs;

InfoWindow5.parsingData = parsingData;
InfoWindow5.registerInteraction = registerInteraction;
InfoWindow5.initInfoData = initInfoData;

export default InfoWindow5;
