import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import "./index.scss";

const localImage = {
    "./assets/images/notData.png": require("./assets/images/notData.png"),
};

interface ImageStyle {
    objectFit: "contain" | "cover" | "none" | "fill";
}
interface TextStyle {
    fontSize: string;
    fontFamily: string;
    fontWeight: string;
    color: string;
    // 渐变
    "background-image"?: string;
    "-webkit-background-clip": "text";
    "-webkit-text-fill-color": "transparent";
    // 描边
    "text-stroke"?: string;
    // 阴影
    "--offset-x"?: string;
    "--offset-y"?: string;
    "--shadow-color"?: string;
}

interface NoDataConfig {
    show: boolean;
    layout: "top" | "center" | "bottom";
    type: "text" | "image";
    text: string;
    imageUrl: string;
    textStyle: TextStyle;
    imageStyle: ImageStyle;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
};

@WithRender
@Component(componentOpts)
export default class TreasureNoData extends Vue {
    @Prop()
    config!: NoDataConfig;

    localImage = localImage;

    get style() {
        let { layout } = this.config;
        let alignItems = "center";
        if (layout === "top") {
            alignItems = "flex-start";
        } else if (layout === "bottom") {
            alignItems = "flex-end";
        }
        return {
            "align-items": alignItems,
        };
    }

    static localImage: { "./assets/images/notData.png": any };
}

TreasureNoData.localImage = localImage;
