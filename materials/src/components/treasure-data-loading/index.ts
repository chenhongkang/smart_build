import { Vue, Component, Prop } from "vue-property-decorator";
import "./index.scss";

const localImage = {
    "./assets/images/treasure-loading.gif": require("./assets/images/treasure-loading.gif"),
};

interface LoadingDataConfig {
    show: boolean;
    text: string;
    imageUrl: string;
    imageStyle: {
        objectFit: "contain" | "cover" | "none" | "fill";
    };
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
};

@WithRender
@Component(componentOpts)
export default class TreasureDataLoading extends Vue {
    @Prop()
    config!: LoadingDataConfig;

    localImage = localImage;

    static localImage: { "./assets/images/treasure-loading.gif": any };
}

TreasureDataLoading.localImage = localImage;
