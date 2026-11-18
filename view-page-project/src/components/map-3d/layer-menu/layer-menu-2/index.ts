import { Component, Mixins } from "vue-property-decorator";
import LayerMenuBase from "@/components/map-3d/layer-menu/components/layer-menu-base";
import LayerMenuProps from "@/components/map-3d/layer-menu/common/mixins/layerMenuProps";
import MultipleSelectionBg from "./components/multiple-selection-bg";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { LayerMenuBase, MultipleSelectionBg }
};

@WithRender
@Component(componentOpts)
class LayerMenu2 extends Mixins(LayerMenuProps) {
    static staticInteraction: Object;
}
LayerMenu2.staticInteraction = {};
export default LayerMenu2;
