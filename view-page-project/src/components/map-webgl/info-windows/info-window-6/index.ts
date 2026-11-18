import { Component, Prop, Vue, Watch } from "vue-property-decorator";
import { getConfigs } from "./utils/get-config";
import { parsingData, registerInteraction, initInfoData, cycleSetData, setData } from "./utils/get-data";
import { InfoConf, ExteriorConf, InfoData } from "./utils/interface";
import { getInfoStyle, loadFontFamily } from "@/common/utils/function";
import InfoWindow1Border from "./components/border";
import settings from "./config/settings.json";
import interaction from "./config/interaction.json";
import { forEach, split } from "lodash-es";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: {
        InfoWindow1Border
    }
};

@WithRender
@Component(componentOpts)
class InfoWindow6 extends Vue {
    @Prop() info!: InfoConf;
    @Prop({ default: () => [] }) data!: InfoData[];
    @Prop() close?: Function;
    @Prop({ default: () => {} }) mapData!: any;

    infoData: InfoData[] = [];

    borderStyle: any = {};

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
            "--theme-color": exteriorConf.style.color,
            "box-sizing": "border-box"
        };
    }

    get closeConf() {
        return { ...this.info.closeConf };
    }

    get fieldStyle() {
        let { contentConf, exteriorConf } = this.info;
        return {
            ...(exteriorConf.enable ? { "max-height": `${(<any>this.$refs.content)?.clientHeight || "92"}px`, "overflow-y": "auto" } : {}),
            ...(contentConf.show ? {} : { display: "none" })
        };
    }

    get contentStyle() {
        let { contentConf } = this.info;
        return { ...contentConf.contentStyle };
    }
    get propertyStyle() {
        let { contentConf } = this.info;
        return { ...contentConf.propertyStyle };
    }

    get valueStyle() {
        let { contentConf } = this.info;
        return (item: InfoData, currentField: string) => {
            return { ...contentConf.valueStyle, ...item?.style, ...getInfoStyle(item, this.mapData, currentField) };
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
        const dealData = data && data.length === 0 ? this.previewFieldData : data;

        return dealData;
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

    loadFontFamily(font: any) {
        loadFontFamily(font);
    }

    @Watch("info", { immediate: true, deep: true })
    handleInfoChange(nv: InfoConf) {
        this.loadFontFamily(nv?.contentConf?.propertyStyle?.font);
        this.loadFontFamily(nv?.contentConf?.valueStyle?.font);
        this.loadFontFamily(nv?.buttonConf?.buttonStyle?.font);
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
        const { exteriorConf, borderConf } = this.info;
        const el: HTMLElement = <HTMLElement>this.$refs.info;
        this.borderStyle = {
            width: exteriorConf.enable ? +exteriorConf.style.width?.replace("px", "") : el.clientWidth || 0,
            height: exteriorConf.enable ? +exteriorConf.style.height?.replace("px", "") : el.clientHeight || 0,
            ...borderConf
        };
    }

    handleClick(data: InfoData) {
        data.fn && data.fn();
    }

    isImg(str: string) {
        if (/.(png|jpg|jpeg|gif|svg)$/g.test(str)) {
            return true;
        } else {
            return false;
        }
    }

    splitArrayIntoTwo(arr: string[]) {
        let middleIndex = Math.floor(arr.length / 2);
        let keys = arr.slice(0, middleIndex);
        let values = arr.slice(middleIndex);
        return { keys, values };
    }

    getFields(field: any) {
        const { keys, values } = this.splitArrayIntoTwo(split(field?.value, ",") || []);
        const fieldKeys = [keys?.[0], "text", ...keys?.slice(1)];
        const fieldValues = [values?.[0], field?.text, ...values?.slice(1)];
        const list: { key: string; value: string }[] = [];
        forEach(fieldKeys, (key, index) => {
            list.push({ key, value: fieldValues[index] });
        });
        return list;
    }

    static parsingData: (fileds: any[], point: any) => any;
    static registerInteraction: (fileds: any[], point: any, component: any) => any;
    static initInfoData: (infoConf: InfoConf, prevData: InfoData[]) => InfoData[];

    static staticConfig: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
    static previewImage: any;
}
InfoWindow6.staticConfig = settings;
InfoWindow6.staticInteraction = interaction;
InfoWindow6.getConfigs = getConfigs;

InfoWindow6.parsingData = parsingData;
InfoWindow6.registerInteraction = registerInteraction;
InfoWindow6.initInfoData = initInfoData;

export default InfoWindow6;
