import { Component, Mixins } from "vue-property-decorator";
import LayerMenuBase from "@/components/map-3d/layer-menu/components/layer-menu-base";
import LayerMenuProps from "@/components/map-3d/layer-menu/common/mixins/layerMenuProps";
import MultipleSelectionBg from "./components/multiple-selection-bg";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { MultipleSelectionBg, LayerMenuBase }
};

@WithRender
@Component(componentOpts)
class LayerMenu4 extends Mixins(LayerMenuProps) {
    static staticInteraction: Object;
}
LayerMenu4.staticInteraction = {};
export default LayerMenu4;
