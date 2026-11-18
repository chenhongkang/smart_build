import { Component, Prop, Vue, Watch } from "vue-property-decorator";
import { getConfigs } from "./utils/get-config";
import { parsingData, registerInteraction, initInfoData, cycleSetData, setData } from "./utils/get-data";
import { InfoConf, ExteriorConf, InfoData } from "./utils/interface";
import { getInfoStyle, isFurl } from "@/common/utils/function";
import "./index.scss";
import { isEmpty } from "lodash-es";
const errorImage = require("@/assets/images/placeholder-graphic.png");

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
class InfoWindow8 extends Vue {
    @Prop() info!: InfoConf;
    @Prop({ default: () => [] }) data!: InfoData[];
    @Prop() close?: Function;
    @Prop({ default: () => {} }) mapData!: any;

    infoData: InfoData[] = [];

    previewTitleData = {
        name: "titel",
        text: "",
        value: "标题示例"
    };

    get exteriorStyle() {
        let { exteriorConf, titleConf, bgImageStyle } = this.info;
        return {
            width: exteriorConf.style.width,
            height: exteriorConf.style.height,
            ...(titleConf.show ? { padding: "0 20px 20px" } : { padding: "25px" }),
            "--theme-color": exteriorConf.style.color,
            "box-sizing": "border-box",
            "background-repeat": "no-repeat",
            "background-image": bgImageStyle.backgroundImage,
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
            ...titleConf.marginStyle,
            ...ellipsisStyle
        };
    }

    get titleTextStyle() {
        let { titleConf } = this.info;
        return {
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
            ...contentConf?.contentContainerStyle,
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

    get fieldContainerStyle() {
        return this.info.contentConf?.fieldContainerStyle || {};
    }

    get buttonGroupStyle() {
        let { buttonConf } = this.info;
        return {
            display: buttonConf.show ? "flex" : "none",
            ...(buttonConf.buttonGroupStyle || {})
        };
    }

    get buttonStyle() {
        let { buttonConf } = this.info;
        return (item: InfoData) => {
            return { ...buttonConf.buttonStyle, ...item?.style, ...getInfoStyle(item, this.mapData) };
        };
    }

    get buttonIconList() {
        return this.info.buttonConf?.iconList;
    }

    get arrowStyle() {
        let { arrowStyle } = this.info;
        return arrowStyle;
    }

    get titleBgStyle() {
        return this.info.titleConf?.bgStyle;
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

    get contentMode() {
        return (
            this.info.contentConf?.contentMode?.flatMap(item => {
                return Array.from({ length: item.rowNum }).map(() => ({ width: `${100 / item.rowNum - 2}%` }));
            }) || []
        );
    }

    get fieldData() {
        const { contentConf } = this.info;
        const data = this.data?.filter(item => item.name === "field");
        if (data && data.length === 0) {
            return this.previewFieldData;
        }
        if (contentConf.filterEmpty) {
            return data.filter(item => !isEmpty(item.value));
        }
        return data;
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
InfoWindow8.staticConfig = {};
InfoWindow8.staticInteraction = {};
InfoWindow8.getConfigs = getConfigs;

InfoWindow8.parsingData = parsingData;
InfoWindow8.registerInteraction = registerInteraction;
InfoWindow8.initInfoData = initInfoData;

export default InfoWindow8;
