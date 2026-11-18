import UpdateMultiSelectionStatus from "@/components/map-3d/layer-menu/common/mixins/updateMultiSelectionStatus";
import { Component, Mixins } from "vue-property-decorator";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class MultipleSelectionBg extends Mixins(UpdateMultiSelectionStatus) {}
