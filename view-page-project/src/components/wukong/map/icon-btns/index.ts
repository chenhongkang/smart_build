import { Component, Prop, Mixins, Watch } from "vue-property-decorator";
import Emitter from "@/common/mixins/emitter";
import { cloneDeep } from "lodash-es";
import "./index.scss";

interface IconBtnsData {
    [index: string]: any;
    name: string;
    value: Array<any>;
    displayName?: string;
    type: "w-icon-btns";
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class IconBtns extends Mixins(Emitter) {
    @Prop({ default: () => new Object() }) info!: IconBtnsData;
    data: any = {};

    @Watch("info", { immediate: true, deep: true })
    onDataChange(nv: IconBtnsData) {
        this.data = cloneDeep(nv);
    }

    onClick(item: { value: string }) {
        this.data.value = item.value;
        this.onDebounceEmit("change", this.data);
    }
}
