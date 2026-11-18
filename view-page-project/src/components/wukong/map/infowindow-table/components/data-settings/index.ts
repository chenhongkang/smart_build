import { Vue, Component, Prop, Watch, Inject } from "vue-property-decorator";
import ModuleDataSettings from "@/views/create/component/new-module-data-settings";
import { compareLowerCase, getDynamicData, getStaticData } from "@/common/utils/function";
import { isEmpty, cloneDeep } from "lodash-es";
import { findComponentsDownward } from "@/common/utils/wk-components";

import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { ModuleDataSettings }
};

@WithRender
@Component(componentOpts)
export default class DataSetting extends Vue {
    @Inject() readonly infowindowRoot!: any;

    @Prop() moduleInfo!: any;
    @Prop() response!: any;
    @Prop() isShow!: boolean;
    data: any = null;
    cardData = {};
    responseData: Array<any> = [];

    isResponse = false;

    @Watch("isShow")
    onShow(nv: boolean) {
        if (nv) {
            if (!isEmpty(this.data)) this.getData(this.data);
        } else {
            this.isResponse = false;
        }
    }

    async getCardData(data: any, para?: any) {
        getDynamicData({
            that: this,
            data,
            para,
            cb: (resData: any, responseData: any) => {
                this.cardData = resData;
                this.responseData = responseData;

                this.$nextTick(() => (this.isResponse = true));
            }
        });
    }

    getData(nv: any) {
        if (compareLowerCase(nv.type, "StaticData") || nv.beControlled) {
            setTimeout(() => {
                this.cardData = getStaticData(nv, this.response, true);
                this.$nextTick(() => (this.isResponse = true));
            }, 0);
        } else if (compareLowerCase(nv?.type, "DynamicData")) {
            this.getCardData(nv, this.response);
        }
    }

    @Watch("data", { deep: true })
    onData(nv: any) {
        if (nv && this.$route.name !== "view" && this.isShow) {
            this.isResponse = false;
            this.getData(nv);
        }
    }

    getResponse() {
        return [{ cardData: this.cardData }];
    }

    @Watch("moduleInfo", { deep: true, immediate: true })
    async onInfo(nv: any) {
        if (!nv || isEmpty(nv)) return;
        let data = cloneDeep(nv.infoWindowData);
        if (isEmpty(data.cardData)) {
            data.cardData = { x: null, y: null };
            this.onChangeDataInteraction({ data });
        }
        this.data = data;
        this.$nextTick(() => {
            const com = findComponentsDownward(this, "ModuleInterfaceSettings")?.[0];
            com.$watch("interfaceSettingVisible", (interfaceSettingVisible: boolean) => {
                if (interfaceSettingVisible) {
                    this.infowindowRoot.$refs.infoConfig.parentNode.parentNode.appendChild(com.$el);
                }
            });
        });
    }

    onChangeDataInteraction(para: any) {
        if (!para || isEmpty(para.data)) return;
        this.$bus.$emit("infowindowDataTolayerUpdate", para, this.isShow);
    }
}
