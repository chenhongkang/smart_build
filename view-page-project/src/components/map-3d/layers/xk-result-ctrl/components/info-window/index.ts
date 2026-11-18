import { Vue, Component, Prop, Emit, Watch } from "vue-property-decorator";
import Services from "../xk-services";
import { message } from "ant-design-vue";
import { cloneDeep, isNil } from "lodash-es";

interface InfoDetail {
    name: string;
    children: {
        name: string;
        time: string;
        id: string;
    }[];
}

const WithRender = require("./index.html");
const componentOpts = {};
@WithRender
@Component(componentOpts)
export class XkInfoWindow extends Vue {
    @Prop() info!: InfoDetail;
    @Prop() close!: Function;
    @Prop() preview!: Function;

    domName: string = "";
    domList: { name: string; time: string; id: string; objectKey?: string; uuid?: string }[] = [];
    selectId: string = "";

    closeInfo() {
        if (this.close) {
            this.close();
        }
    }

    async downloadInfo(item: { name: string; uuid: string }) {
        const id = item.uuid || "";
        const result = <any>await Services.createAOIDownloadTask(id);
        if (!result.hasError) {
            if (!result.result) {
                message.warn("下载地址为空！");
                return;
            }
            const link = document.createElement("a");
            link.download = (item.name ?? "下载文件") + ".zip";
            link.style.display = "none";
            link.href = result.result;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    }

    previewInfo(item: { name: string; time: string; id: string }) {
        if (this.selectId === item.id) {
            this.subject(null);
            this.selectId = "";
            return;
        }
        this.selectId = item.id;
        this.subject(item);
    }

    subject = (item: { name: string; time: string; id: string } | null) => {
        if (this.preview) {
            this.preview(item);
        }
    };

    cancel() {
        this.selectId = "";
    }

    created() {
        if (!this.info) {
            return;
        }
        const info = this.info;
        this.domName = info.name;
        this.domList = info.children;
    }

    beforeDestroy() {}
}
